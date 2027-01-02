// Pure compiler operations. Caller-provided paths index only the in-memory map.
const {compile,diagnostics,format}=require('../compiler/service.cjs')
const {disassemble,libraries,loadProgram}=require('../compiler/index.cjs')
const {docs}=require('../language-server/catalog.cjs')
const native=require('../native/cli.cjs')
const source={type:'string',maxLength:65536,description:'Source text of main.tohi'}
const files={type:'array',maxItems:32,description:'Optional library sources, never disk paths',
  items:{type:'object',additionalProperties:false,required:['path','source'],properties:{
    path:{type:'string',maxLength:256,description:'Project-relative name like ./lib/area.tohi'},source}}}
const program={type:'object',additionalProperties:false,required:['source'],properties:{source,files}}
function tool(name,description,inputSchema=program){
  return {name,description,inputSchema,annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false}}
}
const tools=[
  tool('tohi_matrix','Check ten compiler targets in memory. Per-target diagnostics, no execution, writing, signing or packaging.'),
  tool('tohi_build_check','Compile in memory for vm, linux, exe (console compatibility), wasm, s, arm64, riscv64, kernel, kernel64 or console. Never run, sign or write files.',
    {...program,required:['source','target'],properties:{...program.properties,target:{type:'string',enum:['vm','linux','exe','wasm','s','arm64','riscv64','kernel','kernel64','console']}}}),
  tool('tohi_check','Compile a TOHI# program to bytecode. Returns diagnostics or compiler statistics. Never runs the program.'),
  tool('tohi_format','Format TOHI# in memory after checking AST equivalence. Returns text, never writes files.'),
  tool('tohi_native_check','Try the real TOHI# Linux x86-64 emitter. Returns size and text/SVG output kind, never the binary.'),
  tool('tohi_bytecode','Inspect the first 24000 characters of TOHI# VM disassembly. Does not execute code.'),
  tool('tohi_reference','Look up TOHI# keywords, built-ins and library functions in English or Arabic.',{
    type:'object',required:['query'],additionalProperties:false,properties:{query:{type:'string',minLength:1,maxLength:96}}})
]
function runTool(name,args){
  if(!args || typeof args!=='object'||Array.isArray(args))throw Error('Expected an arguments object')
  if(name==='tohi_reference'){
    if(Object.keys(args).length!==1||typeof args.query!=='string'||!args.query.trim()||args.query.length>96)throw Error('Expected query')
    const q=args.query.trim().toLowerCase(),items=[...docs.values()]
    for(const name of Object.keys(libraries)){
      for(const def of loadProgram('USE "'+name+'"').units.find(u=>u.id===name).body){
        items.push({label:def.name,detail:'USE "'+name+'"',example:def.name+'('+def.params.join(', ')+')'})
      }
    }
    const results=items.filter(item=>[item.label,item.detail].some(x=>x.toLowerCase().includes(q)))
    results.sort((a,b)=>Number(b.label.toLowerCase()===q)-Number(a.label.toLowerCase()===q))
    return {matches:results.slice(0,24),total:results.length}
  }
  const target=args.target
  if(name==='tohi_build_check'){
    if(!['vm','linux','exe','wasm','s','arm64','riscv64','kernel','kernel64','console'].includes(target))throw Error('Invalid build target')
    args={...args};delete args.target
  }
  if(!tools.some(t=>t.name===name))throw Error('Unknown tool')
  if(Object.keys(args).some(k=>!['source','files'].includes(k))||typeof args.source!=='string'||args.source.length>65536)
    throw Error('Expected source text (limit 65536 characters) and optional files')
  const sources=new Map(),files=args.files??[]
  if(!Array.isArray(files)||files.length>32)throw Error('Supply at most 32 libraries')
  let length=args.source.length
  for(const f of files){
    if(!f||Object.keys(f).length!==2||typeof f.path!=='string'||f.path.length>256||!/^\.\/(?:[\p{L}\p{N}_. -]+\/)*[\p{L}\p{N}_. -]+\.tohi$/u.test(f.path)||
       f.path.slice(2).split('/').some(p=>p==='..'||p==='.')||typeof f.source!=='string'||f.source.length>65536||sources.has(f.path))
      throw Error('Each library needs a unique ./relative.tohi path and source')
    sources.set(f.path,f.source)
    length+=f.source.length
  }
  if(length>131072)throw Error('Project size limit exceeded')
  const options={read:id=>sources.get(id)}
  const src=args.source
  try{
    if(name==='tohi_matrix')return require('../cli/matrix.cjs').matrix(src,options)
    if(name==='tohi_build_check')return {ok:true,target,...require('../cli/build.cjs').validate(src,options,target)}
    if(name==='tohi_format')return {source:format(src,options)}
    if(name==='tohi_native_check'){
      const result=native(src,options)
      return {ok:true,target:'linux-x86_64',output:result.svg?'svg':'text',bytes:result.out.length}
    }
    const bundle=compile(src,options)
    if(name==='tohi_bytecode'){
      const listing=disassemble(bundle)
      return {disassembly:listing.slice(0,24000),truncated:listing.length>24000}
    }
    return {ok:true,diagnostics:[],stats:bundle.stats,functions:bundle.functions.map(f=>f.name).slice(0,128)}
  }catch(e){
    const ds=diagnostics(src,options)
    return {ok:false,diagnostics:ds.length?ds:[{source:'TOHI#',message:e.message,line:e.line||1,file:e.file}]}
  }
}
module.exports={tools,runTool}
