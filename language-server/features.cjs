const path=require('node:path')
const {pathToFileURL,fileURLToPath}=require('node:url')
const {loadProgram,libraries}=require('../compiler/index.cjs')
const {project}=require('../compiler/project.cjs')
const {layout}=require('../compiler/service.cjs')
const {docs,symbols}=require('./catalog.cjs')
const id=/[\p{L}_$][\p{L}\p{M}\p{N}_$]*/gu
const strings=/"(?:\\.|[^"\\])*(?:"|$)|'(?:\\.|[^'\\])*(?:'|$)|`(?:\\.|[^`\\])*(?:`|$)/g
function visible(row){
  if(/^\s*(?:NOTE\b|#|\/\/)/.test(row))return ''
  return row.replace(strings,s=>' '.repeat(s.length))
}
function range(line,start,end){return {start:{line,character:start},end:{line,character:end}}}
function optionsFor(uri,files){
  if(!uri.startsWith('file:'))return {}
  // Not every file: URI is a local path. Windows needs a drive letter, for example.
  // Such a document is still checked, just without local imports.
  const local=key=>{try{return fileURLToPath(key)}catch{return null}}
  const entry=local(uri)
  if(entry===null)return {}
  const buffers=new Map()
  for(const [key,text] of files){
    const name=key.startsWith('file:')?local(key):null
    if(name!==null)buffers.set(name,text)
  }
  return project(entry,buffers)
}
function wordAt(row,pos){
  for(const match of visible(row).matchAll(id)){
    if(match.index<=pos&&pos<=match.index+match[0].length)return match
  }
}
function point(row,pos,items){
  const text=visible(row)
  const word=/[\p{L}\p{N}\p{M}_$]/u
  for(const d of [...items.values()].sort((a,b)=>b.label.length-a.label.length)){
    let i=text.indexOf(d.label)
    while(i!==-1){
      const end=i+d.label.length
      if(i<=pos&&end>=pos&&!word.test(text[i-1]||'')&&!word.test(text[end]||''))return d
      i=text.indexOf(d.label,i+1)
    }
  }
}
function signature(rows,position,items){
  // Maintain a delimiter stack, so commas in arrays and nested calls do not
  // advance the outer signature. JS string offsets match LSP UTF-16 units.
  const stack=[]
  const first=Math.max(position.line-100,0)
  for(let i=first;i<=position.line;i++){
    const row=visible(i===position.line?rows[i].slice(0,position.character):rows[i])
    for(let k=0;k<row.length;k++){
      const c=row[k]
      if('([{'.includes(c)){
        const name=c==='('?row.slice(0,k).match(/([\p{L}\p{M}\p{N}_$]+)\s*$/u)?.[1]:null
        stack.push({item:items.get(name),index:0})
      }else if(')]}'.includes(c))stack.pop()
      else if((c===','||c==='،')&&stack.length)stack.at(-1).index++
    }
  }
  const call=stack.reverse().find(c=>c.item?.params)
  if(!call)return null
  const {item,index}=call
  return {signatures:[{label:item.label+'('+item.params.join(', ')+')',documentation:item.detail,
    parameters:item.params.map(label=>({label}))}],activeSignature:0,activeParameter:Math.min(index,Math.max(item.params.length-1,0))}
}
function indexFile(uri,source,body){
  const rows=source.split(/\r?\n/),declarations=[]
  let ranges=[]
  try{ranges=layout(source).ranges}catch{}
  const endFor=line=>ranges.find(r=>r.startLine===line)?.endLine+1||line
  function add(node,scope,kind,name=node.name,after=0){
    const n=node.line-1
    const match=[...visible(rows[n]||'').matchAll(id)].find(m=>m.index>=after && m[0]===name)
    if(!match)return
    const selection=range(n,match.index,match.index+name.length)
    const end=kind===12||kind===5?endFor(n):n
    const symbol={label:name,kind,params:node.params,scope,uri,selection,
      detail:kind===12?'Function · دالة':kind===14?'Constant · ثابت':'Variable · متغيّر',
      example:rows[n].trim(),span:{start:selection.start,end:{line:end,character:rows[end].length}}}
    declarations.push(symbol)
    return symbol
  }
  function walk(list,scope){
    for(const node of list||[]){
      if(node.type==='FnDecl'){
        const fn=add(node,scope,12)
        if(!fn)continue
        let after=fn.selection.end.character
        for(const name of node.params){
          const param=add({line:node.line},fn,13,name,after)
          if(param)after=param.selection.end.character
        }
        walk(node.body,fn)
      }else{
        if(['Var','Ask','March','ForEach'].includes(node.type))add(node,scope,node.isConst?14:13)
        if(node.type==='Blueprint')add(node,scope,5)
        for(const key of ['body','conseq','alt','tryBody','catchBody','finallyBody'])
          if(Array.isArray(node[key]))walk(node[key],scope)
      }
    }
  }
  walk(body)
  return {rows,uri,declarations}
}
function analyze(uri,files){
  const text=files.get(uri)||'',options=optionsFor(uri,files)
  let units
  try{units=loadProgram(text,options).units}
  catch{
    // Still provide library signatures while the user is typing an incomplete call.
    const header=text.split('\n').filter(l=>/^\s*(?:USE|استخدم|استعمل|جيب)\s+["']/.test(l)).join('\n')
    try{units=loadProgram(header,options).units}catch{units=[{imports:[],body:[]}]}
    units.at(-1).source=text
  }
  const uriOf=id=>Object.hasOwn(libraries,id)?pathToFileURL(path.resolve(__dirname,'../compiler/lib',id+'.tohi')).href:
    options.absolute?pathToFileURL(options.absolute(id)).href:null
  const documents=units.map((unit,i)=>indexFile(i===units.length-1?uri:uriOf(unit.id),unit.source,unit.body))
  const main=documents.at(-1)
  const imports=documents.slice(0,-1).flatMap(doc=>doc.declarations.filter(d=>!d.scope))
  function visibleIn(doc,line){
    const syms=new Map(imports.map(d=>[d.label,d]))
    for(const d of doc.declarations){
      if(!d.scope || (d.scope.selection.start.line<=line&&d.scope.span.end.line>=line))syms.set(d.label,d)
    }
    return syms
  }
  function identify(doc,position){
    const row=doc.rows[position.line]||''
    const word=wordAt(row,position.character)
    if(!word||row[word.index-1]==='.')return
    return visibleIn(doc,position.line).get(word[0])
  }
  function at(position){
    const row=main.rows[position.line]||''
    const items=symbols(text)
    for(const x of visibleIn(main,position.line).values())items.set(x.label,x)
    const token=identify(main,position)
    const imported=units.at(-1).imports.find(x=>x.line===position.line+1)
    return {
      completion(){
        if(/^\s*(?:USE|جيب|استخدم|استعمل)\s+["'][^"']*$/.test(row.slice(0,position.character)))
          return Object.keys(libraries).map(label=>({label,kind:9,detail:'TOHI# library · مكتبة'}))
        return [...items.values()].map(({label,kind,detail,example})=>({label,kind:kind===12?3:kind===13?6:kind||14,detail,documentation:example}))
      },
      signature(){return signature(main.rows,position,items)},
      hover(){
        const d=point(row,position.character,items)
        if(!d)return null
        return {contents:{kind:'plaintext',value:[d.label,d.detail,d.example].filter(Boolean).join('\n')}}
      },
      definition(){
        if(imported)return {uri:uriOf(imported.id),range:range(0,0,0)}
        return token?{uri:token.uri,range:token.selection}:null
      },
      references(includeDeclaration){
        const found=[]
        if(!token)return found
        for(const doc of documents){
          doc.rows.forEach((line,i)=>{
            const code=visible(line)
            const bound=visibleIn(doc,i).get(token.label)
            if(bound!==token)return
            for(const m of code.matchAll(id)){
              if(m[0]!==token.label||code[m.index-1]==='.'||/^\s*:/.test(code.slice(m.index+m[0].length)))continue
              if(!includeDeclaration&&doc.uri===token.uri&&i===token.selection.start.line&&m.index===token.selection.start.character)continue
              found.push({uri:doc.uri,range:range(i,m.index,m.index+m[0].length)})
            }
          })
        }
        return found
      }
    }
  }
  const outline=()=>main.declarations.filter(d=>d.kind===12||d.kind===5||!d.scope)
    .map(d=>({name:d.label,kind:d.kind,detail:d.detail,range:d.span,selectionRange:d.selection}))
  return {at,outline}
}
module.exports={optionsFor,analyze}
