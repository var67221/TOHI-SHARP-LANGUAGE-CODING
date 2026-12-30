const {parseProgram, compileBytecode, splitTopLines, BLOCK_OPENERS} = require('./index.cjs')

function compile(text,options) {
  return compileBytecode(parseProgram(text,options))
}

// The parser already knows the aliases and which THEN forms close implicitly.
function layout(text) {
  const rows = text.split(/\r?\n/)
  const stack = [], ranges = []
  const lines = new Map(splitTopLines(text).map(g => [g.line,g]))
  const continuations=new Map()
  for(const g of lines.values()){
    if(g.endLine>g.line+1)ranges.push({startLine:g.line-1,endLine:g.endLine-2,kind:'region'})
    for(let j=g.line+1;j<=g.endLine;j++)continuations.set(j,j===g.endLine?0:1)
  }
  const formatted = rows.map((row,i) => {
    const g = lines.get(i+1)
    const first = g?.items[0]?.text || ''
    if (first === 'ENOUGH') {
      const startLine = stack.pop()
      if (startLine !== undefined && i > startLine+1)
        ranges.push({startLine,endLine:i-1,kind:'region'})
    }
    const branch = /^(ELSE |IF IT EXPLODES|NO MATTER WHAT)/.test(first)
    const indent = Math.max(0,stack.length - Number(branch) + (continuations.get(i+1)||0))
    if (g && !g.hasThen && BLOCK_OPENERS.test(first)) stack.push(i)
    return row.trim() ? '  '.repeat(Math.min(128,indent))+row.trim() : ''
  })
  return {ranges,formatted:formatted.join(text.includes('\r\n')?'\r\n':'\n')}
}
function format(text,options) {
  const before = parseProgram(text,options)
  const result = layout(text).formatted
  if (JSON.stringify(parseProgram(result,options)) !== JSON.stringify(before))
    throw Error('Formatting would change the program. Original kept.')
  return result
}
function diagnostics(text,options) {
  try { compile(text,options); return [] }
  catch (e) {
    const rows = text.split(/\r?\n/)
    const line = Math.min(rows.length-1, Math.max(0,(e.importLine||e.line||1)-1))
    const start = Math.max(0,rows[line].search(/\S/))
    return [{range:{start:{line,character:start},end:{line,character:rows[line].length}},
      severity:1,source:'TOHI#',code:e.tohiCode||'compile',message:(e.file?e.file+":"+e.line+" · ":"")+e.message}]
  }
}
// Offer a fix only when appending the missing closers compiles the exact
// document. Never guess at missing imports or rewrite an existing line.
function closeBlocks(text,options){
  if (text.length>131072) return
  const newline=text.includes('\r\n')?'\r\n':'\n'
  const lines=text.split(/\r?\n/)
  const at={line:lines.length-1,character:lines.at(-1).length}
  const terminate=!lines.at(-1).length
  const endings=[]
  let trial=text
  for(let i=0;i<=12;i++){
    try{
      compile(trial,options)
      if(!endings.length)return
      return {range:{start:at,end:at},newText:trial.slice(text.length),endings}
    }catch(error){
      if(error.file||error.tohiCode!=='002'||!error.message.includes('بلا ENOUGH'))return
      const opening=lines[error.line-1]||''
      if(!opening.trim())return
      const ar=/^\s*[\u0600-\u06ff]/.test(opening)
      const standard=/^\s*(?:إذا|دالة|كل إطار)/.test(opening)||/^\s*(?:اطبع|دع|أرجع|نهاية) /m.test(text)
      const end=ar?(standard?'نهاية':'بس'):'ENOUGH'
      endings.push(end)
      trial+=(terminate?'':newline)+opening.match(/^\s*/)[0]+end+(terminate?newline:'')
    }
  }
}
module.exports = {compile,layout,format,diagnostics,closeBlocks}
