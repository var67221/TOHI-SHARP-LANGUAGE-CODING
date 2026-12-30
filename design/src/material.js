import {Hct,TonalPalette,hexFromArgb,argbFromHex} from '@material/material-color-utilities'
const root=document.documentElement
const system=matchMedia('(prefers-color-scheme: dark)')
const key='tohi.appearance.v15'
const defaults={seed:'#006c57',mode:'system',contrast:false}
const presets=[['#006c57','Tigris','دجلة'],['#3559c7','Lapis','لازورد'],['#784bb6','Iris','سوسن'],
 ['#b44767','Rose','ورد'],['#b25427','Copper','نحاس'],['#786100','Amber','كهرمان']]
function read(){
  try{
    const existing=JSON.parse(localStorage.getItem(key))
    if(existing)return existing
    const legacy=JSON.parse(localStorage.getItem('tohi9_theme'))
    const hue=JSON.parse(localStorage.getItem('tohi9_hue'))
    if(legacy||typeof hue==='number')return {mode:legacy==='paper'?'light':'dark',
      seed:typeof hue==='number'?fromHue(hue):legacy==='plum'?'#784bb6':defaults.seed}
  }catch{}
  return defaults
}
function fromHue(h){return hexFromArgb(Hct.from(Number(h)%360,50,45).toInt())}
let state={...defaults}
function apply(next,save=false){
  const input={...state,...next}
  state={seed:/^#[a-f0-9]{6}$/i.test(input.seed)?input.seed.toLowerCase():defaults.seed,
    mode:['system','light','dark'].includes(input.mode)?input.mode:'system',contrast:input.contrast===true}
  const dark=state.mode==='system'?system.matches:state.mode==='dark'
  const h=Hct.fromInt(argbFromHex(state.seed)),strong=state.contrast
  const palette=(shift,chroma)=>{
    const p=TonalPalette.fromHueAndChroma(h.hue+shift,chroma)
    return (light,night)=>hexFromArgb(p.tone(dark?night:light))
  }
  const p=palette(0,Math.max(h.chroma,44)),s=palette(-17,27),t=palette(83,33),n=palette(0,7)
  const roles={
    primary:p(strong?22:32,strong?93:80),onPrimary:p(100,14),
    primaryContainer:p(89,26),onPrimaryContainer:p(11,96),primaryFixed:p(82,82),
    secondary:s(strong?21:33,strong?93:83),secondaryContainer:s(91,23),onSecondaryContainer:s(13,93),
    tertiary:t(strong?21:34,strong?93:83),tertiaryContainer:t(90,26),onTertiaryContainer:t(12,96),
    surface:n(98,6),surfaceLowest:n(100,4),surfaceLow:n(96,10),surfaceContainer:n(94,13),
    surfaceHigh:n(91,17),surfaceHighest:n(88,21),onSurface:n(strong?1:10,strong?100:93),
    onVariant:n(strong?15:31,strong?95:78),outline:n(strong?32:49,strong?86:62),
    outlineVariant:n(strong?45:83,strong?74:30),inverse:n(17,93),onInverse:n(96,17),
    error:dark?'#ffb4ab':'#a62c24'
  }
  for(const [k,v] of Object.entries(roles))root.style.setProperty('--md-'+k,v)
  root.dataset.mode=dark?'dark':'light'
  root.dataset.contrast=strong?'high':'normal'
  root.style.colorScheme=dark?'dark':'light'
  document.querySelector('meta[name=theme-color]')?.setAttribute('content',roles.surface)
  if(save)try{localStorage.setItem(key,JSON.stringify(state))}catch{}
  sync()
  document.dispatchEvent(new CustomEvent('tohi-appearance',{detail:{...state,dark,hue:h.hue}}))
}
let dialog
function sync(){
  if(!dialog)return
  for(const el of dialog.querySelectorAll('[data-mode]'))el.setAttribute('aria-pressed',el.dataset.mode===state.mode)
  for(const el of dialog.querySelectorAll('[data-seed]'))el.setAttribute('aria-pressed',el.dataset.seed===state.seed)
  dialog.querySelector('[type=color]').value=state.seed
  dialog.querySelector('[type=checkbox]').checked=state.contrast
  dialog.querySelector('output').textContent=state.seed.toUpperCase()
}
function open(){
  if(!dialog){
    const ar=root.lang==='ar',t=(en,arabic)=>ar?arabic:en
    const icon=k=>'<svg viewBox="0 0 960 960" class="mi" aria-hidden="true"><use href="'+(document.getElementById('i-close')?'':'/symbols.svg')+'#i-'+k+'"></use></svg>'
    dialog=document.createElement('dialog')
    dialog.id='appearance'
    dialog.setAttribute('aria-labelledby','appearanceTitle')
    dialog.innerHTML=`<div class="md-heading"><h2 id="appearanceTitle">${t('Appearance','المظهر')}</h2>
    <button class="md-ib" aria-label="${t('Close','إغلاق')}" data-close>${icon('close')}</button></div>
    <p>${t('Shared by the website, Playground and Studio on this device.','تُطبَّق اختياراتك على الموقع وساحة التجربة والاستوديو على هذا الجهاز.')}</p>
    <div class="md-modes">${[['system','routine','System','النظام'],['light','light_mode','Light','فاتح'],['dark','dark_mode','Dark','داكن']].map(([id,i,a,b])=>'<button data-mode="'+id+'">'+icon(i)+t(a,b)+'</button>').join('')}</div>
    <h3>${t('Color palette','لوحة الألوان')}</h3>
    <div class="md-seeds">${presets.map(([seed,a,b])=>'<button data-seed="'+seed+'" style="--seed:'+seed+'" aria-label="'+t(a,b)+'" title="'+t(a,b)+'">'+icon('check')+'</button>').join('')}</div>
    <label class="md-toggle">${t('Custom color','لون مخصّص')}<output dir="ltr"></output><input type="color" aria-label="${t('Pick a color','اختر لونًا')}"></label>
    <label class="md-toggle">${t('Higher contrast','تباين أعلى')}<input type="checkbox" role="switch"></label>
    <div class="md-bottom"><button data-reset>${t('Reset','إعادة ضبط')}</button><button class="md-done" data-close>${t('Done','تم')}</button></div>`
    document.body.append(dialog)
    dialog.addEventListener('click',e=>{
      const btn=e.target.closest('button')
      if(!btn)return
      if(btn.hasAttribute('data-close'))dialog.close()
      if(btn.hasAttribute('data-reset'))apply(defaults,true)
      if(btn.dataset.mode)apply({mode:btn.dataset.mode},true)
      if(btn.dataset.seed)apply({seed:btn.dataset.seed},true)
    })
    dialog.querySelector('[type=color]').oninput=e=>apply({seed:e.target.value},true)
    dialog.querySelector('[type=checkbox]').onchange=e=>apply({contrast:e.target.checked},true)
  }
  sync()
  dialog.showModal()
}
window.TOHIAppearance={open,get:()=>({...state}),set:next=>apply(next,true),fromHue}
apply(read())
system.addEventListener?.('change',()=>{if(state.mode==='system')apply(state)})
window.addEventListener('storage',e=>{if(e.key===key)apply(read())})
document.addEventListener('click',e=>{if(e.target.closest('[data-appearance]'))open()})
