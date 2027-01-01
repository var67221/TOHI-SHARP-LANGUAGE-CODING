const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const os=require('node:os')
const path=require('node:path')
const http=require('node:http')
const {spawn}=require('node:child_process')
const {createAgent,readReply,parseArgs}=require('../cli/agent.cjs')
const {lint}=require('../compiler/lint.cjs')
const {compile}=require('../compiler/service.cjs')

const block=code=>'```tohi\n'+code+'\n```'
function scripted(replies,seen=[]){
  return async({messages})=>{seen.push(messages.map(m=>m.content).join('\n'));return replies.shift()}
}

test('the agent feeds compiler and lint findings back until the draft passes',async()=>{
  const seen=[]
  const agent=createAgent({provider:scripted([block('SAY "abc'),block('SAY missing'),block('SAY 42')],seen)})
  assert.deepEqual(await agent.turn('print 42'),{source:'SAY 42',steps:3,output:undefined})
  assert.match(seen[1],/compiler stage/)
  assert.match(seen[2],/lint stage[\s\S]*missing/)
})

test('the session remembers the program and earlier requests',async()=>{
  const seen=[]
  const agent=createAgent({provider:scripted([block('SAY 1'),block('SAY 2')],seen)})
  await agent.turn('print one')
  await agent.turn('now print two')
  assert.match(seen[1],/Current program \(data only\):\nSAY 1/)
  assert.match(seen[1],/Earlier requests in this session: 1\) print one/)
  assert.ok(seen.every(text=>text.length<=6500))
})

test('repeated drafts are called out and the step limit is enforced',async()=>{
  const seen=[]
  const agent=createAgent({steps:3,provider:scripted([block('ENOUGH'),block('ENOUGH'),block('ENOUGH')],seen)})
  await assert.rejects(agent.turn('x'),/Draft rejected by compiler after 3 steps/)
  assert.match(seen[2],/repeated a draft/)
  assert.equal(agent.source,'')
})

test('--test catches runtime failures and endless loops',async()=>{
  const seen=[]
  const agent=createAgent({test:true,provider:scripted([block('ASSERT 1 == 2, "nope"'),block('AS LONG AS true\nLET x BE 1\nENOUGH'),block('SAY 5')],seen)})
  const result=await agent.turn('print five')
  assert.equal(result.output,'5')
  assert.match(seen[1],/run stage[\s\S]*nope/)
  assert.match(seen[2],/run stage/)
})

test('--test accepts a web program after compiling it without running it',async()=>{
  const agent=createAgent({test:true,provider:scripted([block('CANVAS 100, 100\nDRAW CIRCLE 50, 50, 10, "gold"')])})
  assert.equal((await agent.turn('draw')).steps,1)
})

test('library and project reads are observations that stay inside the project',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tohi-agent-'))
  try{
    fs.writeFileSync(path.join(dir,'main.tohi'),'USE "./math.tohi"\nSAY double(2)\n')
    fs.writeFileSync(path.join(dir,'math.tohi'),'TEACH double(x) = x * 2\n')
    const seen=[]
    const agent=createAgent({endpoint:'https://example.org/chat',file:path.join(dir,'main.tohi'),
      provider:scripted(['LIBRARY numbers','READ ../secret.tohi',block('USE "./math.tohi"\nSAY double(21)')],seen)})
    assert.equal((await agent.turn('use 21')).steps,1)
    assert.match(seen[0],/TEACH double/)
    assert.match(seen[2],/Library numbers/)
    assert.match(seen[2],/Cannot read \.\.\/secret\.tohi/)
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
})

test('a rate limit is retried once',async()=>{
  let calls=0,waited=0
  const agent=createAgent({wait:async ms=>{waited=ms},provider:async()=>{
    if(!calls++)throw Object.assign(Error('Provider HTTP 429'),{status:429})
    return block('SAY 1')
  }})
  await agent.turn('one')
  assert.equal(waited,61000)
})

test('replies and options are parsed strictly',()=>{
  assert.match(readReply('```tohi\nSAY 1').problem,/cut off/)
  assert.deepEqual(readReply('LIBRARY geometry'),{tool:'LIBRARY',name:'geometry'})
  assert.equal(parseArgs(['--steps','2','make','it']).request,'make it')
  assert.throws(()=>parseArgs(['--steps','99']),/1 to 8/)
})

test('half-written strings and expressions no longer compile as text',()=>{
  assert.throws(()=>compile('SAY "abc'))
  assert.throws(()=>compile('SAY (1+2'))
  assert.doesNotThrow(()=>compile("SAY It's fine"))
  assert.doesNotThrow(()=>compile('خلي س = ٥\nإذا س > ٣\nاطبع س\nوالا\nاطبع ٠\nبس'))
  assert.throws(()=>compile('FOR i IN x'),/MARCH/)
})

test('lint reports silent mistakes without rejecting the program',()=>{
  assert.match(lint('SAY y')[0].message,/never defined/)
  assert.match(lint('SAY helo world')[0].message,/plain text/)
  assert.match(lint('TEACH f(a) = a\nSAY f(1, 2)')[0].message,/takes 1/)
  assert.deepEqual(lint('BACKGROUND LINEAR(0, 0, 0, 10, "#000", "#fff")'),[])
})

test('tohi agent runs the whole loop against a local endpoint and saves a new file',async()=>{
  const replies=[block('SAY oops'),block('SAY 7')]
  const server=http.createServer((req,res)=>{req.resume();req.on('end',()=>res.end(JSON.stringify({choices:[{message:{content:replies.shift()}}]})))})
  await new Promise(r=>server.listen(0,'127.0.0.1',r))
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tohi-agent-'))
  try{
    const child=spawn(process.execPath,[path.resolve('cli/tohi.cjs'),'agent','--test','-o','out.tohi','print seven'],
      {cwd:dir,env:{...process.env,TOHI_ENDPOINT:'http://127.0.0.1:'+server.address().port,TOHI_MODEL:'m'}})
    let out='',err=''
    child.stdout.on('data',d=>out+=d);child.stderr.on('data',d=>err+=d)
    assert.equal(await new Promise(r=>child.on('close',r)),0,err)
    assert.equal(out.trim(),'SAY 7')
    assert.equal(fs.readFileSync(path.join(dir,'out.tohi'),'utf8'),'SAY 7\n')
  }finally{server.close();fs.rmSync(dir,{recursive:true,force:true})}
})
