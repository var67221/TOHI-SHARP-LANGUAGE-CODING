const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {execFileSync}=require('node:child_process')
const {join}=path
const asset=name=>fs.readFileSync(join(__dirname,'mobile',name))
function mobile(target,html,name,id){
 const slug=name.toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,48)
 id=id||'org.tohi.app'+(slug||'sample')
 if(!/^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*){2,}$/.test(id)||id.length>160)throw Error('Use a lowercase application ID such as org.example.demo')
 const label=name.replace(/[^\p{L}\p{N} _-]/gu,'').slice(0,48)||'TOHI'
 const safe=html.replace(/<style>/i,'<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data: blob:; media-src data: blob:"><style>')
 if(target==='ios'||target==='ipa')return {
  'App/TohiApp.swift':asset('TohiApp.swift'),'App/index.html':safe,
  'project.yml':`name: TohiApp
targets:
  TohiApp:
    type: application
    platform: iOS
    deploymentTarget: '16.0'
    sources: [App]
    settings:
      base:
        PRODUCT_BUNDLE_IDENTIFIER: ${id}
        GENERATE_INFOPLIST_FILE: YES
        INFOPLIST_KEY_CFBundleDisplayName: "${label}"
        INFOPLIST_KEY_UILaunchScreen_Generation: YES
        MARKETING_VERSION: 1.0.0
        CURRENT_PROJECT_VERSION: 1
        SWIFT_VERSION: '5.0'
`,
  'README.txt':'On macOS install Xcode and XcodeGen. Run xcodegen generate, open TohiApp.xcodeproj, choose a signing team and unique ID. Product > Archive > Distribute App. No Apple credentials are included.\n'
 }
 const manifest=`<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="${id}" android:versionCode="1" android:versionName="1.0">
 <uses-sdk android:minSdkVersion="24" android:targetSdkVersion="35"/>
 <application android:label="${label}" android:allowBackup="false" android:usesCleartextTraffic="false" android:theme="@android:style/Theme.Material.Light.NoActionBar">
 <activity android:name="tohi.app.MainActivity" android:exported="true">
 <intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter>
 </activity></application></manifest>`
 if(target==='apk')return apk(manifest,safe)
 return {'settings.gradle':"pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }\nrootProject.name='TohiApp'\n",
 'build.gradle':`plugins { id 'com.android.application' version '8.7.3' }
android {
 namespace 'tohi.app'
 compileSdk 35
 defaultConfig {
  applicationId '${id}'
  minSdk 24
  targetSdk 35
  versionCode 1
  versionName '1.0'
 }
}`,
 'src/main/AndroidManifest.xml':manifest.replace(' package="'+id+'"',''),
 'src/main/java/tohi/app/MainActivity.java':asset('MainActivity.java'),
 'src/main/assets/index.html':safe,
 'README.txt':'Android Studio, SDK 35, JDK 17 and Gradle 8.9. Use gradle assembleDebug or gradle bundleRelease. Configure your release key locally.'}
}
function apk(manifest,html){
 const sdk=process.env.ANDROID_HOME||process.env.ANDROID_SDK_ROOT
 if(!sdk)throw Error('Set ANDROID_HOME to SDK 35 with build-tools 35.0.0 and JDK 17+ or export android')
 const tools=join(sdk,'build-tools','35.0.0'),jar=join(sdk,'platforms','android-35','android.jar')
 const exe=n=>join(tools,n+(process.platform==='win32'?'.exe':''))
 const dir=fs.mkdtempSync(join(os.tmpdir(),'tohi-apk-'))
 const run=(tool,...args)=>execFileSync(tool,args,{cwd:dir,timeout:90000,windowsHide:true,stdio:['ignore','pipe','pipe']})
 const java=(name,...args)=>run('java','-cp',join(tools,'lib',name+'.jar'),...args)
 try{
  fs.mkdirSync(join(dir,'assets'))
  for(const [n,v] of [['AndroidManifest.xml',manifest],['assets/index.html',html],['MainActivity.java',asset('MainActivity.java')]])fs.writeFileSync(join(dir,n),v)
  run('java','com.sun.tools.javac.Main','-encoding','UTF-8','-source','8','-target','8','-bootclasspath',jar,'-d','.','MainActivity.java')
  java('d8','com.android.tools.r8.D8','--lib',jar,'--min-api','24','--output','.',...fs.readdirSync(join(dir,'tohi/app')).map(n=>'tohi/app/'+n))
  run(exe('aapt'),'package','-M','AndroidManifest.xml','-I',jar,'-A','assets','-F','temp.apk')
  run(exe('aapt'),'add','temp.apk','classes.dex')
  run(exe('zipalign'),'4','temp.apk','aligned.apk')
  const keys=join(os.homedir(),'.tohi'),key=join(keys,'debug.p12')
  fs.mkdirSync(keys,{recursive:true,mode:0o700})
  if(!fs.existsSync(key)){
   run('keytool','-genkeypair','-keystore','debug.p12','-alias','debug','-storepass','android','-keypass','android','-keyalg','RSA','-keysize','2048','-validity','3650','-dname','CN=TOHI Debug')
   fs.writeFileSync(key,fs.readFileSync(join(dir,'debug.p12')),{flag:'wx',mode:0o600})
  }
  const sign=(...args)=>java('apksigner','com.android.apksigner.ApkSignerTool',...args)
  sign('sign','--ks',key,'--ks-pass','pass:android','--out','signed.apk','aligned.apk')
  sign('verify','signed.apk')
  return fs.readFileSync(join(dir,'signed.apk'))
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
module.exports={mobile}
module.exports.ipa=function(files,dest){
 if(process.platform!=='darwin')throw Error('IPA signing requires macOS and Xcode. Select ios to generate the XcodeGen project.')
 const team=process.env.TOHI_APPLE_TEAM,plist=process.env.TOHI_EXPORT_PLIST
 if(!/^[A-Z0-9]{10}$/.test(team||'')||!plist)throw Error('Set TOHI_APPLE_TEAM and TOHI_EXPORT_PLIST first')
 const tmp=fs.mkdtempSync(join(os.tmpdir(),'tohi-ios-'))
 try{
  const cwd=join(tmp,'ios')
  require('./build.cjs').save(cwd,files)
  const run=(tool,...args)=>execFileSync(tool,args,{cwd,timeout:600000})
  run('xcodegen','generate')
  run('xcodebuild','-scheme','TohiApp','-destination','generic/platform=iOS','-archivePath','app.xcarchive','DEVELOPMENT_TEAM='+team,'archive')
  run('xcodebuild','-exportArchive','-archivePath','app.xcarchive','-exportPath','export','-exportOptionsPlist',path.resolve(plist))
  const file=fs.readdirSync(join(cwd,'export')).find(f=>f.endsWith('.ipa'))
  if(!file)throw Error('No IPA exported')
  fs.copyFileSync(join(cwd,'export',file),dest,fs.constants.COPYFILE_EXCL)
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
}
