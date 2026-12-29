const {parseProgram, compileBytecode, splitTopLines, BLOCK_OPENERS} = require('./index.cjs')

function compile(text) {
  return compileBytecode(parseProgram(text))
}

// The parser already knows the aliases and which THEN forms close implicitly.
function layout(text) {
  const rows = text.split(/\r?\n/)
  const stack = [], ranges = []
  const lines = new Map(splitTopLines(text).map(g => [g.line,g]))
  const formatted = rows.map((row,i) => {
    const g = lines.get(i+1)
    const first = g?.items[0]?.text || ''
    if (first === 'ENOUGH') {
      const startLine = stack.pop()
      if (startLine !== undefined && i > startLine+1)
        ranges.push({startLine,endLine:i-1,kind:'region'})
    }
    const branch = /^(ELSE |IF IT EXPLODES|NO MATTER WHAT)/.test(first)
    const indent = Math.max(0,stack.length - Number(branch))
    if (g && !g.hasThen && BLOCK_OPENERS.test(first)) stack.push(i)
    return row.trim() ? '  '.repeat(Math.min(128,indent))+row.trim() : ''
  })
  return {ranges,formatted:formatted.join(text.includes('\r\n')?'\r\n':'\n')}
}
function format(text) {
  const before = parseProgram(text)
  const result = layout(text).formatted
  if (JSON.stringify(parseProgram(result)) !== JSON.stringify(before))
    throw Error('Formatting would change the program. Original kept.')
  return result
}
function diagnostics(text) {
  try { compile(text); return [] }
  catch (e) {
    const rows = text.split(/\r?\n/)
    const line = Math.min(rows.length-1, Math.max(0,(e.line||1)-1))
    const start = Math.max(0,rows[line].search(/\S/))
    return [{range:{start:{line,character:start},end:{line,character:rows[line].length}},
      severity:1,source:'TOHI#',code:e.tohiCode||'compile',message:e.message}]
  }
}
module.exports = {compile,layout,format,diagnostics}
