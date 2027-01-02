const END='<\/script>';
function makeWebPage(bundle, db, quality, TOHI_ENGINE_SOURCE, preview=false){
  const hostRuntime = `
const __BYTECODE = ${JSON.stringify({entry:bundle.entry,functions:bundle.functions,stats:bundle.stats}).replace(/</g,'\\u003c')};
const __DB = ${JSON.stringify(db).replace(/</g,'\\u003c')};
const __send=(t,c)=>parent.postMessage({tohi:String(t),c},'*');
let __t0=performance.now(), __last=__t0, __dt=1/60;
let __au, __canvasEl, __timers=new Set(), __held=new Set(), __mouse={x:0,y:0,down:false}, __fx=[], __signals={};
let __vmRef=null, __world=null, __threeLoaded=false;

function __make(tag,txt){const e=document.createElement(tag);e.textContent=txt;document.body.append(e);return e}
let __g,__w=360,__h=240,__ink,__states=[],__paths=new Map(),__seed=null;
const __base=()=>__g.setTransform(__canvasEl.width/__w,0,0,__canvasEl.height/__h,0,0);
function __size(w,h){
 if(!Number.isFinite(w+h)||w<1||h<1||Math.max(w,h)>16384)throw Error('أبعاد اللوحة من 1 إلى 16384');
 if(!__canvasEl){__canvasEl=__make('canvas','');__canvasEl.style.touchAction='none'}
 const c=__canvasEl,k=Math.min(${quality}||devicePixelRatio||1,8192/w,8192/h,Math.sqrt(16777216/(w*h)));
 __w=w;__h=h;c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));
 c.style.width=w+'px';c.style.setProperty('--aspect',w/h);
 __g=c.getContext('2d');__base();__g.lineJoin=__g.lineCap='round';__g.imageSmoothingQuality='high';
 __ink={fill:'#c3e59a',stroke:'#fff',weight:2,font:'sans-serif',bold:400};__states=[];
 parent.postMessage({resolution:[c.width,c.height]},'*')
}
function __ctx(){if(!__canvasEl)__size(360,240);return __g}
function __clearUI(){__lensObserver?.disconnect();__releaseTracks();__stack=[];document.body.replaceChildren();__canvasEl=__g=null;parent.postMessage({cleared:true},'*')}
function __gradient(g,colors){
 if(colors.length<2)throw Error('التدرج يحتاج لونين على الأقل');
 colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g
}
function __paint(p,c,w=0){
 const g=__ctx();
 if(w>0){g.strokeStyle=c??__ink.stroke;g.lineWidth=w;g.stroke(p)}
 else{g.fillStyle=c??__ink.fill;g.fill(p)}
}
function __screen(c){
 const g=__ctx();g.save();__base();g.shadowBlur=0;g.globalCompositeOperation='source-over';g.globalAlpha=1;
 if(c==null)g.clearRect(0,0,__w,__h);else{g.fillStyle=c;g.fillRect(0,0,__w,__h)}g.restore()
}
addEventListener('message',e=>{if(e.source===parent&&e.data==='png'&&__canvasEl)__canvasEl.toBlob(blob=>parent.postMessage({png:blob},'*'))});
addEventListener('blur',()=>{__held.clear();__mouse.down=false});
addEventListener('pointercancel',()=>__mouse.down=false);
function __fail(e){__send(String(e),'e');}

addEventListener('keydown',e=>{__held.add(e.key);if(e.target.tagName!=='INPUT'&&(e.key===' '||e.key.startsWith('Arrow')))e.preventDefault()});
addEventListener('keyup',e=>__held.delete(e.key));
const __mv=e=>{const c=__canvasEl;if(!c)return;const r=c.getBoundingClientRect();__mouse.x=(e.clientX-r.left)*__w/(r.width||1);__mouse.y=(e.clientY-r.top)*__h/(r.height||1)};
addEventListener('pointermove',__mv);
addEventListener('pointerdown',e=>{__mv(e);__mouse.down=true});
addEventListener('pointerup',()=>__mouse.down=false);

function __cease(){__timers.forEach(h=>{h.live=false;clearTimeout(h.id);cancelAnimationFrame(h.raf)});__timers.clear()}
function __dot(c,i=0){const g=__ctx();return{x:20+Math.random()*(__w-40),y:20+Math.random()*(__h-40),vx:-4+Math.random()*8,vy:-4+Math.random()*8,r:c?15:6,c:c||'hsl('+(i*37)+',80%,62%)'}}

const __images=new Map(),__voices=new Set()
async function __preload(){
 for(const f of __BYTECODE.functions)for(const value of f.consts){
  if(typeof value!=='string'||!value.startsWith('data:image/')||__images.has(value))continue
  if(!['png','jpeg','webp'].some(type=>value.startsWith('data:image/'+type+';base64,')))continue
  const img=new Image();img.src=value
  await img.decode()
  __images.set(value,img)
 }
}
let __stack=[],__renderedStyle
function __element(tag,cls,text){
 const node=document.createElement(tag)
 node.className=cls
 if(text!=null)node.textContent=String(text)
 ;(__stack.at(-1)||document.body).append(node)
 return node
}
function __control(kind,label,value,fn){
 const node=__element('button','td-'+kind,label)
 node.type='button'
 if(kind==='switch'){
  node.role='switch'
  node.setAttribute('aria-checked',String(!!value))
 }
 node.onclick=()=>{
  if(kind==='switch')node.setAttribute('aria-checked',String(node.getAttribute('aria-checked')!=='true'))
  __vmRef.runFiber(fn,[]).catch(__fail)
 }
}
function __capabilities(){
 const media=q=>matchMedia(q).matches
 return {width:innerWidth,height:innerHeight,ratio:devicePixelRatio,
   compact:innerWidth<600,touch:navigator.maxTouchPoints>0,coarse:media('(pointer: coarse)'),
   dark:media('(prefers-color-scheme: dark)'),reducedMotion:media('(prefers-reduced-motion: reduce)'),
   online:navigator.onLine,fullscreen:!!document.fullscreenEnabled,offlineCache:'serviceWorker' in navigator,
   gamepad:typeof navigator.getGamepads==='function',standalone:media('(display-mode: standalone)')}
}
// Named animation tracks scoped to the current Web VM view.
const __tracks=new Map(), __reduce=matchMedia('(prefers-reduced-motion: reduce)')
function __releaseTracks(){
 for(const track of __tracks.values())for(const a of track)a.cancel()
 __tracks.clear()
}
function __reduceTracks(){
 if(__reduce.matches)__releaseTracks()
}
__reduce.addEventListener?.('change',__reduceTracks)
function __motionTarget(){
 const node=__stack.at(-1)?.lastElementChild||document.body.lastElementChild
 if(!node||node.tagName==='SCRIPT')throw Error('Create a view before animating it')
 return node
}
function __animate(name,frames,ms,delay,step,style,repeat){
 if(typeof name!=='string'||!name.length||name.length>128)throw Error('Invalid animation name')
 if(!Number.isFinite(ms)||ms<1||ms>600000||![delay,step].every(n=>Number.isFinite(n)&&n>=0&&n<=600000))throw Error('Invalid motion timing in milliseconds')
 if(!Array.isArray(frames)||frames.length<2||frames.length>240)throw Error('Expected 2–240 motion frames')
 const keys=frames.map(f=>{
   if(!Array.isArray(f)||f.length!==5||!f.every(Number.isFinite)||f[2]<0||f[4]<0||f[4]>1)throw Error('Frame: [x, y, scale, degrees, opacity]')
   return {transform:'translate3d('+f[0]+'px,'+f[1]+'px,0) scale('+f[2]+') rotate('+f[3]+'deg)',opacity:f[4]}
 })
 const target=__motionTarget(),nodes=step?[...target.children]:[target]
 if(!nodes.length||nodes.length>512)throw Error('Expected 1–512 animation targets')
 const easings={linear:'linear',smooth:'cubic-bezier(.2,0,0,1)',snap:'cubic-bezier(.2,1.45,.4,1)'}
 if(!Object.hasOwn(easings,style))throw Error('Use smooth, linear or snap')
 const previous=__tracks.get(name)||[]
 if(!previous.length&&__tracks.size>=128)throw Error('Too many active animation names')
 previous.forEach(a=>a.cancel())
 __tracks.delete(name)
 if(__reduce.matches||!target.animate)return
 const track=[]
 try{
  for(const [i,node] of nodes.entries()){
   const a=node.animate(keys,{duration:ms,delay:delay+i*step,easing:easings[style],iterations:repeat?Infinity:1,fill:'both'})
   track.push(a)
  }
 }catch(error){track.forEach(a=>a.cancel());throw error}
 __tracks.set(name,track)
}
function __controlMotion(name,mode,value){
 const track=__tracks.get(name)
 if(!track)return false
 if(mode==='speed'&&(!Number.isFinite(value)||value<.05||value>10))throw Error('Speed must be 0.05–10')
 if(mode==='seek'&&(!Number.isFinite(value)||value<0||value>1))throw Error('Position must be 0–1')
 for(const a of track){
  if(mode==='seek'){
    const timing=a.effect.getTiming();a.pause();a.currentTime=timing.delay+value*timing.duration
  }else if(mode==='speed')a.playbackRate=value
  else if(mode==='reverse'){
   const timing=a.effect.getTiming()
   if(timing.iterations===Infinity){
    const phase=(a.currentTime||0)%timing.duration
    a.effect.updateTiming({direction:timing.direction==='reverse'?'normal':'reverse'})
    a.currentTime=timing.duration-phase
    a.play()
   }else a.reverse()
  }else if(mode==='pause')a.pause()
  else if(mode==='play')a.play()
  else if(mode==='cancel')a.cancel()
 }
 if(mode==='cancel')__tracks.delete(name)
 return true
}
const __scenes=new WeakMap()
// A rounded rectangle's signed distance gives both the rim thickness and
// surface normal. Encode the refracted sample offsets into SVG's R/G channels.
let __lensID=0,__lensObserver
function __svg(tag,attrs={}){
 const el=document.createElementNS('http://www.w3.org/2000/svg',tag)
 for(const [key,v] of Object.entries(attrs))el.setAttribute(key,v)
 return el
}
function __fitLens(el){
 const w=el.offsetWidth,h=el.offsetHeight
 if(!w||!h)return
 const pill=el.querySelector(':scope > .td-lens'),active=el.querySelector(':scope > [aria-pressed=true]')
 if(pill&&active){
  pill.style.width=active.offsetWidth+'px'
  pill.style.transform='translateX('+active.offsetLeft+'px)'
  requestAnimationFrame(()=>pill.classList.add('ready'))
 }
 const radius=Math.min(parseFloat(getComputedStyle(el).borderRadius),w/2,h/2)
 const key=[w,h,radius].join('/')
 if(key===el.dataset.lensSize||!CSS.supports('backdrop-filter','url("#lens") blur(1px)'))return
 el.dataset.lensSize=key
 const k=Math.min(1,900/w,450/h,Math.sqrt(180000/(w*h)))
 const map=document.createElement('canvas')
 const W=map.width=Math.max(1,Math.round(w*k)),H=map.height=Math.max(1,Math.round(h*k))
 const ctx=map.getContext('2d'),pixels=ctx.createImageData(W,H)
 const rim=Math.min(21,h*.28,w*.28)
 for(let y=0,p=0;y<H;y++){
  const dy=(y+.5)*h/H-h/2,b=Math.abs(dy)-h/2+radius
  for(let x=0;x<W;x++,p+=4){
   const dx=(x+.5)*w/W-w/2,a=Math.abs(dx)-w/2+radius
   const len=a>0&&b>0?Math.sqrt(a*a+b*b):0
   const depth=radius-(len||Math.max(a,b))
   const bend=depth>=rim?0:Math.pow(1-Math.max(0,depth)/rim,2)*125
   pixels.data[p]=128-Math.sign(dx)*bend*(len?a/len:+(a>b))
   pixels.data[p+1]=128-Math.sign(dy)*bend*(len?b/len:+(b>=a))
   pixels.data[p+3]=255
  }
 }
 ctx.putImageData(pixels,0,0)
 if(!el._optics){
  const defs=__svg('svg',{width:0,height:0,'aria-hidden':'true'})
  defs.style.position='absolute'
  const id='td-optics-'+(++__lensID)
  const filter=__svg('filter',{id,x:0,y:0,width:'100%',height:'100%','color-interpolation-filters':'sRGB'})
  const texture=__svg('feImage',{result:'normal',preserveAspectRatio:'none',x:0,y:0,width:'100%',height:'100%'})
  const distortion=__svg('feDisplacementMap',{in:'SourceGraphic',in2:'normal',xChannelSelector:'R',yChannelSelector:'G'})
  filter.append(texture,distortion);defs.append(filter);document.body.append(defs)
  el._optics={texture,distortion}
  el.style.setProperty('--lens','url("#'+id+'")')
 }
 el._optics.distortion.setAttribute('scale',rim*1.65)
 el._optics.texture.setAttribute('href',map.toDataURL())
}
function __glass(material){
 const el=__stack.at(-1)
 if(!el)throw Error('Open a TOHI DESIGN container first')
 el.classList.add('td-glass','td-glass-'+material)
 if(typeof ResizeObserver!=='undefined'){
  __lensObserver??=new ResizeObserver(entries=>entries.forEach(e=>__fitLens(e.target)))
  __lensObserver.observe(el)
 }
 el.onpointermove=e=>{
  const r=el.getBoundingClientRect()
  el.style.setProperty('--gx',(e.clientX-r.left)+'px')
  el.style.setProperty('--gy',(e.clientY-r.top)+'px')
 }
 el.onpointerleave=()=>{el.style.removeProperty('--gx');el.style.removeProperty('--gy')}
}
function __glassChoice(label,symbol,selected,handler){
 const row=__stack.at(-1)
 if(!row?.classList.contains('td-glass'))throw Error('Open a glass bar first')
 if(!row.querySelector(':scope > .td-lens')){
  const pill=__element('span','td-lens')
  pill.setAttribute('aria-hidden','true')
  row.setAttribute('role','group')
 }
 const icons={
  sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0Z',
  moon:'M21 14A9.5 9.5 0 1 1 10 3a8 8 0 0 0 11 11ZM18 2v5m-2.5-2.5h5',
  dawn:'M2 17h20M6 21h12M6 17a6 6 0 1 1 12 0M12 8V2m-3 3 3-3 3 3M3 10l1 1m17-1-1 1',
  dusk:'M2 17h20M6 21h12M6 17a6 6 0 1 1 12 0M12 2v6m-3-3 3 3 3-3M3 10l1 1m17-1-1 1',
  layers:'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  home:'M3 10l9-8 9 8v10h-6v-6H9v6H3Z',
  star:'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z'
 }
 const button=__element('button','td-choice',label)
 if(Object.hasOwn(icons,symbol)){
  const icon=__svg('svg',{viewBox:'0 0 24 24','aria-hidden':'true',fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round'})
  icon.append(__svg('path',{d:icons[symbol]}));button.prepend(icon)
 }
 button.type='button'
 const select=()=>{
  for(const child of row.querySelectorAll(':scope > .td-choice'))child.setAttribute('aria-pressed',String(child===button))
  __fitLens(row)
 }
 if(selected)queueMicrotask(select)
 else button.setAttribute('aria-pressed','false')
 button.onclick=()=>{select();__vmRef.runFiber(handler,[]).catch(__fail)}
}
function __stage(id,theme,help){
 const w=__vmRef.physics.get(id)
 const canvas=__element('canvas','td-arena')
 canvas.width=Math.round(1440);canvas.height=Math.max(1,Math.min(1600,Math.round(canvas.width*w.height/w.width)))
 canvas.setAttribute('aria-label',String(help))
 const g=canvas.getContext('2d'),W=canvas.width,H=canvas.height,k=W/w.width
 const backdrop=document.createElement('canvas');backdrop.width=W;backdrop.height=H
 const bg=backdrop.getContext('2d'),warm=theme==='sunset'
 const grad=bg.createLinearGradient(0,0,W,H)
 ;(warm?['#230d29','#621d4e','#ff754a']:['#050920','#13134b','#134678']).forEach((color,i)=>grad.addColorStop(i/2,color))
 bg.fillStyle=grad;bg.fillRect(0,0,W,H)
 function glow(ctx,x,y,r,c){
  const l=ctx.createRadialGradient(x,y,0,x,y,r)
  l.addColorStop(0,c);l.addColorStop(1,c.slice(0,7)+'00')
  ctx.fillStyle=l;ctx.fillRect(x-r,y-r,2*r,2*r)
 }
 glow(bg,W*.23,H*.72,W*.47,warm?'#ff974caa':'#8644ffa0')
 glow(bg,W*.76,H*.64,W*.31,warm?'#ff5c9577':'#00d6d999')
 for(let i=0;i<45;i++){
  bg.strokeStyle='rgba(220,232,255,'+(.03+.12*i/45)+')'
  bg.beginPath()
  bg.moveTo(-5,H*(.56+i*.009))
  bg.bezierCurveTo(W*.34,H*(.89+i*.008),W*.6,H*(.12+i*.021),W+4,H*(.52+i*.006))
  bg.stroke()
 }
 for(let i=0;i<220;i++){
  const x=(i*397.13)%W,y=(i*i*12.7)%H
  bg.fillStyle=i%6?'#ffffff45':'#ffffff99';bg.fillRect(x,y,i%6?1.2:2.5,i%6?1.2:2.5)
 }
 const position=e=>{
  const box=canvas.getBoundingClientRect()
  return {x:(e.clientX-box.left)*w.width/box.width,y:(e.clientY-box.top)*w.height/box.height}
 }
 canvas.onpointerdown=e=>{
  const pos=position(e)
  let best,dist=Infinity
  for(const p of w.bodies)if(p.im){
   const d=Math.hypot(p.x-pos.x,p.y-pos.y)
   if(d<dist){dist=d;best=p}
  }
  if(best&&dist<Math.max(best.r*2,w.width*.06)){
   canvas.setPointerCapture(e.pointerId)
   w.drag={body:best,...pos,pointer:e.pointerId}
  }
 }
 canvas.onpointermove=e=>{if(w.drag?.pointer===e.pointerId)Object.assign(w.drag,position(e))}
 canvas.onpointercancel=canvas.onlostpointercapture=canvas.onpointerup=e=>{if(w.drag?.pointer===e.pointerId)w.drag=null}
 const colors=warm?['#ffb143','#fb4876','#ae85ff','#ffd4a0','#72ffde']:['#75e7ff','#ac8aff','#ff71ad','#ffbc62','#4ef6c1']
 const trails=new Map()
 function draw(){
  g.drawImage(backdrop,0,0)
  g.save();g.scale(k,H/w.height)
  g.lineWidth=1.7/k;g.strokeStyle='#e7edff97'
  for(const {p,q} of w.links){
   g.beginPath();g.moveTo(p.x,p.y);g.lineTo(q.x,q.y);g.stroke()
  }
  w.bodies.forEach((p,i)=>{
   const {x,y,r}=p,c=colors[i%colors.length]
   if(!p.im){g.fillStyle='white';g.beginPath();g.arc(x,y,r,0,7);g.fill();return}
   let trail=trails.get(p)
   if(!trail){trail=[];trails.set(p,trail)}
   if(!__reduce.matches&&trail.at(-1)?.t!==w.time)trail.push({x,y,t:w.time})
   if(trail.length>36)trail.shift()
   if(!__reduce.matches){
    g.strokeStyle=c+'55';g.lineWidth=3/k;g.beginPath()
    for(const pt of trail)g.lineTo(pt.x,pt.y)
    g.stroke()
   }
   glow(g,x,y,r*2.8,c+'66')
   const fill=g.createRadialGradient(x-.32*r,y-.42*r,r*.04,x,y,r)
   ;['#ffffff',c,'#352257',c].forEach((color,j)=>fill.addColorStop([0,.42,.92,1][j],color))
   g.fillStyle=fill;g.beginPath();g.arc(x,y,r,0,7);g.fill()
   g.lineWidth=1/k;g.strokeStyle='#ffffff96';g.stroke()
  })
  g.restore()
 }
 __scenes.set(w,draw);draw()
}
const __natives = {
  __GLASS_STYLE:css=>{
    let style=document.getElementById('td-glass-styles')
    if(!style){style=document.createElement('style');style.id='td-glass-styles';document.head.append(style)}
    style.textContent=css
  },
  __GLASS:__glass,
  __GLASS_CHOICE:__glassChoice,
  __WALLPAPER:()=>{
   if(!__canvasEl)throw Error('Create a canvas before calling wallpaper()')
   __canvasEl.classList.add('td-wallpaper')
   __canvasEl.setAttribute('aria-hidden','true')
  },
  __ARENA:__stage,
  __REDRAW:id=>{const draw=__scenes.get(__vmRef.physics.get(id));if(draw)draw()},

  __ANIMATE:__animate,
  __MOTION_CONTROL:__controlMotion,

  __CHART:(label,values)=>{
    if(!Array.isArray(values)||!values.length||values.length>512||!values.every(Number.isFinite))throw Error('Expected 1–512 numbers')
    const plot=__element('div','td-chart')
    plot.setAttribute('role','img');plot.setAttribute('aria-label',label+': '+values.join(', '))
    const high=Math.max(...values,1),low=Math.min(...values,0)
    for(const value of values){
      const bar=document.createElement('span')
      bar.style.height=(3+97*Math.abs(value)/(high-low))+'%'
      bar.style.bottom=((Math.min(value,0)-low)*97/(high-low))+'%'
      bar.title=String(value)
      plot.append(bar)
    }
  },
  __DEVICE:()=>__capabilities(),
  __ROOT:(title,accent,dir,mode,css)=>{
    __clearUI()
    document.title=String(title)
    document.documentElement.dir=dir==='rtl'?'rtl':'ltr'
    document.documentElement.lang=dir==='rtl'?'ar':'en'
    if(!__renderedStyle){__renderedStyle=document.createElement('style');document.head.append(__renderedStyle)}
    __renderedStyle.textContent=String(css)
    document.body.className='td '+(mode==='auto'?(__capabilities().dark?'dark':'light'):mode==='dark'?'dark':'light')
    document.body.style.setProperty('--accent',CSS.supports('color',String(accent))?accent:'#7556de')
    __stack=[__element('main','td-main')]
  },
  __OPEN:(kind)=>{__stack.push(__element('div','td-'+kind))},
  __CLOSE:()=>{if(__stack.length<=1)throw Error('No open panel');__stack.pop()},
  __TDTEXT:(kind,text)=>{__element(kind==='title'?'h1':kind==='heading'?'h2':'p','td-'+kind,text)},
  __ACTION:(label,fn)=>__control('button',label,false,fn),
  __SWITCH:(label,state,fn)=>__control('switch',label,state,fn),
  __RANGE:(label,value,fn)=>{
    const wrap=__element('label','td-range',label)
    const out=document.createElement('output'),bar=document.createElement('input')
    bar.type='range';bar.min=0;bar.max=100;bar.value=value
    bar.setAttribute('aria-label',String(label))
    const sync=()=>{out.value=bar.value+'%';bar.style.setProperty('--fill',out.value)}
    bar.oninput=sync;sync()
    bar.onchange=()=>__vmRef.runFiber(fn,[Number(bar.value)]).catch(__fail)
    wrap.append(out,bar)
  },
  __METER:(label,n)=>{
    const bar=__element('progress','td-meter')
    bar.setAttribute('aria-label',String(label));bar.max=100;bar.value=n
  },
  __FIELD:(label,initial,fn)=>{
    const wrap=__element('label','td-field',label),input=document.createElement('input')
    input.type='text';input.value=initial;wrap.append(input)
    input.onchange=()=>__vmRef.runFiber(fn,[input.value]).catch(__fail)
  },
  __DECORATE:(rules)=>{
    const el=__stack.at(-1)?.lastElementChild
    if(el)el.style.cssText=String(rules)
  },

  __IMAGE:(src,x,y,w,h,...clip)=>{
    const img=__images.get(src)
    if(!img)throw Error('Missing embedded image')
    const g=__ctx()
    if(clip.length)g.drawImage(img,...clip,x,y,w,h)
    else g.drawImage(img,x,y,w??img.naturalWidth,h??img.naturalHeight)
  },
  __AUDIO:src=>{
    if(typeof src!=='string'||!['wav','mpeg','ogg'].some(type=>src.startsWith('data:audio/'+type+';base64,')))throw Error('Expected embedded audio')
    if(__voices.size>=12)return
    const a=new Audio(src)
    __voices.add(a)
    a.onended=a.onerror=()=>__voices.delete(a)
    a.play().catch(()=>{__voices.delete(a);__send('Tap the canvas to allow audio','d')})
  },
  HELD: k => __held.has(k),
  HIT: (a,b) => {
    if(a&&a.position&&window.THREE) return new THREE.Box3().setFromObject(a).intersectsBox(new THREE.Box3().setFromObject(b));
    return Math.hypot(a.x-b.x,a.y-b.y)<(a.r||12)+(b.r||12);
  },
  __CANVAS:__size,__FULL:()=>__size(Math.max(1,innerWidth-32),Math.max(1,innerHeight-32)),
  __INK:(fill,stroke=fill,w=2)=>{const g=__ctx();Object.assign(__ink,{fill,stroke,weight:w});g.fillStyle=fill;g.strokeStyle=stroke;g.lineWidth=w},
  __GLOW:(c,z=16)=>{const g=__ctx();g.shadowColor=c||'transparent';g.shadowBlur=c?z*g.canvas.width/__w:0},
  __BOX:(x,y,w,h,c)=>{const g=__ctx();g.fillStyle=c??__ink.fill;g.fillRect(x,y,w,h)},
  __CIRCLE:(x,y,r,c)=>{const g=__ctx();g.fillStyle=c??__ink.fill;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()},
  __LINE:(x,y,u,v,c,w)=>{const g=__ctx();g.strokeStyle=c??__ink.stroke;g.lineWidth=w??__ink.weight;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()},
  __TEXT:(t,x,y,c='#fff',z=18)=>{const g=__ctx();g.fillStyle=c;g.font=__ink.bold+' '+z+'px '+__ink.font;g.fillText(String(t),x,y)},
  __FONT:(face,weight=400,align='left',dir='inherit')=>{const g=__ctx();__ink.font=face;__ink.bold=weight;g.textAlign=align;g.direction=dir},
  __WIPE:()=>__screen(),__BACKGROUND:__screen,
  __SMOKE:(a=.25)=>__screen('rgba(11,12,10,'+a+')'),
  LINEAR:(x,y,u,v,...cs)=>__gradient(__ctx().createLinearGradient(x,y,u,v),cs),
  RADIAL:(x,y,r,...cs)=>__gradient(__ctx().createRadialGradient(x,y,0,x,y,r),cs),
  __PUSH_STYLE:()=>{__ctx().save();__states.push({...__ink})},
  __POP_STYLE:()=>{if(!__states.length)throw Error('استخدم PUSH STYLE قبل POP STYLE');__ctx().restore();__ink=__states.pop()},
  __TRANSLATE:(x,y)=>__ctx().translate(x,y),__ROTATE:a=>__ctx().rotate(a),
  __SCALE:(x,y=x)=>__ctx().scale(x,y),__OPACITY:a=>__ctx().globalAlpha=Math.max(0,Math.min(1,a)),
  __BLEND:m=>__ctx().globalCompositeOperation=m,
  __DASH:(...ds)=>__ctx().setLineDash(ds),
  __ELLIPSE:(x,y,a,b,c,t=0,w)=>{const p=new Path2D();p.ellipse(x,y,a,b,t,0,Math.PI*2);__paint(p,c,w)},
  __ARC:(x,y,r,a,b,c,w=2)=>{const p=new Path2D();p.arc(x,y,r,a,b);__paint(p,c,w)},
  __CURVE:(x,y,a,b,d,e,u,v,c,w=2)=>{const p=new Path2D();p.moveTo(x,y);p.bezierCurveTo(a,b,d,e,u,v);__paint(p,c,w)},
  __PATH:(str,c,w)=>{if(!__paths.has(str)){if(__paths.size>=256)__paths.delete(__paths.keys().next().value);__paths.set(str,new Path2D(str))}__paint(__paths.get(str),c,w)},
  __CLIP_PATH:str=>__ctx().clip(new Path2D(str)),
  __POLYGON:(x,y,r,n,c,a=0,w,inner=r)=>{n=Math.floor(n);if(!(n>=3&&n<=4096))throw Error('عدد الأضلاع من 3 إلى 4096');const p=new Path2D();for(let i=0;i<2*n;i+=inner===r?2:1){const t=a+i*Math.PI/n,z=i%2?inner:r;p.lineTo(x+z*Math.cos(t),y+z*Math.sin(t))}p.closePath();__paint(p,c,w)},
  __STAR:(x,y,r,inner,n,c,a=-Math.PI/2,w)=>__natives.__POLYGON(x,y,r,n,c,a,w,inner),
  __SEED:n=>{__seed=n>>>0},
  RANDOM:(a=0,b=1)=>a+(b-a)*(__seed===null?Math.random():(__seed=(Math.imul(1664525,__seed)+1013904223)>>>0)/4294967296),
  __ARMY: n => Array.from({length:n},(_,i)=>__dot(null,i)),
  __DOT: c => __dot(c||'#f38ba8'),
  __CHARGE: a => [].concat(a).forEach(b=>{const w=__w,h=__h;b.x+=b.vx*__dt*60;b.y+=b.vy*__dt*60;if(b.x<b.r||b.x>w-b.r)b.vx=Math.abs(b.vx)*(b.x<b.r?1:-1);if(b.y<b.r||b.y>h-b.r)b.vy=Math.abs(b.vy)*(b.y<b.r?1:-1)}),
  __PARADE: a => {const g=__ctx();[].concat(a).forEach(b=>{g.fillStyle=b.c;g.beginPath();g.arc(b.x,b.y,b.r,0,Math.PI*2);g.fill()})},
  __OBEY: (o,s) => {const p=o.position,dx=(__held.has('ArrowRight')?1:0)-(__held.has('ArrowLeft')?1:0),dy=(__held.has('ArrowDown')?1:0)-(__held.has('ArrowUp')?1:0),v=(s||(p?6:300))*__dt;if(p){p.x+=dx*v;p.z+=dy*v}else{const g=__ctx().canvas;o.x=Math.max(0,Math.min(__w,o.x+dx*v));o.y=Math.max(0,Math.min(__h,o.y+dy*v))}},
  __HUNT: (a,b,s) => {const p=a.position||a,q=b.position||b,k=a.position?'z':'y',dx=q.x-p.x,dy=q[k]-p[k],d=Math.hypot(dx,dy),v=Math.min(d,(s||(a.position?2:90))*__dt);if(d){p.x+=dx/d*v;p[k]+=dy/d*v}},
  __YEET: o => {const g=__ctx().canvas;if(o.position){o.position.x=-8+Math.random()*16;o.position.z=-8+Math.random()*16}else{o.x=20+Math.random()*(__w-40);o.y=20+Math.random()*(__h-40)}},
  __KABOOM: o => {if(!o.position){for(let i=0;i<36;i++)__fx.push({x:o.x,y:o.y,vx:-5+Math.random()*10,vy:-5+Math.random()*10,life:36,c:'hsl('+(Math.random()*60)+',85%,62%)'});return}},
  __PANIC: () => document.body.animate([0,-10,10,-6,6,0].map(x=>({transform:'translateX('+x+'px)'})),280),
  __DANCE: o => {const go=()=>{if(o.rotation)o.rotation.y+=.04;requestAnimationFrame(go)};go()},
  __BRAG: t => {let d=document.getElementById('hud');if(!d){d=__make('div','');d.id='hud';d.style.cssText='position:fixed;top:10px;right:14px;font:700 18px sans-serif;background:rgba(0,0,0,.55);padding:4px 12px;border-radius:99px'}d.textContent=t},
  __OVER: m => {__cease();__make('h2',String(m)).style.color='#f38ba8';__send(String(m),'s')},
  __SPRITE: (x=100,y=100,w=28,h=28,c='#c3e59a') => ({x,y,vx:0,vy:0,w,h,r:Math.max(w,h)/2,c,hp:100,alive:true,angle:0}),
  __GRAVITY: (o,g=0.45) => { if(o) o.vy=(o.vy||0)+g; },
  __MOVE_OBJ: o => { if(!o)return; o.x+=(o.vx||0)*__dt*60; o.y+=(o.vy||0)*__dt*60; },
  __BOUNCE: o => {
    if(!o) return;
    const g=__ctx().canvas, w=o.w||o.r*2||16, h=o.h||o.r*2||16;
    if(o.x<0){o.x=0;o.vx=Math.abs(o.vx||0)*.9}
    if(o.x+w>__w){o.x=__w-w;o.vx=-Math.abs(o.vx||0)*.9}
    if(o.y<0){o.y=0;o.vy=Math.abs(o.vy||0)*.9}
    if(o.y+h>__h){o.y=__h-h;o.vy=-Math.abs(o.vy||0)*.82}
  },
  __CAMERA: (x=0,y=0,zoom=1) => { const g=__ctx(); __base();g.scale(zoom,zoom);g.translate(-x,-y); },
  __RESET_CAM: () => { const g=__ctx(); __base(); },
  __RBOX: (x,y,w,h,rad=12,c) => {
    const g=__ctx(); g.fillStyle=c??__ink.fill; g.beginPath();
    if(g.roundRect) g.roundRect(x,y,w,h,rad); else g.rect(x,y,w,h);
    g.fill();
  },
  __RING: (x,y,r,w=3,c) => {
    const g=__ctx(); g.strokeStyle=c??__ink.stroke; g.lineWidth=w; g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.stroke();
  },
  __PARTICLES: (x,y,count=24,c='#f9e2af') => {
    for(let i=0;i<count;i++){
      const ang=Math.random()*Math.PI*2, spd=1.5+Math.random()*5.5;
      __fx.push({x,y,vx:Math.cos(ang)*spd,vy:Math.sin(ang)*spd,life:25+Math.floor(Math.random()*25),c});
    }
  },
  TWEEN: (...args) => __natives.__TWEEN(...args),
  __TWEEN: (obj,prop,target,dur=0.5,ease='EASE') => {
    if(!obj) return;
    const from=Number(obj[prop])||0, start=performance.now(), ms=Math.max(16,dur*1000);
    const fn=t=>{
      if(ease==='LINEAR') return t;
      if(ease==='BOUNCE'){const n=7.5625,d=2.75;if(t<1/d)return n*t*t;if(t<2/d)return n*(t-=1.5/d)*t+.75;if(t<2.5/d)return n*(t-=2.25/d)*t+.9375;return n*(t-=2.625/d)*t+.984375}
      if(ease==='ELASTIC') return t===0||t===1?t:Math.pow(2,-10*t)*Math.sin((t*10-.75)*(2*Math.PI/3))+1;
      return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
    };
    const step=()=>{
      const p=Math.min(1,(performance.now()-start)/ms);
      obj[prop]=from+(target-from)*fn(p);
      if(p<1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },
  __SOUND: kind => {
    try{
      __au=__au||new AudioContext();
      const t=__au.currentTime, o=__au.createOscillator(), g=__au.createGain();
      o.connect(g); g.connect(__au.destination);
      const k=String(kind).toLowerCase();
      if(k==='coin'){o.type='sine';o.frequency.setValueAtTime(660,t);o.frequency.exponentialRampToValueAtTime(1320,t+.08);g.gain.setValueAtTime(.09,t);g.gain.exponentialRampToValueAtTime(.001,t+.16);o.start(t);o.stop(t+.16)}
      else if(k==='laser'){o.type='sawtooth';o.frequency.setValueAtTime(880,t);o.frequency.exponentialRampToValueAtTime(180,t+.12);g.gain.setValueAtTime(.06,t);g.gain.exponentialRampToValueAtTime(.001,t+.13);o.start(t);o.stop(t+.13)}
      else if(k==='jump'){o.type='triangle';o.frequency.setValueAtTime(220,t);o.frequency.exponentialRampToValueAtTime(620,t+.14);g.gain.setValueAtTime(.09,t);g.gain.exponentialRampToValueAtTime(.001,t+.15);o.start(t);o.stop(t+.15)}
      else if(k==='boom'){o.type='square';o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(35,t+.25);g.gain.setValueAtTime(.11,t);g.gain.exponentialRampToValueAtTime(.001,t+.26);o.start(t);o.stop(t+.26)}
      else if(k==='win'){o.type='sine';o.frequency.setValueAtTime(523,t);o.frequency.setValueAtTime(659,t+.08);o.frequency.setValueAtTime(784,t+.16);g.gain.setValueAtTime(.09,t);g.gain.exponentialRampToValueAtTime(.001,t+.32);o.start(t);o.stop(t+.32)}
      else{o.type='sine';o.frequency.setValueAtTime(520,t);g.gain.setValueAtTime(.06,t);g.gain.exponentialRampToValueAtTime(.001,t+.05);o.start(t);o.stop(t+.05)}
    }catch(e){}
  },
  __CARD: (title,body) => {
    const d=document.createElement('div');
    d.style.cssText='background:#151713;border-radius:18px;padding:14px 16px;margin:8px 0';
    const h=document.createElement('div'); h.textContent=String(title); h.style.cssText='font-weight:700;font-size:15px;color:#c3e59a;margin-bottom:4px';
    const p=document.createElement('div'); p.textContent=String(body); p.style.cssText='color:#b8bdb0;font-size:14px';
    d.append(h,p); document.body.append(d); return d;
  },
  __BADGE: (txt,c='#c3e59a') => {
    const b=document.createElement('span'); b.textContent=String(txt);
    b.style.cssText='display:inline-block;padding:4px 12px;border-radius:99px;font-size:12px;font-weight:700;margin:4px;background:'+c+';color:#111';
    document.body.append(b); return b;
  },
  __PROGRESS: (val,max=100) => {
    const pct=Math.max(0,Math.min(100,(Number(val)/Math.max(1,Number(max)))*100));
    const w=document.createElement('div'); w.style.cssText='height:10px;border-radius:99px;background:#23261f;overflow:hidden;margin:8px 0';
    const f=document.createElement('div'); f.style.cssText='height:100%;border-radius:99px;background:#c3e59a;transition:width .2s;width:'+pct+'%';
    w.append(f); document.body.append(w); return w;
  },
  __INPUT: (name,ph='') => {
    const i=document.createElement('input'); i.placeholder=String(ph);
    i.style.cssText='display:block;width:100%;box-sizing:border-box;background:#1c1e19;color:#e8eae2;border-radius:99px;padding:10px 16px;margin:6px 0;font-weight:400';
    __vmRef.globals[name]='';
    i.oninput=()=>{__vmRef.globals[name]=i.value};
    document.body.append(i); return i;
  },
  __SLIDER: (name,min=0,max=100,val=50) => {
    const i=document.createElement('input'); i.type='range'; i.min=min; i.max=max; i.value=val;
    i.style.cssText='display:block;width:100%;margin:8px 0;accent-color:#c3e59a';
    __vmRef.globals[name]=Number(val);
    i.oninput=()=>{__vmRef.globals[name]=Number(i.value)};
    document.body.append(i); return i;
  },
  __TOGGLE: (name,label,val=false) => {
    const w=document.createElement('label'); w.style.cssText='display:flex;align-items:center;gap:8px;margin:6px 0;cursor:pointer;font-size:14px';
    const c=document.createElement('input'); c.type='checkbox'; c.checked=!!val; c.style.cssText='width:18px;height:18px;accent-color:#c3e59a';
    __vmRef.globals[name]=!!val;
    c.onchange=()=>{__vmRef.globals[name]=c.checked};
    const t=document.createElement('span'); t.textContent=String(label);
    w.append(c,t); document.body.append(w); return w;
  },
  __ROW: (...items) => {
    const r=document.createElement('div'); r.style.cssText='display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:6px 0';
    items.forEach(it=>{const s=document.createElement('span');s.textContent=String(it);s.style.cssText='background:#1c1e19;padding:6px 12px;border-radius:12px;font-size:13px';r.append(s)});
    document.body.append(r); return r;
  },
  __CLEAR_UI: () => __clearUI(),
  __DEL_SAVE: k => { delete __DB[k]; try{localStorage.removeItem('tohi_app_'+k)}catch(e){} },
  __CEASE: () => __cease(),
  __BEEP: (f,d=.1) => {try{__au=__au||new AudioContext();const o=__au.createOscillator(),g=__au.createGain();g.gain.value=.07;o.frequency.value=f;o.connect(g);g.connect(__au.destination);o.start();o.stop(__au.currentTime+d)}catch(e){}},
  __MAKE: (tag,txt) => __make(tag,String(txt)),
  __BUTTON: (txt,fn) => {const b=__make('button',String(txt));b.onclick=()=>__vmRef.runFiber(fn,[]).catch(__fail);return b},
  __PAINT: (kind,val) => {document.body.style[kind==='TEXT'?'color':'background']=String(val)},
  __STYLE: (sel,css) => {const s=document.createElement('style');s.textContent=sel+'{'+css+'}';document.head.append(s)},
  __SAVE: (k,v) => {__DB[k]=v;try{localStorage.setItem('tohi_app_'+k,JSON.stringify(v))}catch(e){}parent.postMessage({save:[String(k),v]},'*')},
  __LOAD: (k,d) => Object.hasOwn(__DB,k)?__DB[k]:d,
  __SIGNAL: (n,d) => (__signals[n]||[]).forEach(f=>f(d)),
  __STAGE3D: async () => {
    if(!__threeLoaded){
      await new Promise((ok,no)=>{const e=document.createElement('script');e.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';e.onload=ok;e.onerror=()=>no('تعذّر تحميل Three.js');document.head.append(e)});
      __threeLoaded=true;
    }
    const w=Math.min(innerWidth-32,900),h=Math.round(w*.62);
    const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(60,w/h,.1,1000),renderer=new THREE.WebGLRenderer({antialias:true});
    renderer.setSize(w,h);renderer.shadowMap.enabled=true;document.body.append(renderer.domElement);
    camera.position.set(0,5,10);camera.lookAt(0,0,0);
    const sun=new THREE.DirectionalLight(0xffffff,.9);sun.position.set(5,10,6);sun.castShadow=true;
    scene.add(sun,new THREE.AmbientLight(0xffffff,.45));
    __world={scene,camera,renderer,sun};
    const go=()=>{renderer.render(scene,camera);requestAnimationFrame(go)};go();
  },
  __SPAWN3D: (type,color='#88cc66',x=0,y=0,z=0) => {
    if(!__world) throw 'اكتب STAGE 3D قبل SPAWN';
    const G={box:()=>new THREE.BoxGeometry(1,1,1),ball:()=>new THREE.SphereGeometry(.6,32,16),floor:()=>new THREE.BoxGeometry(20,.2,20),cylinder:()=>new THREE.CylinderGeometry(.5,.5,1,32),cone:()=>new THREE.ConeGeometry(.6,1.2,32),torus:()=>new THREE.TorusGeometry(.7,.25,16,48)};
    const m=new THREE.Mesh((G[type]||G.box)(),new THREE.MeshStandardMaterial({color}));
    m.position.set(x,y,z);m.castShadow=type!=='floor';m.receiveShadow=true;__world.scene.add(m);return m;
  },
  __EVENT: (fnClosure, arg, kind) => {
    const fn=fnClosure;
    if(kind==='frame'){
      const h={live:true,raf:0};__timers.add(h);
      let prev=performance.now();const tick=async()=>{
        if(!h.live) return;
        const now=performance.now();__dt=Math.min(.1,(now-prev)/1000);prev=now;
        try{
          await __vmRef.runFiber(fn,[]);
          if(__fx.length){const g=__ctx();for(let i=__fx.length;i--;){const p=__fx[i];p.x+=p.vx;p.y+=p.vy;g.fillStyle=p.c;g.fillRect(p.x,p.y,4,4);if(--p.life<0){__fx[i]=__fx[__fx.length-1];__fx.pop()}}}
        }catch(e){h.live=false;__fail(e);return}
        h.raf=requestAnimationFrame(tick);
      };
      h.raf=requestAnimationFrame(tick);
    } else if(kind==='every'){
      const ms=Math.max(16,Number(arg)*1000||100);
      const h={live:true,id:0};__timers.add(h);
      const go=async()=>{if(!h.live)return;try{await __vmRef.runFiber(fn,[])}catch(e){h.live=false;__fail(e);return}if(h.live)h.id=setTimeout(go,ms)};
      h.id=setTimeout(go,ms);
    } else if(kind==='fiber'){
      __vmRef.runFiber(fn,[]).catch(__fail);
    } else if(kind==='key'){
      addEventListener('keydown',e=>{if(e.key===arg){e.preventDefault();__vmRef.runFiber(fn,[]).catch(__fail)}});
    } else if(kind==='tap'){
      const c=__ctx().canvas;
      c.addEventListener('pointerdown',e=>{const r=c.getBoundingClientRect();__vmRef.runFiber(fn,[Math.round((e.clientX-r.left)*__w/(r.width||1)),Math.round((e.clientY-r.top)*__h/(r.height||1))]).catch(__fail)});
    } else if(kind==='signal'){
      (__signals[arg]=__signals[arg]||[]).push(d=>__vmRef.runFiber(fn,[d]).catch(__fail));
    }
  }
};

const __props = {
  PEN: () => __ctx(),
  TIME: () => (performance.now()-__t0)/1000,
  DT: () => __dt,
  WIDTH: () => (__ctx(),__w),
  HEIGHT: () => (__ctx(),__h),
  MOUSE: () => __mouse,
  WORLD: () => __world,
};

const __start = performance.now();
__vmRef = createTohiVM(__BYTECODE, {
  natives: __natives,
  props: __props,
  print: (v, scream) => {
    const s = typeof v==='object'&&v!==null?JSON.stringify(v):String(v);
    __make(scream?'h2':'div', s).className='l';
    __send(s, scream?'s':'');
  },
  clear: __clearUI,
  ask: q => new Promise(res=>{
    __make('p',q);
    const i=__make('input','');
    i.onkeydown=e=>{if(e.key==='Enter'){i.disabled=true;res(i.value)}};
    __send('المحرك بانتظار إجابتك — اكتب بالنتيجة واضغط Enter','d');
  })
});
__preload().then(()=>__vmRef.run()).then(()=>{
  const ms=(performance.now()-__start).toFixed(2);
  parent.postMessage({stats:{ms, ops:__vmRef.getOps()}},'*');
}).catch(__fail);
`;

  return `<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
body{background:#0b0c0a;color:#e8eae2;font-family:"IBM Plex Sans Arabic",sans-serif;padding:16px;margin:0}
button,input{font:inherit;padding:9px 18px;margin:6px 0;border:0;border-radius:99px;background:#c3e59a;color:#141a0b;font-weight:700}
canvas{display:block;max-width:100%;height:auto;margin:auto;border-radius:8px;background:#131411}
body:has(>canvas:only-of-type){background:#0e1118}
body:has(>canvas):not(:has(>div,>button,>input,>p,>h1,>h2)){
  ${preview?'background:transparent;':''}display:grid;min-height:calc(100vh - 32px);place-items:center}
body:not(:has(>div,>button,>input,>p,>h1,>h2)) canvas:only-of-type{border-radius:16px;width:min(100%,calc((100vh - 32px)*var(--aspect)) )!important}
div,p,h1,h2{unicode-bidi:plaintext}
.l{font:14px/1.6 "JetBrains Mono",monospace}
</style>
<body>
<script>
${TOHI_ENGINE_SOURCE}
${hostRuntime}
${END}
</body>`;
}

module.exports = { makeWebPage }
