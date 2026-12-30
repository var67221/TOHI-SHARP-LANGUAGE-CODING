// Package a verified Electron win32-x64 distribution. Does not run generated programs.
const fs=require('node:fs'),path=require('node:path')
const {flipFuses,FuseVersion,FuseV1Options:F}=require('@electron/fuses')
const {createPackage}=require('@electron/asar')
const R=require('resedit')
const {join}=path
const root=path.resolve(__dirname,'..'),dist=join(root,'dist'),dest=join(dist,'TOHI XS CODE')
process.chdir(root)
async function pack(){
 const version=process.argv[2],nodeLicense=process.argv[3]
 if(!version||!nodeLicense)throw Error('Pass the extracted Electron folder, then the matching Node LICENSE')
 fs.mkdirSync(dest)
 fs.cpSync(version,dest,{recursive:true})
 const exe=join(dest,'TOHI XS CODE.exe'),stock=join(dest,'electron.exe')
 const pe=R.NtExecutable.from(fs.readFileSync(stock),{ignoreCert:true}),res=R.NtExecutableResource.from(pe)
 const group=R.Resource.IconGroupEntry.fromEntries(res.entries)[0]
 const ico=R.Data.IconFile.from(fs.readFileSync('desktop/tohi.ico'))
 R.Resource.IconGroupEntry.replaceIconsForResource(res.entries,group.id,group.lang,ico.icons.map(x=>x.data))
 const info=R.Resource.VersionInfo.fromEntries(res.entries)[0]
 info.setFileVersion(16,0,0,0,1033)
 info.setProductVersion(16,0,0,0,1033)
 info.setStringValues({lang:1033,codepage:1200},{ProductName:'TOHI XS CODE',FileDescription:'TOHI XS CODE',CompanyName:'TOHI#',OriginalFilename:'TOHI XS CODE.exe',InternalName:'TOHI XS CODE',LegalCopyright:'TOHI# contributors · MIT'})
 info.outputToResourceEntries(res.entries);res.outputResource(pe)
 fs.writeFileSync(exe,Buffer.from(pe.generate()));fs.unlinkSync(stock)
 fs.rmSync(join(dest,'resources/default_app.asar'),{force:true})
 await createPackage(join(dist,'xs-app'),join(dest,'resources/app.asar'))
 await flipFuses(exe,{version:FuseVersion.V1,[F.RunAsNode]:false,[F.EnableNodeOptionsEnvironmentVariable]:false,[F.EnableNodeCliInspectArguments]:false,[F.OnlyLoadAppFromAsar]:true})
 for(const [a,b] of [['dist/tohi.exe','tohi.exe'],['LICENSE','TOHI-LICENSE.txt'],[nodeLicense,'NODE-LICENSE.txt'],['desktop/README.md','START.md'],['desktop/TOHI CMD.cmd','TOHI CMD.cmd']])fs.copyFileSync(a,join(dest,b))
 fs.copyFileSync(join(dist,"xs-app/THIRD-PARTY.txt"),join(dest,"UI-LICENSES.txt"))
 fs.copyFileSync("design/LICENSES.txt",join(dest,"DESIGN-LICENSES.txt"))
 fs.cpSync('examples',join(dest,'examples'),{recursive:true})
 console.log(dest)
}
pack().catch(e=>{console.error(e);process.exitCode=1})
