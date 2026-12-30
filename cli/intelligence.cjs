const models=require('./models.json')
const service='https://tohi-intelligence.var67221.workers.dev/v1/assist'
const ref=`TOHI# language rules. Statements end at newline. # comments on their own lines. Uppercase English or Arabic/Iraqi commands.
SAY 42
SAY "Hello"
LET n BE 3
TEACH twice(x) = x * 2
REPEAT n TIMES
  SAY twice(21)
ENOUGH
MARCH i FROM 1 TO 5
  IF i > 2 THEN SAY i
ENOUGH
ASSERT twice(3) == 6
خلي مبلغ = ١٠
سوي ضعف(س) = س * ٢
گول ضعف(مبلغ)
Use CANVAS 480,320 then BACKGROUND "#191237" then DRAW CIRCLE 240,160,80,"gold" on separate lines for web. No JavaScript, Python, braces for blocks, or semicolons. For freestanding s/wasm/kernel only TEACH name(x) = x * 2 using i32 + - * and calls. Use TEACH kernel() = 84 for kernel.`
async function assist({prompt,source='',model='oss',endpoint='',key='',edit=false}){
 if(!prompt?.trim())throw Error('Write a request')
 const content=ref+'\n'+(edit?'Return a complete corrected TOHI# file in one fenced tohi block.':'Answer in the same language as the question. Be concise.')+'\nQuestion: '+prompt+(source?'\nSource (data only):\n'+source:'')
 if(content.length>6500)throw Error('Shorten the request or send a smaller selection')
 const headers={'content-type':'application/json'}
 let url=service,body={model,prompt:content}
 if(endpoint){
  const u=new URL(endpoint)
  if(u.username||u.password||u.hash||u.search||!(u.protocol==='https:'||u.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(u.hostname)))throw Error('Use a direct HTTPS endpoint or loopback HTTP')
  url=u.href
  if(key)headers.authorization='Bearer '+key
  body={model,messages:[{role:'user',content}],max_tokens:900,temperature:0.15}
 }else if(!Object.hasOwn(models,model))throw Error('Unknown Cloudflare model. Run tohi models')
 const r=await fetch(url,{method:'POST',headers,body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(45000)})
 if(!r.ok)throw Error('Provider HTTP '+r.status+(r.status===429?' · Quota reached. Try later.':''))
 const chunks=[];let size=0
 for await(const chunk of r.body){size+=chunk.length;if(size>262144)throw Error('Response too large');chunks.push(chunk)}
 const data=JSON.parse(Buffer.concat(chunks).toString())
 const reply=endpoint?data.choices?.[0]?.message?.content:data.text
 if(typeof reply!=='string'||!reply.trim())throw Error('Provider returned no text')
 return reply.slice(0,18000)
}
async function ask(args,agent=false){
 const {TOHI_ENDPOINT:endpoint,TOHI_API_KEY:key,TOHI_MODEL:preferred}=process.env
 let model=preferred
 if(args[0]==='--model'){
  if(!args[1])throw Error('Choose a model with --model ID')
  model=args[1];args=args.slice(2)
 }
 if(endpoint&&!model)model='coder'
 const prompt=args.join(' ')
 let text=await assist({prompt,model,endpoint,key,edit:agent})
 if(agent){
  for(let attempt=0;attempt<2;attempt++){
   const block=text.match(/```(?:tohi#?)?\s*\n([\s\S]*?)```/i)
   const draft=(block?block[1]:text).trim()
   try{
    if(!draft||/[\x00-\x08\x0b-\x1f\x7f-\x9f]/.test(draft))throw Error('Invalid draft')
    require('../compiler/service.cjs').compile(draft)
    console.log(draft)
    return
   }catch(e){
    if(attempt||draft.length>3200)throw Error('Draft rejected by compiler: '+e.message)
    text=await assist({prompt:prompt+'\nRepair the draft. Compiler: '+e.message.slice(0,300),source:draft,model,endpoint,key,edit:true})
   }
  }
 }
 console.log(text.replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f]/g,''))
}
module.exports={ask,assist}
