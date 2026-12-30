// Opt-in Node filesystem adapter. Browser, MCP and embedded users need only
// modules.cjs. CLI imports stay below the real directory of the entry file.
const fs = require('node:fs')
const path = require('node:path')

function project(filename,buffers=new Map()) {
  const file=path.resolve(filename)
  const root=path.dirname(file)
  const entry='./'+path.basename(file)
  const absolute=id=>path.resolve(root,id)
  function read(id) {
    const target=absolute(id)
    if (!target.startsWith(root+path.sep) && root!==path.parse(root).root) return
    if (buffers.has(target)) return buffers.get(target)
    try {
      const dir=fs.realpathSync(root)
      const actual=fs.realpathSync(target)
      if (path.relative(dir,actual).split(path.sep)[0]==='..' ||
          path.isAbsolute(path.relative(dir,actual)) || path.extname(actual)!=='.tohi') return
      const info=fs.statSync(actual)
      if (!info.isFile() || info.size>2*1024*1024) return
      return fs.readFileSync(actual,'utf8')
    } catch {return}
  }
  return {entry,read,absolute}
}
module.exports = {project}
