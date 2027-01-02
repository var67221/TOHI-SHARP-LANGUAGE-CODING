// Opt-in Node filesystem adapter. Browser, MCP and embedded users need only
// modules.cjs. CLI imports stay below the real directory of the entry file.
const fs = require('node:fs')
const path = require('node:path')

function project(filename,buffers=new Map(),{locked=false}={}) {
  const file=path.resolve(filename)
  const root=path.dirname(file)
  const entry='./'+path.basename(file)
  const absolute=id=>path.resolve(root,id)
  // Hash and compile the same bytes. The lock and first-party source tree
  // are the trust root. Bundled runtime libraries ship with the compiler.
  let pins
  function read(id) {
    if(!locked||!/^\.\/lib\//i.test(id))return readSource(id)
    const match=/^\.\/lib\/([a-z]+)\.tohi$/.exec(id)
    if(!match)throw Error('Invalid locked import: '+id)
    const regular=(file,max)=>{
      const st=fs.lstatSync(file)
      if(!st.isFile()||st.size>max)throw Error('Invalid locked file: '+file)
      return fs.readFileSync(file)
    }
    const name=match[1]
    if(!fs.lstatSync(absolute('lib')).isDirectory())throw Error('Invalid lib directory')
    pins??=JSON.parse(regular(absolute('tohi.lock.json'),262144).toString('utf8'))
    if(!pins||!Object.hasOwn(pins,name))throw Error('Unpinned library: '+name)
    const data=regular(absolute(id),2097152)
    if(require('node:crypto').createHash('sha256').update(data).digest('hex')!==pins[name]?.sha256)
      throw Error('Locked library modified: '+name)
    return data.toString('utf8')
  }
  function readSource(id) {
    const target=absolute(id)
    if (!target.startsWith(root+path.sep) && root!==path.parse(root).root) return
    if (buffers.has(target)) return buffers.get(target)
    try {
      const dir=fs.realpathSync(root)
      const actual=fs.realpathSync(target)
      if (path.relative(dir,actual).split(path.sep)[0]==='..' ||
          path.isAbsolute(path.relative(dir,actual)) || path.extname(actual).toLowerCase()!=='.tohi') return
      const info=fs.statSync(actual)
      if (!info.isFile() || info.size>2*1024*1024) return
      return fs.readFileSync(actual,'utf8')
    } catch {return}
  }
  // Only explicit project assets are readable. No directory enumeration or URLs.
  function readAsset(spec){
    const types={'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.wav':'audio/wav','.mp3':'audio/mpeg','.ogg':'audio/ogg','.json':'text','.txt':'text','.csv':'text'}
    const ext=path.extname(spec).toLowerCase()
    if(!Object.hasOwn(types,ext)||!spec.startsWith('./assets/')||spec.length>512||
       /[\\:?#%\x00-\x1f]/.test(spec)||spec.slice(2).split('/').some(k=>!k||k.startsWith('.')||/[. ]$/.test(k)))return
    let file=fs.realpathSync(root)
    for(const part of spec.slice(2).split('/')){
      file=path.join(file,part)
      if(fs.lstatSync(file).isSymbolicLink())return
    }
    const stat=fs.statSync(file)
    if(!stat.isFile()||stat.size>4*1024*1024)return
    const bytes=fs.readFileSync(file)
    if(types[ext]==='text'){
      const text=new TextDecoder('utf8',{fatal:true}).decode(bytes)
      if(ext==='.json')JSON.parse(text)
      return text
    }
    return 'data:'+types[ext]+';base64,'+bytes.toString('base64')
  }
  return {entry,read,absolute,readAsset}
}
function entryFile(input){
  return fs.statSync(input).isDirectory()?path.join(input,'main.tohi'):input
}
module.exports = {project,entryFile}
