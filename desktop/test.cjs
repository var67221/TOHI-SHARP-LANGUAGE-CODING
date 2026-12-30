// Development-only Electron integration test. The packaged editor excludes this file.
const {app,dialog}=require('electron'),fs=require('node:fs'),path=require('node:path')
const dir=fs.mkdtempSync(path.join(process.env.TOHI_DESK_TEST_DIR||require('node:os').tmpdir(),'xs-'))
const wait=n=>new Promise(r=>setTimeout(r,n))
console.log('QA directory',dir)
app.on('browser-window-created',(_,win)=>{
 const wc=win.webContents
 wc.on('console-message',(_,a,b)=>console.log(a.message||b))
 const js=code=>wc.executeJavaScript(code)
 const click=id=>js('document.getElementById('+JSON.stringify(id)+').click()')
 async function until(cond){
  for(let n=0;n<160;n++){if(await js(cond))return;await wait(100)}
  throw Error('timeout '+cond+' '+await js('document.body.innerText.slice(-450)'))
 }
 const shot=async name=>{await wait(580);fs.writeFileSync(path.join(dir,name+'.png'),(await wc.capturePage()).toPNG())}
 wc.once('did-finish-load',async()=>{
  try{
   await until("!!document.querySelector('.cm-content')")
   await shot('desk')
   await click('prefs')
   await js("const slider=document.getElementById('size');slider.value=19;slider.dispatchEvent(new Event('input'))")
   await until("document.querySelector('#pixels').textContent==='19 px'")
   await shot('prefs')
   await js("slider.value=16;slider.dispatchEvent(new Event('input'));document.getElementById('provider').close()")
   await click('share');await click('agent')
   await click('find');await shot('find')
   await js("document.querySelector('.cm-search button[name=close]').click()")
   await click('share');await click('agent')
   await click('run');await until("document.querySelector('#output').innerText.includes('26000')")
   await click('check');await until("document.querySelector('#output').innerText.includes('instructions')")
   await click('asm');await until("document.querySelector('#output').innerText.includes('PRINT')")
   await click('lang');await click('build');await shot('build')
   dialog.showSaveDialog=async()=>({filePath:path.join(dir,'demo.html')})
   await js("document.querySelector('#target').value='html'");await click('export')
   await until("document.querySelector('#output').innerText.includes('demo.html')")
   if(!fs.readFileSync(path.join(dir,'demo.html'),'utf8').includes('__BYTECODE'))throw Error('Missing bytecode')
   await js("document.querySelectorAll('#samples button')[4].click()")
   await until("document.querySelector('#tabs').innerText.includes('tigris')")
   await click('run');await until("document.querySelector('#phase').innerText.includes('ops')")
   await shot('art')
   const f=path.join(dir,'abc.tohi')
   fs.writeFileSync(f,'گول ٤٢')
   dialog.showOpenDialog=async()=>({filePaths:[f]})
   await click('open');await until("document.querySelector('#tabs').innerText.includes('abc.tohi')")
   await click('run');await until("document.querySelector('#output').innerText.includes('42')")
   await click('lang')
   console.log('XS desktop tests passed')
   app.exit(0)
  }catch(e){console.error(e);await shot('failure');app.exit(1)}
 })
})
require('../dist/xs-app/desktop/main.cjs')
