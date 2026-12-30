const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {execFileSync}=require('node:child_process')
const home=path.join(os.homedir(),'.tohi')
const vault=path.join(home,'upload.dpapi')
const win=process.platform==='win32'
function settings(){
 const key=path.resolve(process.env.TOHI_KEYSTORE||path.join(home,'upload.p12'))
 const alias=process.env.TOHI_KEY_ALIAS||'tohi-upload'
 if(!/^[\p{L}\p{N}_.][\p{L}\p{N}_. -]{0,127}$/u.test(alias))throw Error('Invalid TOHI_KEY_ALIAS')
 if(path.basename(key).toLowerCase()==='debug.p12'||alias.toLowerCase()==='androiddebugkey')throw Error('Use a dedicated release keystore')
 return {key,alias}
}
function powershell(script,interactive=false){
 const psHome=path.join(process.env.SystemRoot||process.env.SYSTEMROOT,'System32','WindowsPowerShell','v1.0')
 const exe=path.join(psHome,'powershell.exe')
 // A parent pwsh session can supply incompatible PowerShell 7 modules to Windows PowerShell.
 const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>key.toLowerCase()!=='psmodulepath'))
 env.PSModulePath=path.join(psHome,'Modules')
 return execFileSync(exe,['-NoProfile','-EncodedCommand',Buffer.from("$ErrorActionPreference='Stop';"+script,'utf16le').toString('base64')],{encoding:'utf8',stdio:interactive?'inherit':'pipe',windowsHide:!interactive,env:{...env,TOHI_VAULT:vault,TOHI_KS:settings().key,TOHI_ALIAS:settings().alias}})
}
function credentials(){
 const {key,alias}=settings()
 if(!fs.existsSync(key))throw Error('Missing release keystore. Run tohi signing init once or set TOHI_KEYSTORE and TOHI_KEY_ALIAS.')
 let pass=process.env.TOHI_STORE_PASS
 if(!pass&&win&&fs.existsSync(vault)&&!process.env.TOHI_KEYSTORE){
  try{
   const data=powershell('$s=ConvertTo-SecureString (Get-Content -LiteralPath $env:TOHI_VAULT -Raw).Trim();[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes([Net.NetworkCredential]::new("",$s).Password))')
   pass=Buffer.from(data.trim(),'base64').toString('utf8')
  }catch{throw Error('Cannot unlock Windows signing credentials. Run tohi signing remember again.')}
 }
 if(!pass)throw Error('Set TOHI_STORE_PASS in the environment or use tohi signing remember on Windows with the default key.')
 return {key,alias,env:{TOHI_STORE_PASS:pass,TOHI_KEY_PASS:process.env.TOHI_KEY_PASS||pass}}
}
function command(args){
 const {key,alias}=settings()
 if(args.length!==1||!['init','remember','forget'].includes(args[0]))throw Error('Usage: tohi signing init | remember | forget')
 if(args[0]==='forget'){fs.rmSync(vault,{force:true});return console.log('Removed saved password only.')}
 if(args[0]==='remember'){
  if(!win||process.env.TOHI_KEYSTORE||!fs.existsSync(key))throw Error('Requires Windows and the default upload.p12 keystore')
  powershell(`$s=if($env:TOHI_STORE_PASS){ConvertTo-SecureString $env:TOHI_STORE_PASS -AsPlainText -Force}else{Read-Host 'Keystore password' -AsSecureString}
   $env:TOHI_STORE_PASS=[Net.NetworkCredential]::new("",$s).Password
   & keytool '-list' '-keystore' $env:TOHI_KS '-alias' $env:TOHI_ALIAS '-storepass:env' TOHI_STORE_PASS | Out-Null
   if($LASTEXITCODE -ne 0){exit 1}
   [IO.File]::WriteAllText($env:TOHI_VAULT,(ConvertFrom-SecureString $s),[Text.Encoding]::ASCII)`,true)
  return console.log('Password protected for this Windows account. Use tohi signing forget to remove it.')
 }
 if(fs.existsSync(key))throw Error('Keystore exists. Back it up and reuse it. Refusing to replace it.')
 fs.mkdirSync(path.dirname(key),{recursive:true,mode:0o700})
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tohi-key-'))
 try{
  const temp=path.join(dir,'upload.p12')
  const pwd=process.env.TOHI_STORE_PASS?['-storepass:env','TOHI_STORE_PASS']:[]
  if(!pwd.length&&!process.stdin.isTTY)throw Error('Use an interactive terminal or set TOHI_STORE_PASS')
  execFileSync('keytool',['-genkeypair','-keystore',temp,'-storetype','PKCS12','-alias',alias,...pwd,'-keyalg','RSA','-keysize','3072','-validity','10950','-dname','CN=TOHI Android Upload'],{stdio:'inherit'})
  fs.writeFileSync(key,fs.readFileSync(temp),{flag:'wx',mode:0o600})
  console.log('Back up the key and password separately: '+key+' ('+alias+')')
  if(win&&!process.env.TOHI_KEYSTORE)console.log('Run tohi signing remember to enable automatic signing for this Windows account.')
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
module.exports={credentials,command}
