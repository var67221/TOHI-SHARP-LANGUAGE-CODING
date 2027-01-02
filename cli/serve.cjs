// Serve a trusted static web directory on loopback. No directory listings or CGI.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.wasm':'application/wasm','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.woff2':'font/woff2','.wav':'audio/wav','.mp3':'audio/mpeg','.mp4':'video/mp4'}
module.exports=([folder,port='8080',...extra])=>{
 if(!folder||extra.length||!/^\d+$/.test(port)||+port>65535)throw Error('tohi serve directory [port]')
 const root=fs.realpathSync(folder)
 if(!fs.statSync(root).isDirectory())throw Error('Expected a static site folder')
 const server=http.createServer((req,res)=>{
  try{
   if(!['GET','HEAD'].includes(req.method))throw Error()
   const port=server.address().port
   const host=req.headers.host
   if(!['127.0.0.1','localhost'].some(h=>host===h+(port===80?'':':'+port)))throw Error()
   if(req.headers.origin&&req.headers.origin!=='http://'+host)throw Error()
   res.setHeader('Cross-Origin-Resource-Policy','same-origin')
   res.setHeader('Referrer-Policy','no-referrer')
   const parts=decodeURIComponent(req.url.split('?')[0]).slice(1).split('/')
   if(!parts.at(-1))parts[parts.length-1]='index.html'
   let file=root
   for(const p of parts){
    if(!p||p.startsWith('.')||/[\\:\x00-\x1f]/.test(p)||p==='node_modules')throw Error()
    file=path.join(file,p)
    if(fs.lstatSync(file).isSymbolicLink())throw Error()
   }
   const type=types[path.extname(file).toLowerCase()]
   if(!type||!fs.statSync(file).isFile())throw Error()
   res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'})
   if(req.method==='HEAD')return res.end()
   fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res)
  }catch{res.writeHead(404);res.end()}
 })
 server.listen(+port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'))
}
