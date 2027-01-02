// Only the binary and its interface are exposed. No source is evaluated by JS.
module.exports=function consolePage(wasm){
 return Buffer.from(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>TOHI# · Console</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;background:#101415;color:#f9f5ff;font:500 16px/1.5 system-ui,sans-serif}
main{width:min(94vw,980px);padding:22px 0}header,footer,section,nav,.group,.brand{display:flex;align-items:center;gap:12px}header,footer,section{justify-content:space-between}
header{margin-bottom:24px}.brand{font-weight:750;font-size:21px;letter-spacing:-.045em}.brand b{background:#9ae4d4;color:#0c352f;padding:5px 11px;border-radius:14px;font-size:18px}.label{color:#bac7c5;font-weight:500;letter-spacing:0;font-size:16px}
.screen{background:#1b2325;padding:clamp(6px,1.2vw,14px);border:1px solid #ffffff26;box-shadow:inset 0 1px 0 #fff2,0 20px 50px #04011044;border-radius:27px}
canvas{width:100%;display:block;aspect-ratio:1.8;border-radius:17px;background:#000}
button{cursor:pointer;font:inherit;color:inherit;background:#ffffff10;border:1px solid #fff1;min-height:44px;min-width:44px;border-radius:40px;padding:8px 16px;touch-action:manipulation;transition:background .16s,transform .2s}
button:hover{background:#ffffff24}button:focus-visible{outline:3px solid #a8ede3;outline-offset:3px}button:active,button.down{transform:scale(.93);background:#357769;color:white}
button svg{width:22px;height:22px;display:block;margin:auto;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.square{padding:8px}
section{padding:20px 5px;flex-wrap:wrap}.group{flex-wrap:wrap;justify-content:center}.action{background:#9ae4d4;color:#0c352f;padding-inline:26px;font-weight:700}.action:hover{background:#cef9ef}
footer{padding:14px 5px 0;border-top:1px solid #fff2;gap:8px;font:500 13px/1.5 ui-monospace,monospace;color:#bfb4d3;flex-wrap:wrap}
footer span:before{content:'';display:inline-block;border-radius:50%;width:8px;height:8px;background:#70ead1;box-shadow:0 0 12px #40e1bc88;margin-inline-end:8px}
p{margin:0;color:#bac7c5;font-size:14px;max-width:235px}output{unicode-bidi:isolate}
@media(max-width:740px){header{margin-bottom:16px}.label{display:none}section{gap:16px;justify-content:center}section p{width:100%;text-align:center;max-width:none}nav{gap:6px}.action{padding-inline:18px}footer{font-size:11px}button{padding:8px 12px}}
@media(max-width:410px){section{flex-direction:column}.screen,canvas{border-radius:14px}.brand{font-size:18px}header{gap:5px}.brand{gap:7px}}
@media(prefers-reduced-motion:reduce){button{transition:none}}
</style></head><body><main>
<header><div class="brand" dir="ltr"><b>T#</b>TOHI# <span class="label">/ Console</span></div>
<nav><button id="locale">العربية</button><button class="square" id="capture" aria-label="Save PNG"><svg viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M3 16v4h18v-4"/></svg></button>
<button class="square" id="expand" aria-label="Fullscreen"><svg viewBox="0 0 24 24"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg></button></nav></header>
<div class="screen"><canvas width="720" height="400" role="img" aria-label="TOHI# 80 × 25"></canvas></div>
<section><p id="hint"></p><div class="group"><button id="space" data-key="57" class="action"></button><button data-key="48">B</button><button data-key="28">Enter</button><button data-key="19">R</button></div></section>
<footer dir="ltr"><span>WebAssembly · 80 × 25</span><output id="status"></output></footer>
</main><script>
const $=id=>document.getElementById(id)
const canvas=document.querySelector('canvas'),g=canvas.getContext('2d')
const bytes=Uint8Array.from(atob('${wasm.toString('base64')}'),c=>c.charCodeAt(0))
const {init,step,cell}=new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports
const colors=['#0b0f11','#364872','#137954','#3ab69b','#bd3446','#692a95','#bc6d31','#c8d2d1','#516166','#514ad1','#a9ed8d','#8df2d8','#fe6b64','#e350a3','#ffdc8e','#f2fbfa']
const keys={KeyB:48,Enter:28,KeyW:17,KeyA:30,KeyS:31,KeyD:32,KeyR:19,Space:57,ArrowUp:72,ArrowLeft:75,ArrowDown:80,ArrowRight:77}
let state=init(),count=0,ar=new URLSearchParams(location.search).get('lang')==='ar'
function render(){
 g.font='15px monospace';g.textBaseline='top'
 for(let y=0;y<25;y++)for(let x=0;x<80;x++){
  const v=cell(x,y,state),ch=v&255,a=x*9,b=y*16
  g.fillStyle=colors[(v>>>12)&7];g.fillRect(a,b,9,16)
  g.fillStyle=colors[(v>>>8)&15]
  if(ch===219)g.fillRect(a,b,9,16)
  else if(ch===223||ch===220)g.fillRect(a,b+(ch===220?8:0),9,8)
  else if(ch>=32&&ch<=126)g.fillText(String.fromCharCode(ch),a,b)
 }
 $('status').textContent='FRAME '+String(++count).padStart(3,'0')+'  /  0x'+(state>>>0).toString(16).padStart(8,'0')
}
function translate(){
 document.documentElement.lang=ar?'ar':'en';document.documentElement.dir=ar?'rtl':'ltr'
 $('locale').textContent=ar?'English':'العربية'
 $('hint').textContent=ar?'اختر مفتاحاً لإرساله للبرنامج.':'Send a key to the program.'
 $('space').textContent=ar?'المسافة':'Space'
 $('capture').ariaLabel=ar?'حفظ الصورة':'Save PNG';$('expand').ariaLabel=ar?'ملء الشاشة':'Fullscreen'

}
function input(key){state=step(state,key);render()}
document.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>input(+b.dataset.key))
addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||!keys[e.code]||(['Enter','Space'].includes(e.code)&&e.target.matches('button:focus-visible')))return
 e.preventDefault();input(keys[e.code])
})
$('locale').onclick=()=>{ar=!ar;translate()}
$('capture').onclick=()=>{const a=document.createElement('a');a.download='tohi-console.png';a.href=canvas.toDataURL();a.click()}
$('expand').hidden=!document.fullscreenEnabled
$('expand').onclick=()=>document.fullscreenElement?document.exitFullscreen():canvas.requestFullscreen()
translate();render()
</script></body></html>`)
}
