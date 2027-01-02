const libraries = require('./libraries.cjs')
const { tohiError } = require('./bytecode.cjs')

// Imports are deliberately static. The linker never evaluates a program, searches
// node_modules, fetches a URL, or reads a file without an explicit host resolver.
function moduleId(spec, parent, line) {
  if(spec==="animition")spec="animation" // v18.0.0 import alias
  if(spec==="liquidglass")spec="design" // v19 import alias
  if (Object.hasOwn(libraries,spec)) return spec
  const fail=()=>{throw tohiError('import','Unknown library or invalid relative path · مكتبة أو مسار غير صالح '+spec,line)}
  if (!/^\.{1,2}\//.test(spec) || !spec.toLowerCase().endsWith('.tohi') ||
      /[\\:\x00-\x1f?#%]/.test(spec) || spec.length>512) fail()
  const parts=parent.split('/').slice(0,-1)
  for (const part of spec.split('/')) {
    if (part==='.') continue
    if (part==='..') {if (parts.length<=1) fail();parts.pop()}
    else if (!part || part.trim()!==part || part.endsWith('.')) fail()
    else parts.push(part)
  }
  return parts.join('/')
}

function linkProgram(text,parseUnit,options={}) {
  const entry=options.entry || './main.tohi'
  const units=[], visiting=new Set(), visited=new Set(), exports=new Map(), body=[]
  let total=0
  function visit(id,source,entryLine=1) {
    visiting.add(id)
    const imports=[],assets=[]
    let assetBytes=0
    let header=true
    const lines=source.split('\n')
    for (let i=0;i<lines.length;i++) {
      const row=lines[i].trim()
      if (!row || /^(NOTE\b|#|\/\/)/.test(row)) continue
      const asset=row.match(/^(?:ASSET|مورد|ضم)\s+(["'])([^"']+)\1\s+(?:AS|باسم)\s+([\p{L}_][\p{L}\p{N}_]*)$/u)
      if(asset){
        if(id!==entry||!header)throw tohiError('asset','Declare ASSET at the top of the entry file',i+1)
        const name=asset[3],line=i+1
        if(assets.length>=64||assets.some(a=>a.name===name))throw tohiError('asset','Duplicate asset name or more than 64 assets',line)
        let val
        try{val=options.readAsset?.(asset[2])}catch{}
        if(typeof val!=='string')throw tohiError('asset','Invalid or unavailable asset · تعذّر تحميل المورد '+asset[2]+' (use ./assets/ in CLI or XS CODE)',line)
        assetBytes+=val.length
        if(assetBytes>12*1024*1024)throw tohiError('asset','Embedded assets exceed 12 Mi characters',line)
        assets.push({type:'Var',name,line,isConst:true,init:{type:'Lit',val,line}})
        continue
      }
      const use=row.match(/^(?:USE|استخدم|استعمل|جيب)\s+(["'])([^"']+)\1$/u)
      if (!use) {header=false;continue}
      if (!header) throw tohiError('import','Place USE before statements · ضع الاستيراد في أول الملف',i+1)
      const name=moduleId(use[2],id,i+1)
      imports.push({id:name,line:i+1,spec:use[2]})
      lines[i]=''
      if (visiting.has(name)) throw tohiError('cycle','Import cycle · استيراد دائري '+[...visiting,name].join(' → '),i+1)
      if (visited.has(name)) continue
      if (visiting.size>=32 || visited.size+visiting.size>=128)
        throw tohiError('limit','Module limit exceeded',i+1)
      const bundled=Object.hasOwn(libraries,name)
      const code=bundled ? libraries[name] : options.read?.(name)
      if (typeof code!=='string')
        throw tohiError('import','Cannot load · تعذّر تحميل '+name,i+1)
      total+=code.length
      if (total>2*1024*1024) throw tohiError('limit','Project libraries exceed 2 Mi characters',i+1)
      try {visit(name,code,id===entry?i+1:entryLine)}
      catch(e){
        if (!e.file) {e.file=name;e.importLine=id===entry?i+1:entryLine}
        throw e
      }
    }
    const stripped=imports.length ? lines.join('\n') : source
    const input=assets.length?stripped.split('\n'):null
    for(const item of assets)input[item.line-1]=''
    const unit=parseUnit(input?input.join('\n'):stripped)
    unit.body.unshift(...assets)
    for (const node of unit.body) {
      if (id!==entry && node.type!=='FnDecl')
        throw tohiError('import','Library files may contain only USE and TEACH · المكتبات تقبل الدوال فقط',node.line)
      if (node.name && exports.has(node.name))
        throw tohiError('duplicate','Duplicate '+node.name+' from '+exports.get(node.name)+' · اسم مكرر',node.line)
      if (id!==entry) {exports.set(node.name,id);node.file=id;node.importLine=entryLine}
      body.push(node)
    }
    units.push({id,source,stripped,imports,body:unit.body})
    visiting.delete(id)
    visited.add(id)
  }
  visit(entry,text)
  return {ast:{type:'Program',body},units}
}

function bundleSource(units) {
  return units.map(unit=>'NOTE '+unit.id.replace(/[\r\n]/g,' ')+'\n'+unit.stripped.trimEnd()).join('\n\n')+'\n'
}
module.exports = {libraries,moduleId,linkProgram,bundleSource}
