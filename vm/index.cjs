const {createPhysics} = require('./physics.cjs')
const { OP, OP_NAME, tohiError } = require('../compiler/bytecode.cjs')
/* =====================================================================
   STAGE 5: TOHI VIRTUAL MACHINE (Stack VM + Cooperative Fibers + Memo)
   Executes TOHI Bytecode DIRECTLY — zero eval, zero new Function!
   ===================================================================== */
function createTohiVM(bundle, env={}){
  const fnMap = new Map();
  for(const f of bundle.functions) fnMap.set(f.id, f);
  const globals = Object.create(null);
  const consts = new Set();
  const memoCaches = new WeakMap();
  let opsExecuted = 0;
  const totalLimit = env.maxTotalOps ?? Infinity;
  if(totalLimit!==Infinity&&(!Number.isSafeInteger(totalLimit)||totalLimit<1))throw Error('Invalid instruction limit');

  // Bind standard library & host intrinsics
  const N = (fn) => ({ __tohiNative: true, fn });
  const toArr = x => Array.isArray(x)?x:[x];

  let segmenter;
  function graphemes(value){
    if(!globalThis.Intl?.Segmenter)throw Error('Unicode graphemes require Intl.Segmenter');
    segmenter??=new Intl.Segmenter(undefined,{granularity:'grapheme'});
    return Array.from(segmenter.segment(String(value)),part=>part.segment);
  }
  // Per-VM device scratch space. Never an address in the host process.
  const ram=new Int32Array(1024)
  const validSlot=i=>Number.isInteger(i)&&i>=0&&i<ram.length
  const physics=createPhysics()
  const std = {
    PH_WORLD:N(physics.create),PH_DISC:N(physics.disc),PH_SPRING:N(physics.spring),
    PH_STEP:N(physics.advance),PH_BODY:N(physics.read),PH_IMPULSE:N(physics.impulse),
    PH_GRAVITY:N(physics.gravity),PH_DROP:N(physics.drop),
    ASCII_AT:N((s,i)=>typeof s==='string'&&Number.isInteger(i)&&i>=0&&i<s.length&&s.charCodeAt(i)<128?s.charCodeAt(i):0),
    RAM_READ:N(i=>validSlot(i)?ram[i]:0),
    RAM_WRITE:N((i,v)=>validSlot(i)?(ram[i]=v|0):0),
    BIT_AND:N((x,y)=>x&y),BIT_OR:N((x,y)=>x|y),BIT_XOR:N((x,y)=>x^y),
    SHL:N((x,y)=>x<<y),SHR:N((x,y)=>x>>y),USHR:N((x,y)=>(x>>>y)|0),
    PI: Math.PI, TAU: 2*Math.PI,
    RAD:N(x=>x*Math.PI/180), DEG:N(x=>x*180/Math.PI),
    RGBA:N((r,g,b,a=1)=>'rgba('+[r,g,b,a].join(',')+')'),
    SMOOTH:N((a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)}),
    WRAP:N((x,n)=>((x%n)+n)%n),
    MIX:N((a,b,t)=>{if(![a,b].every(x=>/^#[a-f0-9]{6}$/i.test(x)))throw Error('MIX يحتاج لونين بصيغة #rrggbb');return 'rgb('+[1,3,5].map(i=>{const v=x=>parseInt(x.slice(i,i+2),16);return Math.round(v(a)+(v(b)-v(a))*Math.max(0,Math.min(t,1)))}).join(',')+')'}),
    DT: 1/60,
    WIDTH: 360,
    HEIGHT: 240,
    TIME: 0,
    MOUSE: {x:0,y:0,down:false},
    ABS: N(Math.abs), ROUND: N(Math.round), FLOOR: N(Math.floor), CEIL: N(Math.ceil),
    MIN: N(Math.min), MAX: N(Math.max), SQRT: N(Math.sqrt), POW: N(Math.pow),
    SIN: N(Math.sin), COS: N(Math.cos), TAN: N(Math.tan), ATAN2: N(Math.atan2), SIGN: N(Math.sign),
    TRUNC:N(Math.trunc),ASIN:N(Math.asin),ACOS:N(Math.acos),ATAN:N(Math.atan),
    LOG:N(Math.log),LOG2:N(Math.log2),LOG10:N(Math.log10),HYPOT:N((x,y)=>Math.hypot(x,y)),
    LENGTH: N(a=>a?a.length:0), COUNT: N(a=>a?a.length:0),
    SUM: N(a=>a.reduce((x,y)=>x+y,0)),
    AVG: N(a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0),
    PICK: N(a=>a[Math.floor(Math.random()*a.length)]),
    SORT: N(a=>[...a].sort((x,y)=>x>y?1:x<y?-1:0)),
    REVERSE: N(a=>[...a].reverse()),
    JOIN: N((a,s=', ')=>a.join(s)),
    HAS: N((a,v)=>a.includes(v)),
    UNIQUE: N(a=>[...new Set(a)]),
    VIBE: N((x,...a)=>{for(let i=0;i+1<a.length;i+=2)if(x===a[i])return a[i+1];return a.length%2?a[a.length-1]:null}),
    TOP: N((a,n=3)=>[...a].sort((x,y)=>y-x).slice(0,n)),
    MEDIAN: N(a=>{const b=[...a].sort((x,y)=>x-y),m=b.length>>1;return b.length%2?b[m]:(b[m-1]+b[m])/2}),
    FREQ: N(a=>a.reduce((o,x)=>(o[x]=(o[x]||0)+1,o),{})),
    PRIMES: N(n=>{n=Math.min(n,1e6);const no=[],r=[];for(let i=2;i<=n;i++)if(!no[i]){r.push(i);for(let j=i*i;j<=n;j+=i)no[j]=1}return r}),
    ROAST: N((w='أنت')=>w+[' يحتاجله چاي وترتيب 🫖',' منطقه طاير ويه الهوا 🪁',' حتى الـ VM استغرب 🤨'][Math.random()*3|0]),
    SHUFFLE: N(a=>[...a].sort(()=>Math.random()-.5)),
    FIRST: N(a=>a[0]),
    LAST: N(a=>a[a.length-1]),
    SPLIT: N((s,d=' ')=>String(s).split(d)),
    KEYS: N(Object.keys),
    RANGE: N((a,b)=>Array.from({length:Math.max(0,Math.min(100000,b-a+1))},(_,i)=>a+i)),
    CLAMP: N((x,a,b)=>Math.min(b,Math.max(a,x))),
    SHOUT: N(s=>String(s).toUpperCase()),
    WHISPER: N(s=>String(s).toLowerCase()),
    NUM: N(Number), TEXT: N(String),
    CLOCK: N(()=>Date.now()/1000),
    DIST: N((a,b,c,d)=>Math.hypot(c-a,d-b)),
    LERP: N((a,b,t)=>a+(b-a)*t),
    MAP: N((v,a,b,c,d)=>c+(v-a)*(d-c)/(b-a)),
    RANDOM: N((a=0,b=1)=>a+Math.random()*(b-a)),
    HSL: N((h,s=80,l=60)=>`hsl(${h},${s}%,${l}%)`),
    CHANGED: N((a,i,v)=>{const b=a.slice();b[i]=v;return b}),
    TRANSFORM:N((items,fn)=>items.map((v,i)=>callSync(fn,[v,i]))),
    FILTER:N((items,fn)=>items.filter((v,i)=>callSync(fn,[v,i]))),
    FOLD:N((items,initial,fn)=>items.reduce((acc,v,i)=>callSync(fn,[acc,v,i]),initial)),
    SOME:N((items,fn)=>items.some((v,i)=>callSync(fn,[v,i]))),
    ALL:N((items,fn)=>items.every((v,i)=>callSync(fn,[v,i]))),
    ZIP:N((a,b)=>a.slice(0,b.length).map((x,i)=>[x,b[i]])),
    CHUNK:N((a,n)=>{
      if(!Number.isSafeInteger(n)||n<1)throw Error('CHUNK needs a positive integer');
      const result=[];for(let i=0;i<a.length;i+=n)result.push(a.slice(i,i+n));return result
    }),
    /* Strings & Data */
    GRAPHEMES:N(graphemes),
    GLENGTH:N(s=>graphemes(s).length),
    GSLICE:N((s,start,end)=>graphemes(s).slice(start,end).join('')),
    NORMALIZE:N((s,form='NFC')=>String(s).normalize(form)),
    DIGITS:N(s=>String(s).replace(/[٠-٩۰-۹]/g,d=>String(d.charCodeAt(0)&15)).replace(/٫/g,'.')),
    TRIM: N(s=>String(s).trim()),
    REPLACE: N((s,a,b)=>String(s).replaceAll(String(a),String(b))),
    SUBSTR: N((s,a,b)=>String(s).slice(a,b)),
    CONTAINS: N((s,sub)=>String(s).includes(String(sub))),
    PAD: N((s,n,ch='0')=>String(s).padStart(n,ch)),
    FORMAT_NUM: N(n=>Number(n).toLocaleString()),
    NOW_MS: N(()=>performance.now()),
    JSON_PARSE: N(s=>JSON.parse(String(s))),
    JSON_STR: N(o=>JSON.stringify(o)),
    /* Easing & Spring Physics */
    EASE_IN: N(t=>t*t*t),
    EASE_OUT: N(t=>1-Math.pow(1-t,3)),
    EASE_IO: N(t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2),
    BOUNCE_EASE: N(t=>{const n=7.5625,d=2.75;if(t<1/d)return n*t*t;if(t<2/d)return n*(t-=1.5/d)*t+.75;if(t<2.5/d)return n*(t-=2.25/d)*t+.9375;return n*(t-=2.625/d)*t+.984375}),
    SPRING: N((cur,tgt,vel,k=180,d=16,dt=1/60)=>{const f=(tgt-cur)*k-vel*d;const nv=vel+f*dt;return{val:cur+nv*dt,vel:nv}}),
    COLLIDE: N((a,b)=>{
      if(a&&b&&a.w!=null&&b.w!=null) return a.x<b.x+b.w && a.x+a.w>b.x && a.y<b.y+b.h && a.y+a.h>b.y;
      return Math.hypot((a.x||0)-(b.x||0),(a.y||0)-(b.y||0)) < ((a.r||12)+(b.r||12));
    }),
    __GRID: N((r,c,v=0)=>Array.from({length:r},()=>Array(c).fill(v))),
    __PUSH: N((a,v)=>a.push(v)),
    __POP: N(a=>a.pop()),
    __ROLL: N((a,b)=>a+Math.floor(Math.random()*(b-a+1))),
    __FILTER: N((arr,fn)=>arr.filter(x=>callSync(fn,[x]))),
    __MAP: N((arr,fn)=>arr.map(x=>callSync(fn,[x]))),
    __SORTBY: N((arr,fn)=>arr.map(x=>[callSync(fn,[x]),x]).sort((a,b)=>a[0]>b[0]?1:a[0]<b[0]?-1:0).map(x=>x[1])),
    __BEST: N((arr,fn)=>{let b,top=-Infinity;for(const x of arr){const v=callSync(fn,[x]);if(v>top){top=v;b=x}}return b}),
    __WORST: N((arr,fn)=>{let b,top=Infinity;for(const x of arr){const v=callSync(fn,[x]);if(v<top){top=v;b=x}}return b}),
    __MIND: N((state,movesFn,playFn,judgeFn,depth)=>{
      let nodes=0;
      const walk=(s,d,a,b,me)=>{
        if(++nodes>2e6) throw tohiError('003','OUTSMART: قلل الـ DEPTH');
        const list=d>0?callSync(movesFn,[s,me]):[];
        if(!list||!list.length) return callSync(judgeFn,[s,d]);
        for(const m of list){
          const v=walk(callSync(playFn,[s,m,me]),d-1,a,b,!me);
          if(me){if(v>a)a=v} else if(v<b)b=v;
          if(a>=b) break;
        }
        return me?a:b;
      };
      let best, top=-Infinity;
      for(const m of callSync(movesFn,[state,true])){
        const v=walk(callSync(playFn,[state,m,true]),depth-1,top,Infinity,false);
        if(best===undefined||v>top){top=v;best=m}
      }
      return best;
    }),
  };

  Object.assign(globals, std);
  if(env && env.natives){
    for(const [k,v] of Object.entries(env.natives)) globals[k] = N(v);
  }
  if(env && env.props){
    for(const [k,getter] of Object.entries(env.props)){
      Object.defineProperty(globals, k, { get: getter, enumerable:true, configurable:true });
    }
  }

  function makeClosure(fnId,parent){
    const fn=fnMap.get(fnId);
    const captures=fn.captures?.map(([up,i])=>up?parent.captures[i]:[parent.locals,i]);
    return {__tohiFn:true,fn,captures};
  }
  function frameFor(cl,args){
    const fn=cl.fn,locals=new Array(Math.max(fn.locals.length,args.length));
    for(let i=0;i<args.length;i++)locals[i]=args[i];
    if(cl.self!==undefined){
      const slot=fn.locals.indexOf('ME');
      if(slot!==-1)locals[slot]=cl.self;
    }
    const frame={fn,locals,captures:cl.captures,ip:0,cache:null};
    // Memoization is keyed by closure identity, argument types and boundaries.
    // Bypass the cache for values without a stable JSON representation.
    if(fn.memo && args.every(x=>x===null || typeof x==='string' || typeof x==='boolean' || Number.isFinite(x))){
      let cache=memoCaches.get(cl);
      if(!cache){cache=new Map();memoCaches.set(cl,cache)}
      frame.cache=cache;
      frame.key=JSON.stringify(args);
      frame.hit=cache.has(frame.key);
    }
    return frame;
  }
  function storeResult(frame,value){
    if(!frame.cache)return;
    if(frame.cache.size>=65536)frame.cache.delete(frame.cache.keys().next().value);
    frame.cache.set(frame.key,value);
  }
  const privateKeys=new Set(['constructor','prototype','__proto__','__defineGetter__','__defineSetter__','__lookupGetter__','__lookupSetter__','__tohiNative','__tohiFn']);
  function field(obj,key,write=false){
    if(typeof key!=='string' && typeof key!=='number')key=String(key);
    if(privateKeys.has(key)||obj?.__tohiFn||obj?.__tohiNative||typeof obj==='function')
      throw tohiError('003','Private host field · حقل محجوز');
    if(write)return key;
    const value=obj[key];
    if(value?.__tohiFn)return {...value,self:obj};
    return typeof value==='function'?N(value.bind(obj)):value;
  }

  /* Synchronous fast-path execution inside VM (for lambdas, minimax, benchmarks) */
  function callSync(callee, args, budget=25000000){
    if(callee && callee.__tohiNative) return callee.fn(...args);
    if(!callee || !callee.__tohiFn) throw tohiError('003','محاولة استدعاء شيء ليس بدالة');
    const initial=frameFor(callee,args);
    if(initial.hit)return initial.cache.get(initial.key);
    const stack=[],frames=[initial];
    const tryStack=[];
    let steps=0,sliceStart=performance.now();

    while(frames.length){
      if(++steps>budget) throw tohiError('003','تجاوزت المهمة حد التعليمات (STOP EATING MY RAM)',frames.at(-1).fn.lines[frames.at(-1).ip]);
      if(opsExecuted>=totalLimit)throw tohiError('003','Total instruction limit exceeded · تجاوزت حد التعليمات الكلي');
      opsExecuted++;
      const fr=frames[frames.length-1];
      const ins=fr.fn.code[fr.ip++];
      if(!ins) { frames.pop(); continue; }
      const op=ins[0], a=ins[1], b=ins[2];
      try {
        switch(op){
          case OP.CONST: stack.push(fr.fn.consts[a]); break;
          case OP.POP: stack.pop(); break;
          case OP.DUP: stack.push(stack[stack.length-1]); break;
          case OP.LOAD_CAPTURE: {const [slots,index]=fr.captures[a];stack.push(slots[index]);break}
          case OP.STORE_CAPTURE: {const [slots,index]=fr.captures[a];slots[index]=stack.pop();break}
          case OP.LOAD_L: stack.push(fr.locals[a]); break;
          case OP.STORE_L: fr.locals[a]=stack.pop(); break;
          case OP.LOAD_G: stack.push(globals[fr.fn.consts[a]]); break;
          case OP.STORE_G: {
            const name=fr.fn.consts[a];
            if(consts.has(name)) throw tohiError('003','لا يمكن تغيير الثابت: '+name,fr.fn.lines[fr.ip-1]);
            globals[name]=stack.pop(); break;
          }
          case OP.DEF_CONST: {
            const name=fr.fn.consts[a];
            globals[name]=stack.pop(); consts.add(name); break;
          }
          case OP.INC_L: fr.locals[a]+=b; break;
          case OP.INC_G: {
            const name=fr.fn.consts[a];
            if(consts.has(name)) throw tohiError('003','لا يمكن تغيير الثابت: '+name,fr.fn.lines[fr.ip-1]);
            globals[name]+=b; break;
          }
          case OP.LOAD_L_CONST_ADD: stack.push(fr.locals[a]+fr.fn.consts[b]); break;
          case OP.LOAD_L_CONST_MUL: stack.push(fr.locals[a]*fr.fn.consts[b]); break;
          case OP.ADD: { const r=stack.pop(),l=stack.pop(); stack.push(l+r); break; }
          case OP.SUB: { const r=stack.pop(),l=stack.pop(); stack.push(l-r); break; }
          case OP.MUL: { const r=stack.pop(),l=stack.pop(); stack.push(l*r); break; }
          case OP.DIV: { const r=stack.pop(),l=stack.pop(); stack.push(l/r); break; }
          case OP.MOD: { const r=stack.pop(),l=stack.pop(); stack.push(l%r); break; }
          case OP.POW: { const r=stack.pop(),l=stack.pop(); stack.push(Math.pow(l,r)); break; }
          case OP.NEG: stack.push(-stack.pop()); break;
          case OP.NOT: stack.push(!stack.pop()); break;
          case OP.EQ: { const r=stack.pop(),l=stack.pop(); stack.push(l===r); break; }
          case OP.NEQ: { const r=stack.pop(),l=stack.pop(); stack.push(l!==r); break; }
          case OP.LT: { const r=stack.pop(),l=stack.pop(); stack.push(l<r); break; }
          case OP.LTE: { const r=stack.pop(),l=stack.pop(); stack.push(l<=r); break; }
          case OP.GT: { const r=stack.pop(),l=stack.pop(); stack.push(l>r); break; }
          case OP.GTE: { const r=stack.pop(),l=stack.pop(); stack.push(l>=r); break; }
          case OP.JMP: fr.ip=a; break;
          case OP.JMP_F: if(!stack[stack.length-1]) fr.ip=a; break;
          case OP.POP_JMP_F: if(!stack.pop()) fr.ip=a; break;
          case OP.DUP2: stack.push(stack[stack.length-2],stack[stack.length-1]);break;
          case OP.CHECK_STEP:
            if(stack[stack.length-1]===0)throw tohiError('003','MARCH step must be nonzero · خطوة التكرار لا تقبل الصفر',fr.fn.lines[fr.ip-1]);
            break;
          case OP.JMP_PRESENT: if(stack[stack.length-1]!=null) fr.ip=a; break;
          case OP.JMP_T: if(stack[stack.length-1]) fr.ip=a; break;
          case OP.MAKE_ARR: {
            const arr=new Array(a);
            for(let i=a-1;i>=0;i--) arr[i]=stack.pop();
            stack.push(arr); break;
          }
          case OP.MAKE_OBJ: {
            const obj={};
            const pairs=new Array(a);
            for(let i=a-1;i>=0;i--){ const v=stack.pop(),k=stack.pop(); pairs[i]=[k,v]; }
            for(const [k,v] of pairs) obj[field(obj,k,true)]=v;
            stack.push(obj); break;
          }
          case OP.GET_IDX: {const idx=stack.pop();stack.push(field(stack.pop(),idx));break}
          case OP.SET_IDX: {const v=stack.pop(),idx=stack.pop(),o=stack.pop();o[field(o,idx,true)]=v;if(a)stack.push(v);break}
          case OP.GET_PROP: stack.push(field(stack.pop(),fr.fn.consts[a]));break;
          case OP.SET_PROP: {const v=stack.pop(),o=stack.pop();o[field(o,fr.fn.consts[a],true)]=v;if(b)stack.push(v);break}
          case OP.MAKE_FN: stack.push(makeClosure(a,fr));break;
          case OP.CALL:
          case OP.TAIL_CALL: {
            const cl=stack.pop();
            if(cl && cl.__tohiNative && a<=6 && op===OP.CALL){
              const p=stack.length-a;
              const result=a==0?cl.fn() : a==1?cl.fn(stack[p+0]) : a==2?cl.fn(stack[p+0],stack[p+1]) : a==3?cl.fn(stack[p+0],stack[p+1],stack[p+2]) : a==4?cl.fn(stack[p+0],stack[p+1],stack[p+2],stack[p+3]) : a==5?cl.fn(stack[p+0],stack[p+1],stack[p+2],stack[p+3],stack[p+4]) : cl.fn(stack[p],stack[p+1],stack[p+2],stack[p+3],stack[p+4],stack[p+5]);
              stack.length=p;stack.push(result);break;
            }
            const callArgs=new Array(a);
            for(let i=a-1;i>=0;i--) callArgs[i]=stack.pop();
            if(cl && cl.__tohiNative){
              stack.push(cl.fn(...callArgs));
            } else if(cl && cl.__tohiFn){
              const next=frameFor(cl,callArgs);
              if(next.hit)stack.push(next.cache.get(next.key));
              else if(op===OP.TAIL_CALL && !fr.cache && tryStack.at(-1)?.depth!==frames.length)
                frames[frames.length-1]=next;
              else frames.push(next);
            } else throw tohiError('003','الدالة غير معرفة',fr.fn.lines[fr.ip-1]);
            break;
          }
          case OP.RET: {
            const retVal=stack.pop(),done=frames.pop();
            while(tryStack.at(-1)?.depth>frames.length)tryStack.pop();
            storeResult(done,retVal);
            if(frames.length===0) return retVal;
            stack.push(retVal);
            break;
          }
          case OP.TRY_BEGIN: tryStack.push({depth:frames.length, catchIp:a, stackLen:stack.length}); break;
          case OP.TRY_END: tryStack.pop(); break;
          case OP.THROW: { const err=stack.pop(); throw (err instanceof Error?err:tohiError('003',String(err),fr.fn.lines[fr.ip-1])); }
          case OP.PRINT: if(env.print) env.print(stack.pop(), false); else stack.pop(); break;
          case OP.SCREAM: if(env.print) env.print(stack.pop(), true); else stack.pop(); break;
          case OP.CLEAR: if(env.clear) env.clear(); break;
          case OP.HALT: return stack.pop();
        }
      } catch(e){
        const handler=tryStack.pop();
        if(handler){
          while(frames.length>handler.depth) frames.pop();
          stack.length=handler.stackLen;
          stack.push(e.message||String(e));
          frames[frames.length-1].ip=handler.catchIp;
        } else {
          if(!e.line) e.line=fr.fn.lines[Math.max(0,fr.ip-1)]||0;
          throw e;
        }
      }
    }
    return stack.pop();
  }

  /* Async Cooperative Fiber Runner (never freezes UI, supports SLEEP / ASK / frames) */
  async function runFiber(fnObj, args=[], maxOps=5000000){
    const initial=frameFor(fnObj.__tohiFn?fnObj:{fn:fnObj},args);
    if(initial.hit)return initial.cache.get(initial.key);
    const stack=[],frames=[initial];
    const tryStack=[];
    let steps=0,sliceStart=performance.now();

    while(frames.length){
      if(++steps>maxOps) throw tohiError('003','STOP EATING MY RAM: تجاوزت حد التعليمات');
      if((steps&16383)===0 && performance.now()-sliceStart>8){await new Promise(r=>setTimeout(r,0));sliceStart=performance.now()}
      if(opsExecuted>=totalLimit)throw tohiError('003','Total instruction limit exceeded · تجاوزت حد التعليمات الكلي');
      opsExecuted++;
      const fr=frames[frames.length-1];
      const ins=fr.fn.code[fr.ip++];
      if(!ins){ frames.pop(); continue; }
      const op=ins[0], a=ins[1], b=ins[2];
      try {
        switch(op){
          case OP.CONST: stack.push(fr.fn.consts[a]); break;
          case OP.POP: stack.pop(); break;
          case OP.DUP: stack.push(stack[stack.length-1]); break;
          case OP.LOAD_CAPTURE: {const [slots,index]=fr.captures[a];stack.push(slots[index]);break}
          case OP.STORE_CAPTURE: {const [slots,index]=fr.captures[a];slots[index]=stack.pop();break}
          case OP.LOAD_L: stack.push(fr.locals[a]); break;
          case OP.STORE_L: fr.locals[a]=stack.pop(); break;
          case OP.LOAD_G: stack.push(globals[fr.fn.consts[a]]); break;
          case OP.STORE_G: {
            const name=fr.fn.consts[a];
            if(consts.has(name)) throw tohiError('003','لا يمكن تغيير الثابت: '+name,fr.fn.lines[fr.ip-1]);
            globals[name]=stack.pop(); break;
          }
          case OP.DEF_CONST: {
            const name=fr.fn.consts[a];
            globals[name]=stack.pop(); consts.add(name); break;
          }
          case OP.INC_L: fr.locals[a]+=b; break;
          case OP.INC_G: {
            const name=fr.fn.consts[a];
            if(consts.has(name)) throw tohiError('003','لا يمكن تغيير الثابت: '+name,fr.fn.lines[fr.ip-1]);
            globals[name]+=b; break;
          }
          case OP.LOAD_L_CONST_ADD: stack.push(fr.locals[a]+fr.fn.consts[b]); break;
          case OP.LOAD_L_CONST_MUL: stack.push(fr.locals[a]*fr.fn.consts[b]); break;
          case OP.ADD: { const r=stack.pop(),l=stack.pop(); stack.push(l+r); break; }
          case OP.SUB: { const r=stack.pop(),l=stack.pop(); stack.push(l-r); break; }
          case OP.MUL: { const r=stack.pop(),l=stack.pop(); stack.push(l*r); break; }
          case OP.DIV: { const r=stack.pop(),l=stack.pop(); stack.push(l/r); break; }
          case OP.MOD: { const r=stack.pop(),l=stack.pop(); stack.push(l%r); break; }
          case OP.POW: { const r=stack.pop(),l=stack.pop(); stack.push(Math.pow(l,r)); break; }
          case OP.NEG: stack.push(-stack.pop()); break;
          case OP.NOT: stack.push(!stack.pop()); break;
          case OP.EQ: { const r=stack.pop(),l=stack.pop(); stack.push(l===r); break; }
          case OP.NEQ: { const r=stack.pop(),l=stack.pop(); stack.push(l!==r); break; }
          case OP.LT: { const r=stack.pop(),l=stack.pop(); stack.push(l<r); break; }
          case OP.LTE: { const r=stack.pop(),l=stack.pop(); stack.push(l<=r); break; }
          case OP.GT: { const r=stack.pop(),l=stack.pop(); stack.push(l>r); break; }
          case OP.GTE: { const r=stack.pop(),l=stack.pop(); stack.push(l>=r); break; }
          case OP.JMP: fr.ip=a; break;
          case OP.JMP_F: if(!stack[stack.length-1]) fr.ip=a; break;
          case OP.POP_JMP_F: if(!stack.pop()) fr.ip=a; break;
          case OP.DUP2: stack.push(stack[stack.length-2],stack[stack.length-1]);break;
          case OP.CHECK_STEP:
            if(stack[stack.length-1]===0)throw tohiError('003','MARCH step must be nonzero · خطوة التكرار لا تقبل الصفر',fr.fn.lines[fr.ip-1]);
            break;
          case OP.JMP_PRESENT: if(stack[stack.length-1]!=null) fr.ip=a; break;
          case OP.JMP_T: if(stack[stack.length-1]) fr.ip=a; break;
          case OP.MAKE_ARR: {
            const arr=new Array(a);
            for(let i=a-1;i>=0;i--) arr[i]=stack.pop();
            stack.push(arr); break;
          }
          case OP.MAKE_OBJ: {
            const obj={};
            const pairs=new Array(a);
            for(let i=a-1;i>=0;i--){ const v=stack.pop(),k=stack.pop(); pairs[i]=[k,v]; }
            for(const [k,v] of pairs) obj[field(obj,k,true)]=v;
            stack.push(obj); break;
          }
          case OP.GET_IDX: {const idx=stack.pop();stack.push(field(stack.pop(),idx));break}
          case OP.SET_IDX: {const v=stack.pop(),idx=stack.pop(),o=stack.pop();o[field(o,idx,true)]=v;if(a)stack.push(v);break}
          case OP.GET_PROP: stack.push(field(stack.pop(),fr.fn.consts[a]));break;
          case OP.SET_PROP: {const v=stack.pop(),o=stack.pop();o[field(o,fr.fn.consts[a],true)]=v;if(b)stack.push(v);break}
          case OP.MAKE_FN: stack.push(makeClosure(a,fr));break;
          case OP.CALL:
          case OP.TAIL_CALL: {
            const cl=stack.pop();
            if(cl && cl.__tohiNative && a<=6 && op===OP.CALL){
              const p=stack.length-a;
              const result=a==0?cl.fn() : a==1?cl.fn(stack[p+0]) : a==2?cl.fn(stack[p+0],stack[p+1]) : a==3?cl.fn(stack[p+0],stack[p+1],stack[p+2]) : a==4?cl.fn(stack[p+0],stack[p+1],stack[p+2],stack[p+3]) : a==5?cl.fn(stack[p+0],stack[p+1],stack[p+2],stack[p+3],stack[p+4]) : cl.fn(stack[p],stack[p+1],stack[p+2],stack[p+3],stack[p+4],stack[p+5]);
              stack.length=p;stack.push(result && typeof result.then==="function"?await result:result);break;
            }
            const callArgs=new Array(a);
            for(let i=a-1;i>=0;i--) callArgs[i]=stack.pop();
            if(cl && cl.__tohiNative){
              const res=cl.fn(...callArgs);
              stack.push(res && typeof res.then==='function' ? await res : res);
            } else if(cl && cl.__tohiFn){
              const next=frameFor(cl,callArgs);
              if(next.hit)stack.push(next.cache.get(next.key));
              else if(op===OP.TAIL_CALL && !fr.cache && tryStack.at(-1)?.depth!==frames.length)
                frames[frames.length-1]=next;
              else frames.push(next);
            } else throw tohiError('003','الدالة غير معرفة',fr.fn.lines[fr.ip-1]);
            break;
          }
          case OP.RET: {
            const retVal=stack.pop(),done=frames.pop();
            while(tryStack.at(-1)?.depth>frames.length)tryStack.pop();
            storeResult(done,retVal);
            if(frames.length===0) return retVal;
            stack.push(retVal);
            break;
          }
          case OP.TRY_BEGIN: tryStack.push({depth:frames.length, catchIp:a, stackLen:stack.length}); break;
          case OP.TRY_END: tryStack.pop(); break;
          case OP.THROW: { const err=stack.pop(); throw (err instanceof Error?err:tohiError('003',String(err),fr.fn.lines[fr.ip-1])); }
          case OP.PRINT: if(env.print) env.print(stack.pop(), false); else stack.pop(); break;
          case OP.SCREAM: if(env.print) env.print(stack.pop(), true); else stack.pop(); break;
          case OP.CLEAR: if(env.clear) env.clear(); break;
          case OP.SLEEP: {
            const sec=Number(stack.pop())||0;
            await new Promise(r=>setTimeout(r, Math.max(0, sec*1000)));
            steps=0;
            break;
          }
          case OP.ASK: {
            const q=stack.pop();
            const ans = env.ask ? await env.ask(String(q)) : '';
            stack.push(ans);
            steps=0;
            break;
          }
          case OP.HALT: return stack.pop();
        }
      } catch(e){
        const handler=tryStack.pop();
        if(handler){
          while(frames.length>handler.depth) frames.pop();
          stack.length=handler.stackLen;
          stack.push(e.message||String(e));
          frames[frames.length-1].ip=handler.catchIp;
        } else {
          if(!e.line) e.line=fr.fn.lines[Math.max(0,fr.ip-1)]||0;
          const trace=frames.slice().reverse().map(f=>`  ↳ ${f.fn.name} (سطر ${f.fn.lines[Math.max(0,f.ip-1)]||0})`).join('\n');
          const err=new Error(`${e.message||e}\n${trace}`);
          err.line=e.line;
          if(fr.fn.file)err.file=fr.fn.file;
          throw err;
        }
      }
    }
    return stack.pop();
  }

  return {
    globals,physics,
    run: () => runFiber(fnMap.get(bundle.entry)),
    runSync: () => callSync({ __tohiFn: true, fn: fnMap.get(bundle.entry) }, []),
    runFiber,
    callSync,
    getOps: () => opsExecuted
  };
}

module.exports = { createTohiVM }
