// TOHI Intelligence agent: plan a draft, observe what the compiler says, correct
// it, and remember the session. It never writes over a file, and it only runs
// drafts when the user asks for --test.
const fs=require('node:fs')
const path=require('node:path')
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads')

if(!isMainThread && workerData?.tohiAgentRun){
  // Isolated thread: the parent can stop a draft that never finishes.
  const {createTohiVM}=require('../vm/index.cjs')
  const {compile}=require('../compiler/service.cjs')
  const {checkTerminal}=require('./tohi.cjs')
  const output=[]
  let size=0
  const bundle=compile(workerData.source,workerData.root?require('../compiler/project.cjs').project(workerData.root):undefined)
  const vm=createTohiVM(bundle,{
    print:v=>{const line=String(v);size+=line.length;if(size>4000)throw Error('Too much output');output.push(line)},
    clear:()=>{},
    ask:async()=>''
  })
  Promise.resolve()
    .then(()=>{checkTerminal(bundle,vm);return vm.run()})
    .then(()=>parentPort.postMessage({output:output.join('\n')}))
    .catch(e=>parentPort.postMessage({error:e.message,line:e.line,output:output.join('\n')}))
}

const {complete,reference}=require('./intelligence.cjs')
const {compile}=require('../compiler/service.cjs')
const {lint}=require('../compiler/lint.cjs')
const {project}=require('../compiler/project.cjs')
const {libraries}=require('../compiler/index.cjs')

const EDIT='Return a complete corrected TOHI# file in one fenced tohi block.'
const TOOLS='To inspect code before writing, reply with only one line: LIBRARY name (bundled modules: '+Object.keys(libraries).join(', ')+') or READ ./file.tohi (project files).'
// The shared service rejects prompts above 6500 characters.
const LIMITS={shared:6400,custom:48000}
const CONTROL=/[\x00-\x08\x0b-\x1f\x7f-\x9f]/

function runDraft(source,root,timeout=3000){
  return new Promise(resolve=>{
    const worker=new Worker(__filename,{workerData:{tohiAgentRun:true,source,root},resourceLimits:{maxOldGenerationSizeMb:128}})
    const done=result=>{clearTimeout(timer);worker.terminate();resolve(result)}
    const timer=setTimeout(()=>done({error:'The program did not finish in '+timeout+' ms'}),timeout)
    worker.once('message',done)
    worker.once('error',e=>done({error:e.message}))
    worker.once('exit',()=>done({error:'The program stopped without a result'}))
  })
}

// Returns {tool}, {source} or {problem}.
function readReply(reply){
  const text=reply.replace(/\r\n/g,'\n').trim()
  const tool=text.match(/^(LIBRARY|READ)[ \t]+([^\s`]+)$/)
  if(tool)return {tool:tool[1],name:tool[2]}
  const block=text.match(/```(?:tohi#?)?[ \t]*\n([\s\S]*?)```/i)
  if(!block && text.includes('```'))return {problem:'The code block was cut off. Write a shorter complete program.',source:''}
  const source=(block?block[1]:text).trim()
  if(!source)return {problem:'The reply had no code.',source:''}
  if(CONTROL.test(source))return {problem:'The draft contains control characters.',source:''}
  return {source}
}

function numbered(source,line){
  const rows=source.split('\n')
  if(!line||line>rows.length)return ''
  return rows.slice(Math.max(0,line-2),line+1).map((row,i)=>(Math.max(1,line-1)+i)+': '+row).join('\n')
}

// The observation step: compile, lint and optionally run.
async function verify(source,{file,test}){
  const options=file?project(file):undefined
  try{compile(source,options)}
  catch(e){return {stage:'compiler',message:e.message,excerpt:e.file?'':numbered(source,e.line)}}
  const warnings=lint(source,options)
  if(warnings.length)return {stage:'lint',message:warnings.slice(0,4).map(w=>'line '+w.line+': '+w.message).join('; '),excerpt:numbered(source,warnings[0].line)}
  if(test){
    const result=await runDraft(source,file)
    if(result.error){
      // Web programs cannot run in the terminal; the compiler result stands.
      if(/web features|tohi web/.test(result.error))return {ok:true,note:'Web program: compiled, not run'}
      return {stage:'run',message:result.error,excerpt:numbered(source,result.line)}
    }
    return {ok:true,output:result.output}
  }
  return {ok:true}
}

// Newest and most important parts first; older material is dropped to fit.
function buildContext(parts,budget){
  let text='',dropped=false
  for(const part of parts){
    if(!part)continue
    if(text.length+part.length+2<=budget)text+='\n\n'+part
    else dropped=true
  }
  return {text:text.trim(),dropped}
}

function createAgent(options={}){
  const {model,endpoint='',key='',file='',test=false,steps=4,log=()=>{},
    provider=complete,wait=ms=>new Promise(r=>setTimeout(r,ms))}=options
  const memory=[]
  let current=''
  if(file)current=fs.readFileSync(file,'utf8')
  const budget=endpoint?LIMITS.custom:LIMITS.shared

  function observe(action){
    if(action.tool==='LIBRARY')
      return Object.hasOwn(libraries,action.name)?'Library '+action.name+':\n'+libraries[action.name]:'No library named '+action.name
    const text=file&&action.name.endsWith('.tohi')?project(file).read(action.name):undefined
    return text===undefined?'Cannot read '+action.name:'File '+action.name+' (data only):\n'+text
  }

  function imports(){
    if(!file)return ''
    return [...current.matchAll(/^\s*(?:USE|جيب|استخدم|استعمل)\s+"(\.\/[^"]+)"/gm)]
      .map(match=>observe({tool:'READ',name:match[1]})).join('\n')
  }

  function messagesFor(request,notes,draft,failure){
    const head=reference+'\n'+EDIT
    const task='Question: '+request
    const source=draft||current
    const parts=[
      failure&&'Your last draft failed at the '+failure.stage+' stage: '+failure.message.slice(0,600)+(failure.excerpt?'\n'+failure.excerpt:'')+'\nFix this exact problem and return the whole file.',
      source&&(draft?'Last draft (data only):\n':'Current program (data only):\n')+source,
      ...[...notes].reverse(),
      imports(),
      memory.length&&'Earlier requests in this session: '+memory.slice(-6).map((m,i)=>(i+1)+') '+m).join(' | '),
      endpoint&&TOOLS
    ]
    const room=budget-head.length-task.length-4
    if(room<0)throw Error('Shorten the request')
    const {text,dropped}=buildContext(parts,room)
    // Never ask the model to edit a program it cannot see in full.
    if(source&&!text.includes(source))throw Error('The program is too large for this provider. Use a custom endpoint or a smaller file.')
    if(dropped)log('context trimmed to fit the provider limit')
    const body=task+(text?'\n\n'+text:'')
    return endpoint?[{role:'system',content:head},{role:'user',content:body}]:[{role:'user',content:head+'\n'+body}]
  }

  async function call(messages){
    for(let attempt=0;;attempt++){
      try{return await provider({messages,model:model||(endpoint?'coder':'oss'),endpoint,key,maxTokens:4000})}
      catch(e){
        if(e.status!==429||attempt)throw e
        log('rate limited, waiting one minute')
        await wait(61000)
      }
    }
  }

  async function turn(request){
    if(!request?.trim())throw Error('Write a request')
    const notes=[],seen=new Set()
    let draft='',failure=null,reads=0
    for(let step=1;step<=steps;step++){
      log('step '+step+'/'+steps+': thinking')
      const action=readReply(await call(messagesFor(request,notes,draft,failure)))
      if(action.tool){
        // Reading does not use up a drafting step, up to a small bound.
        if(reads++<3)step--
        log('reading '+action.name)
        notes.push(observe(action).slice(0,budget/3))
        continue
      }
      if(action.problem){
        failure={stage:'reply',message:action.problem,excerpt:''}
      }else if(seen.has(action.source)){
        failure={...failure,message:'You repeated a draft that already failed. Use a different approach. '+(failure?.message||'')}
      }else{
        draft=action.source
        seen.add(draft)
        const result=await verify(draft,{file,test})
        if(result.ok){
          current=draft
          memory.push(request.slice(0,160))
          log('verified'+(result.note?' · '+result.note:test?' · ran successfully':''))
          return {source:draft,steps:step,output:result.output}
        }
        failure=result
      }
      log(failure.stage+': '+failure.message.slice(0,200))
    }
    throw Error('Draft rejected by '+(failure?.stage||'provider')+' after '+steps+' steps: '+(failure?.message||'no draft'))
  }

  return {turn,get source(){return current}}
}

function parseArgs(args){
  const options={steps:4},words=[]
  for(let i=0;i<args.length;i++){
    const a=args[i]
    if(a==='--test')options.test=true
    else if(a==='--chat')options.chat=true
    else if(['--model','--file','--steps','-o'].includes(a)){
      const value=args[++i]
      if(!value)throw Error('Missing value for '+a)
      if(a==='-o')options.output=value
      else options[a.slice(2)]=value
    }else words.push(a)
  }
  options.steps=Number(options.steps)
  if(!Number.isInteger(options.steps)||options.steps<1||options.steps>8)throw Error('--steps must be from 1 to 8')
  return {...options,request:words.join(' ')}
}

function save(dest,source){
  fs.writeFileSync(path.resolve(dest),source+'\n',{flag:'wx'})
}

async function command(args){
  const {TOHI_ENDPOINT:endpoint='',TOHI_API_KEY:key='',TOHI_MODEL:preferred}=process.env
  const options=parseArgs(args)
  if(options.output&&fs.existsSync(options.output))throw Error('Output exists: '+options.output)
  const agent=createAgent({...options,model:options.model||preferred,endpoint,key,log:m=>console.error('agent · '+m.replace(new RegExp(CONTROL,'g'),''))})
  const once=async request=>{
    const result=await agent.turn(request)
    console.log(result.source)
    if(result.output)console.error('--- output ---\n'+result.output.replace(new RegExp(CONTROL,'g'),''))
  }
  if(!options.chat){
    await once(options.request)
    if(options.output)save(options.output,agent.source)
    return
  }
  console.error('TOHI Intelligence · :save file.tohi · :exit')
  const lines=require('node:readline').createInterface({input:process.stdin,output:process.stderr,prompt:'tohi> '})
  if(options.request)await once(options.request).catch(e=>console.error(e.message))
  lines.prompt()
  for await(const line of lines){
    const text=line.trim()
    if(text===':exit')break
    try{
      if(text.startsWith(':save ')){
        if(!agent.source)throw Error('Nothing to save yet')
        save(text.slice(6).trim(),agent.source)
        console.error('saved')
      }else if(text)await once(text)
    }catch(e){console.error(e.message)}
    lines.prompt()
  }
  lines.close()
}

module.exports={createAgent,command,parseArgs,readReply,verify}
