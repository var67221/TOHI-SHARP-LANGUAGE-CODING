// Only the installed stand-alone Windows executable may register its own directory.
module.exports=mode=>{
 if(process.platform!=='win32'||!require('node:sea').isSea())throw Error('Windows installer only')
 const path=require('node:path'),dir=path.dirname(process.execPath)
 if(dir.toLowerCase()!==path.join(process.env.LOCALAPPDATA,'Programs','TOHI Language').toLowerCase())throw Error('Unexpected install location')
 const script=`
 $ErrorActionPreference='Stop'
 $key=[Microsoft.Win32.Registry]::CurrentUser.CreateSubKey('Environment')
 $raw=$key.GetValue('Path','',[Microsoft.Win32.RegistryValueOptions]::DoNotExpandEnvironmentNames)
 $kind=if($key.GetValueNames() -contains 'Path'){$key.GetValueKind('Path')}else{[Microsoft.Win32.RegistryValueKind]::ExpandString}
 $dir=$env:TOHI_INSTALL_DIR
 $flag='TOHI_PathAdded'
 $parts=@($raw.Split(';'))
 if($env:TOHI_PATH_MODE -eq 'add'){
   if($parts -notcontains $dir){
     $next=if($raw){$raw.TrimEnd(';')+';'+$dir}else{$dir}
     if($next.Length -gt 32766){throw 'User PATH exceeds Windows limit'}
     $key.SetValue('Path',$next,$kind)
     $key.SetValue($flag,$dir)
   }
 }elseif($key.GetValue($flag) -eq $dir){
   $key.SetValue('Path',(($parts|Where-Object {$_ -ne $dir}) -join ';'),$kind)
   $key.DeleteValue($flag)
 }
 $key.Close()`
 require('node:child_process').execFileSync(path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe'),
 ['-NoProfile','-NonInteractive','-Command',script],{env:{...process.env,TOHI_INSTALL_DIR:dir,TOHI_PATH_MODE:mode},windowsHide:true})
}
