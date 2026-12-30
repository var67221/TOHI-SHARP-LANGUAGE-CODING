// The uninstaller only removes paths shipped in the install image.
const fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'../dist'),app=path.join(root,'TOHI XS CODE')
if(!fs.statSync(path.join(app,'tohi.exe')).isFile())throw Error('Missing CLI')
const lines=[]
function visit(dir){
 for(const item of fs.readdirSync(dir,{withFileTypes:true})){
  if(!item.isDirectory()&&!item.isFile()||/[*?$"\\\r\n]/.test(item.name))throw Error('Unexpected install entry')
  const file=path.join(dir,item.name)
  if(item.isDirectory())visit(file)
  const rel=path.relative(app,file).split(path.sep).join('\\')
  lines.push((item.isDirectory()?'RMDir':'Delete')+' "$INSTDIR\\'+rel+'"')
 }
}
visit(app)
fs.writeFileSync(path.join(root,'uninstall-files.nsh'),lines.join('\n')+'\n')
