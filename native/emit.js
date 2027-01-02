const { IO_SYMBOLS, IO_HEX } = require('./runtime.json')
// TOHI Native • x86-64 SSE2, Linux ELF. Only used at build/export time.
function nativeELF(ast){
  const code=[], refs=[], labels=new Map(), pool=new Map(), utf=new TextEncoder()
  const emit=(...b)=>code.push(...b)
  function hex(s){for(let i=0;i<s.length;i+=2)emit(parseInt(s.slice(i,i+2),16))}
  const mark=k=>labels.set(k,code.length)
  const patch=(p,n)=>{for(let i=0;i<4;i++)code[p+i]=(n>>>(8*i))&255}
  const int=n=>patch(code.length,n)
  function ref(op,k){hex(op);refs.push([code.length,k]);int(0)}
  const jump=k=>ref('e9',k), call=k=>ref('e8',k)
  const die=msg=>{
    const err=Error((fn?.file?fn.file+' · ':'')+'سطر '+line+' • '+msg)
    err.line=line
    if(fn?.file){err.file=fn.file;err.importLine=fn.importLine}
    throw err
  }
  function data(bytes){
    const key=bytes.join(',')
    if(!pool.has(key))pool.set(key,{bytes,k:Symbol()})
    return pool.get(key).k
  }
  function write(s){
    if(!s)return
    const b=utf.encode(s)
    ref('488d35',data(b));emit(0xba);int(b.length);call('append')
  }
  const dbl=n=>data(new Uint8Array(new Float64Array([n]).buffer))
  const lit=val=>({type:'Lit',val}), id=name=>({type:'Id',name})
  const bin=(left,op,right)=>({type:'Bin',left,op,right})
  const load=n=>ref('f20f1005',dbl(n))
  const push=()=>hex('4883ec08f20f110424')
  const pop1=()=>hex('f20f100c244883c408')
  const zero=()=>hex('660f57c0')
  const test=()=>hex('660f57c9660f2ec1')
  const bool=cc=>hex('0f'+cc+'c00fb6c0f20f2ac0')
  const fns=new Map(),globals=new Map(),strings=new Map()
  let line=1,locals=globals,fn=null,entry,loops=[],seeded=false
  const seed=Symbol(),width=Symbol(),height=Symbol()
  function alloc(name,fixed=false){
    if(!locals.has(name))locals.set(name,{off:-8*(locals.size+1),global:locals===globals,fixed})
    return locals.get(name)
  }
  const slot=name=>locals.get(name)||globals.get(name)||die('متغير غير معرّف '+String(name))
  function memory(v,store=false){
    hex((v.global?'f241':'f2')+'0f'+(store?'11':'10')+(v.global?'86':'85'));int(v.off)
  }
  const put=v=>memory(v,true)
  // The process frame uses r14, recursive invocations use their own rbp.
  // Index checks run before any address computation for either storage class.
  const vectors=new Map()
  let frameVectors=vectors
  function vector(n){
    const v=frameVectors.get(n.name)||(!locals.has(n.name)&&vectors.get(n.name))
    if(n.type!=='Id'||!v)die('Expected a fixed numeric list')
    return v
  }
  function indexed(v,store=false){
    hex((v.global?'f241':'f2')+'0f'+(store?'11':'10')+'84'+(v.global?'c6':'c5'))
    int(v.off)
  }
  function index(n){
    const v=vector(n.obj)
    expr(n.idx)
    hex('f2480f2cc0483d');int(v.length);ref('0f83','failure')
    hex('f2480f2ac8660f2ec1');ref('0f85','failure')
    hex('48f7d8')
    return v
  }
  function assign(target,op,value){
    if(target.type==='Index'){
      const v=index(target);emit(0x50)
      if(op!=='='){
        indexed(v)
        const key=Symbol();put(alloc(key));expr(bin(id(key),op.slice(0,-1),value))
      }else expr(value)
      emit(0x58);indexed(v,true);return
    }
    if(target.type!=='Id')die('التعديل يتطلب متغيرًا عدديًا')
    const v=slot(target.name)
    if(v.fixed)die('لا يمكن تغيير ثابت')
    expr(op==='='?value:bin(target,op.slice(0,-1),value));put(v)
  }
  function args(a){for(const n of a){expr(n);push()}}
  function expr(n){
    switch(n.type){
    case 'Lit':
      if(!['boolean','number'].includes(typeof n.val)||!Number.isFinite(+n.val))die('متوقع عدد محدود')
      return load(+n.val)
    case 'Id':
      if(n.name==='PI'||n.name==='TAU')return load(n.name==='PI'?Math.PI:2*Math.PI)
      if(n.name==='WIDTH'||n.name==='HEIGHT')return memory(slot(n.name==='WIDTH'?width:height))
      return memory(slot(n.name))
    case 'Index':{
      indexed(index(n));return
    }
    case 'Assign':return assign(n.left,n.op,n.right)
    case 'Unary':
      expr(n.arg)
      if(n.op==='-')return hex('66480f7ec0480fbaf83f66480f6ec0')
      test();return bool('94')
    case 'Cond':{
      const alt=Symbol(),end=Symbol()
      expr(n.test);test();ref('0f84',alt);expr(n.conseq);jump(end);mark(alt);expr(n.alt);mark(end);return
    }
    case 'Bin':{
      const op=n.op
      expr(n.left)
      if(op==='&&'||op==='||'){
        const end=Symbol();test();ref(op==='&&'?'0f84':'0f85',end);expr(n.right);mark(end);return
      }
      const inst={'+':'58','-':'5c','*':'59','/':'5e'}[op]
      if(inst&&n.right.type==='Lit'&&Number.isFinite(n.right.val)){
        ref('f20f'+inst+'05',dbl(n.right.val));return
      }
      if(inst&&n.right.type==='Id'&&(locals.has(n.right.name)||globals.has(n.right.name))){
        const v=slot(n.right.name)
        hex((v.global?'f241':'f2')+'0f'+inst+(v.global?'86':'85'));int(v.off);return
      }
      if(op==='**'&&n.right.type==='Lit'&&Number.isSafeInteger(n.right.val)){
        // Exponentiation by squaring. Evaluate the base exactly once.
        const power=n.right.val
        if(power===2)return hex('f20f59c0')
        if(power===1)return
        hex('660f28c8');load(1)
        for(let i=Math.abs(power);i>0;i=Math.floor(i/2)){
          if(i%2===1)hex('f20f59c1')
          if(i>1)hex('f20f59c9')
        }
        if(power<0){hex('660f28c8');load(1);hex('f20f5ec1')}
        return
      }
      push();expr(n.right);pop1()
      if(inst)return hex('f20f'+inst+'c8660f28c1')
      if(op==='%'){
        // x87 FPREM iterates for large exponents.
        hex('4883ec10f20f110424f20f114c2408dd0424dd442408d9f8dfe0f6c40475f7dd1c24ddd8f20f1004244883c410');return
      }
      const cc={'==':'94','!=':'95','>':'97','>=':'93','<':'92','<=':'96'}[op]
      if(!cc)die('عملية غير مدعومة '+op)
      hex('660f2ec8');ref('0f8a','failure');bool(cc);return
    }
    case 'Call':{
      const k=n.callee.name,a=n.args
      if(fns.has(k)){
        const f=fns.get(k)
        if(a.length!==f.params.length)die('عدد معاملات '+k)
        args(a);call(f);if(a.length){hex('4881c4');int(8*a.length)}return
      }
      if(['SUM','AVG','LENGTH','COUNT','FIRST','LAST'].includes(k)&&a.length===1){
        const v=vector(a[0])
        if(k==='LENGTH'||k==='COUNT')return load(v.length)
        if(k==='FIRST'||k==='LAST')return memory({global:v.global,off:k==='FIRST'?v.off:v.off-8*(v.length-1)})
        zero();emit(0xb9);int(v.length);hex(v.global?'498d96':'488d95');int(v.off)
        const start=Symbol();mark(start);hex('f20f58024883ea08ffc9');ref('0f85',start)
        if(k==='AVG')ref('f20f5e05',dbl(v.length))
        return
      }
      if(k==='POW'&&a.length===2)return expr(bin(a[0],'**',a[1]))
      if(k==='ATAN2'&&a.length===2){
        args(a);hex('dd442408dd0424d9f3dd1c24f20f1004244883c410');return
      }
      if(k==='SMOOTH'&&a.length===3){
        const [lo,hi,val]=a.map(x=>{const name=Symbol();expr(x);put(alloc(name));return id(name)})
        const t=Symbol(),ratio=bin(bin(val,'-',lo),'/',bin(hi,'-',lo))
        expr({type:'Call',callee:id('CLAMP'),args:[ratio,lit(0),lit(1)]});put(alloc(t))
        return expr(bin(bin(id(t),'*',id(t)),'*',bin(lit(3),'-',bin(lit(2),'*',id(t)))))
      }
      if(['EASE_IN','EASE_OUT','EASE_IO'].includes(k)&&a.length===1){
        const t=Symbol();expr(a[0]);put(alloc(t))
        const cube=x=>bin(x,'**',lit(3))
        const rev=bin(lit(1),'-',id(t))
        if(k==='EASE_IN')return expr(cube(id(t)))
        if(k==='EASE_OUT')return expr(bin(lit(1),'-',cube(rev)))
        return expr({type:'Cond',test:bin(id(t),'<',lit(.5)),conseq:bin(lit(4),'*',cube(id(t))),
          alt:bin(lit(1),'-',bin(lit(4),'*',cube(rev)))})
      }
      if(k==='LERP'||k==='CLAMP'||k==='DIST'||k==='MAP'||k==='WRAP'){
        if(a.length!==({LERP:3,CLAMP:3,DIST:4,MAP:5,WRAP:2})[k])die('Invalid argument count for '+k)
        const [x,y,z,u,v]=a.map(arg=>{const name=Symbol();expr(arg);put(alloc(name));return id(name)})
        const invoke=(name,...args)=>({type:'Call',callee:id(name),args})
        if(k==='WRAP')return expr(bin(bin(bin(x,'%',y),'+',y),'%',y))
        if(k==='LERP')return expr(bin(x,'+',bin(bin(y,'-',x),'*',z)))
        if(k==='CLAMP')return expr(invoke('MIN',z,invoke('MAX',y,x)))
        if(k==='MAP')return expr(bin(u,'+',bin(bin(bin(x,'-',y),'*',bin(v,'-',u)),'/',bin(z,'-',y))))
        expr(bin(z,'-',x));push();expr(bin(u,'-',y));pop1();return call('hypot')
      }
      if(k==='RANDOM'&&a.length<=2){
        if(!seeded)die('استخدم SEED قبل RANDOM في التنفيذ المستقل')
        const x=alloc(Symbol())
        expr(a[0]||lit(0));put(x);expr(a[1]||lit(1));hex('660f28c8');memory(x);hex('f20f5cc8')
        const v=slot(seed)
        hex('416986');int(v.off);int(1664525);emit(5);int(1013904223);hex('418986');int(v.off)
        hex('f2480f2ad0');ref('f20f5915',dbl(1/4294967296));hex('f20f59caf20f58c1');return
      }
      if(k==='HYPOT'&&a.length===2){
        expr(a[0]);push();expr(a[1]);pop1();return call('hypot')
      }
      if(a.length>0&&(k==='MIN'||k==='MAX')){
        expr(a[0])
        for(const arg of a.slice(1)){push();expr(arg);pop1();hex(k==='MIN'?'f20f5dc1':'f20f5fc1')}
        return
      }
      if(a.length!==1)die('استدعاء غير مدعوم '+k)
      expr(a[0])
      if(['ROUND','FLOOR','SIGN','CEIL','TRUNC','TAN','ATAN','ASIN','ACOS','LOG','LOG2','LOG10'].includes(k))return call(k.toLowerCase())
      if(k==='SQRT')return hex('f20f51c0')
      if(k==='RAD'||k==='DEG')return ref('f20f5905',dbl(k==='RAD'?Math.PI/180:180/Math.PI))
      if(k==='ABS')return hex('66480f7ec0480fbaf03f66480f6ec0')
      if(k==='SIN'||k==='COS'){
        push();hex('dd0424d9'+(k==='SIN'?'fe':'ff')+'dd1c24f20f1004244883c408');return
      }
      die('الدالة غير مدعومة '+k);break
    }
    default:die('تعبير غير مدعوم '+n.type)
    }
  }
  function num(n){expr(n);call('number')}
  const textOf=n=>n?.type==='Lit'&&typeof n.val==='string'?n.val:n?.type==='Id'&&!locals.has(n.name)?strings.get(n.name):undefined
  const xml=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
  function isText(n){return textOf(n)!==undefined||(n.type==='Bin'&&n.op==='+'&&(isText(n.left)||isText(n.right)))}
  function print(n,escape=false){
    if(textOf(n)!==undefined)return write(escape?xml(textOf(n)):textOf(n))
    if(isText(n)){print(n.left,escape);print(n.right,escape);return}
    if(typeof n.val==='boolean')return write(String(n.val))
    if(['==','!=','>','>=','<','<='].includes(n.op)||n.op==='!'){
      const no=Symbol(),end=Symbol();expr(n);test();ref('0f84',no);write('true');jump(end);mark(no);write('false');mark(end);return
    }
    num(n)
  }
  let svg=false,printed=false,serial=0,groups=0,styles=[],face='sans-serif',weight=400,anchor='start',ink='#c3e59a',pen='#fff',thick=lit(2)
  const gradient=n=>n?.type==='Call'&&['LINEAR','RADIAL'].includes(n.callee.name)
  function color(n,def=ink){
    if(!n)return def
    if(gradient(n)){
      if(!svg||depth||fn)die('عرّف التدرج بعد اللوحة وخارج الحلقة والدالة')
      const linear=n.callee.name==='LINEAR',tag=linear?'linearGradient':'radialGradient',name='g'+(++serial)
      const attrs=linear?['x1','y1','x2','y2']:['cx','cy','r'],cs=n.args.slice(attrs.length)
      if(cs.length<2)die('التدرج يحتاج لونين')
      write('<defs><'+tag+' id="'+name+'" gradientUnits="userSpaceOnUse"')
      attrs.forEach((k,i)=>attr(k,n.args[i]))
      write('>')
      cs.forEach((c,i)=>write('<stop offset="'+i/(cs.length-1)+'" stop-color="'+color(c)+'"/>'))
      write('</'+tag+'></defs>\n');return 'url(#'+name+')'
    }
    const c=textOf(n)
    if(!c||!(/^(#[0-9a-f]{3,8}|[a-z]+|(?:rgb|hsl)a?\([0-9.,% /+-]+\)|url\(#g\d+\))$/i.test(c)))die('استخدم لونًا ثابتًا أو تدرجًا معرّفًا')
    return c
  }
  function attr(key,n){write(' '+key+'="');num(n);write('"')}
  function group(s){write('<g '+s+'="');groups++}
  function draw(k,a){
    if(k==='__SEED'){
      if(depth||fn)die('عرّف البذرة خارج الحلقات والدوال')
      expr(a[0]);hex('f2480f2cc0418986');int(slot(seed).off);seeded=true;return
    }
    if(fn)die('ضع أوامر الرسم في البرنامج الرئيسي')
    if(k==='__CANVAS'){
      if(svg||printed||depth||fn)die('يتطلب الرسم لوحة واحدة قبل أي إخراج')
      expr(a[0]);put(alloc(width));expr(a[1]);put(alloc(height))
      svg=true;write('<svg xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round"')
      attr('width',id('WIDTH'));attr('height',id('HEIGHT'));write(' viewBox="0 0 ');num(id('WIDTH'));write(' ');num(id('HEIGHT'));write('">\n');return
    }
    if(!svg)die('الأمر يحتاج لوحة أو غير مدعوم '+k)
    if(k==='__PUSH_STYLE'){styles.push({groups,face,weight,anchor,ink,pen,thick});return}
    if(k==='__POP_STYLE'){
      if(!styles.length)die('احفظ الحالة قبل استعادتها')
      const prev=styles.pop();write('</g>'.repeat(groups-prev.groups))
      ;({groups,face,weight,anchor,ink,pen,thick}=prev);return
    }
    if(depth&&!styles.length&&['__INK','__FONT'].includes(k))die('احفظ الحالة داخل الكتلة قبل تغيير نمط الرسم')
    if(k==='__INK'){
      ink=color(a[0]);pen=color(a[1],ink);thick=a[2]||lit(2);return
    }
    if(k==='__FONT'){
      face=xml(textOf(a[0])??die('الخط يحتاج اسمًا ثابتًا'));weight=Number(a[1]?.val??400)
      anchor=({center:'middle',right:'end',end:'end'})[textOf(a[2])]||'start';return
    }
    if(['__TRANSLATE','__SCALE','__ROTATE','__OPACITY'].includes(k)){
      if(loops.length&&!styles.length)die('احفظ الحالة داخل الحلقة قبل التحويل')
      if(k==='__OPACITY'){group('opacity');num(a[0]);write('">');return}
      group('transform');write(k.slice(2).toLowerCase()+'(')
      num(k==='__ROTATE'?bin(a[0],'*',lit(180/Math.PI)):a[0])
      if(a[1]){write(' ');num(a[1])}write(')">');return
    }
    if(k==='__DASH'){
      if(depth&&!styles.length)die('Use PUSH STYLE and POP STYLE for a local dash')
      group('stroke-dasharray')
      if(!a.length)write('none')
      a.forEach((x,i)=>{if(i)write(' ');num(x)})
      write('">');return
    }
    if(k==='__CLIP_PATH'){
      if(depth)die('Define a fixed clip path at top level')
      const path=textOf(a[0])??die('CLIP PATH requires a fixed string'),name='clip'+serial++
      write('<defs><clipPath id="'+name+'"><path d="'+xml(path)+'"/></clipPath></defs>')
      group('clip-path');write('url(#'+name+')">');return
    }
    if(k==='__BACKGROUND'){const c=color(a[0]);write('<rect width="100%" height="100%" fill="'+c+'"/>\n');return}
    if(k==='__TEXT'){
      const c=color(a[3],'white')
      write('<text font-family="'+face+'" font-weight="'+weight+'" text-anchor="'+anchor+'" fill="'+c+'"')
      attr('x',a[1]);attr('y',a[2]);attr('font-size',a[4]||lit(18));write('>');print(a[0],true);write('</text>\n');return
    }
    if(k==='__STAR'||k==='__POLYGON'){
      const star=k==='__STAR',j=star?5:4,m=a[j-1].val,n=m*(star?2:1)
      if(!Number.isInteger(m)||m<3||m>512)die('عدد الرؤوس ثابت بين 3 و512')
      const c=color(a[j]),angle=a[j+1]||lit(star?-Math.PI/2:0),w=a[j+2]
      const vars=a.slice(0,star?4:3).concat(angle).map(x=>{const name=Symbol();expr(x);put(alloc(name));return id(name)})
      write('<polygon points="')
      for(let i=0;i<n;i++){
        const t=bin(vars.at(-1),'+',lit(i*2*Math.PI/n))
        for(const axis of [0,1]){
          const trig={type:'Call',callee:id(axis?'SIN':'COS'),args:[t]}
          num(bin(vars[axis],'+',bin(vars[star&&i%2?3:2],'*',trig)));write(axis?' ':',')
        }
      }
      write('"');finish(c,w);return
    }
    function finish(c,w){
      if(w&&w.val!==0){write(' fill="none" stroke="'+c+'"');attr('stroke-width',w)}
      else write(' fill="'+c+'"')
      write('/>\n')
    }
    if(k==='__PATH'){
      const c=color(a[1]),path=textOf(a[0])??die('المسار يحتاج نصًا ثابتًا')
      write('<path d="'+xml(path)+'"');finish(c,a[2]);return
    }
    if(k==='__ARC'){
      // Two half-sweeps also represent a full circle without coincident ends.
      const keep=node=>{const n=Symbol();expr(node);put(alloc(n));return id(n)}
      const [x,y,r,from,to]=a.slice(0,5).map(keep),tau=lit(2*Math.PI)
      const d=keep(bin(to,'-',from))
      const sweep=keep({type:'Cond',test:bin(d,'>=',tau),conseq:tau,
        alt:{type:'Cond',test:bin(d,'<',lit(0)),conseq:bin(bin(bin(d,'%',tau),'+',tau),'%',tau),alt:d}})
      const c=color(a[5],pen)
      const point=t=>{
        for(const [origin,trig] of [[x,'COS'],[y,'SIN']]){
          num(bin(origin,'+',bin(r,'*',{type:'Call',callee:id(trig),args:[t]})));write(' ')
        }
      }
      write('<path d="M');point(from)
      for(const part of [.5,1]){
        write('A');num(r);write(' ');num(r);write(' 0 0 1 ')
        point(bin(from,'+',bin(sweep,'*',lit(part))))
      }
      write('"');finish(c,a[6]||lit(2));return
    }
    if(k==='__CURVE'){
      const c=color(a[8],pen);write('<path d="M')
      for(let i=0;i<8;i++){if(i===2)write('C');num(a[i]);write(' ')}
      write('"');finish(c,a[9]||thick);return
    }
    const spec={__CIRCLE:['circle','cx cy r',3],__BOX:['rect','x y width height',4],__RBOX:['rect','x y width height rx',5],__RING:['circle','cx cy r',4],__LINE:['line','x1 y1 x2 y2',4],__ELLIPSE:['ellipse','cx cy rx ry',4]}[k]
    if(!spec)die('الرسم غير مدعوم '+k)
    const [tag,attrs,j]=spec,c=color(a[j],k==='__LINE'?pen:ink)
    write('<'+tag)
    attrs.split(' ').forEach((key,i)=>attr(key,a[i]??lit(12)))
    if(k==='__ELLIPSE'&&a[5]){
      write(' transform="rotate(');num(bin(a[5],'*',lit(180/Math.PI)));write(' ');num(a[0]);write(' ');num(a[1]);write(')"')
    }
    finish(c,k==='__LINE'?a[5]||thick:k==='__RING'?a[3]||lit(3):k==='__ELLIPSE'?a[6]:null)
  }
  // Register-resident, fixed-count updates. Adjacent independent sets of
  // identical updates may share two SSE2 lanes. Do not reassociate expressions.
  function registerLoop(s){
    if(s.type!=='Repeat'||s.count.type!=='Lit'||!Number.isInteger(s.count.val)||
       s.count.val<=0||s.count.val>0x7fffffff||!s.body.length||s.body.length>16)return false
    const math={'+':0x58,'-':0x5c,'*':0x59,'/':0x5e}
    // Reserve xmm1..7 for live bindings/constants and xmm0 and xmm8..14 for the
    // expression stack. Only straight-line, side-effect-free double math.
    function plan(body){
      const vars=new Map(),constants=new Map(),ops=[]
      function source(expr){
        if(expr.type==='Lit'&&Number.isFinite(expr.val)){
          const key=Object.is(expr.val,-0)?'-0':String(expr.val)
          if(!constants.has(key))constants.set(key,constants.size)
          return -1-constants.get(key)
        }
        if(expr.type!=='Id'||['PI','TAU','WIDTH','HEIGHT'].includes(expr.name))return null
        if(!vars.has(expr.name))vars.set(expr.name,vars.size+1)
        return vars.get(expr.name)
      }
      function tree(n,depth=0){
        if(depth>7||ops.length>128)return false
        if(n.type==='Bin'&&Object.hasOwn(math,n.op)){
          if(!tree(n.left,depth))return false
          const rhs=source(n.right)
          if(rhs===null&&!tree(n.right,depth+1))return false
          ops.push(['math',math[n.op],depth,rhs])
        }else{
          const value=source(n)
          if(value===null)return false
          ops.push(['load',value,depth])
        }
        return true
      }
      for(const st of body){
        if(st.type!=='AssignStmt'||st.target.type!=='Id'||st.op!=='=')return
        const dst=source(st.target)
        if(dst===null||slot(st.target.name).fixed||!tree(st.value))return
        ops.push(['store',dst])
      }
      if(vars.size+constants.size>7)return
      return {names:[...vars.keys()],values:[...constants.keys()],ops}
    }
    let left,right
    if(s.body.length%2===0){
      const mid=s.body.length/2,a=plan(s.body.slice(0,mid)),b=plan(s.body.slice(mid))
      if(a&&b&&a.names.length===b.names.length&&!a.names.some(x=>b.names.includes(x))&&
         JSON.stringify([a.values,a.ops])===JSON.stringify([b.values,b.ops])){left=a;right=b}
    }
    if(!left)left=plan(s.body)
    if(!left)return false
    const {names,values,ops}=left,reg=i=>i<0?names.length-i:i
    function transfer(name,r,high,store){
      const v=slot(name)
      emit(high?0x66:0xf2)
      if(v.global)emit(0x41)
      emit(0x0f,(high?0x16:0x10)+Number(store),0x80+r*8+(v.global?6:5));int(v.off)
    }
    names.forEach((name,j)=>{
      transfer(name,j+1,false,false)
      if(right)transfer(right.names[j],j+1,true,false)
    })
    values.forEach((v,j)=>{
      const r=names.length+j+1
      emit(0xf2,0x0f,0x10,5+r*8);refs.push([code.length,dbl(Number(v))]);int(0)
      if(right)emit(0x66,0x0f,0x14,0xc0+r*9)
    })
    emit(0xb9);int(s.count.val)
    const loop=Symbol();mark(loop)
    function rr(prefix,opcode,dst,src){
      emit(prefix)
      const rex=0x40|(dst>=8?4:0)|(src>=8?1:0)
      if(rex!==0x40)emit(rex)
      emit(0x0f,opcode,0xc0+((dst&7)<<3)+(src&7))
    }
    // Rename the accumulator directly for x = x op expr. Read x before
    // its final assignment, even when expr also references x.
    const writes=new Set()
    // The common inner product fits xmm0, avoiding a REX byte.
    const scratch=d=>d===1?0:d===0?8:d+7
    for(let j=0;j<ops.length;){
      let end=j
      while(ops[end][0]!=='store')end++
      const dst=ops[end][1]
      const firstWrite=ops.findIndex((o,i)=>i>j&&i<end&&o[0]==='math'&&o[2]===0)
      const direct=ops[j][1]===dst&&firstWrite>=0&&
        !ops.slice(firstWrite+1,end).some(([kind,reg,,rhs])=>kind==='load'?reg===dst:rhs===dst)
      for(let k=j+(direct?1:0);k<end;k++){
        const [kind,op,depth,operand]=ops[k]
        if(kind==='load')rr(0x66,0x28,scratch(depth),reg(op))
        else rr(right?0x66:0xf2,op,direct&&depth===0?dst:scratch(depth),operand===null?scratch(depth+1):reg(operand))
      }
      if(!direct)rr(0x66,0x28,dst,scratch(0))
      writes.add(dst);j=end+1
    }
    hex('ffc9');ref('0f85',loop)
    for(const dst of writes){
      transfer(names[dst-1],dst,false,true)
      if(right)transfer(right.names[dst-1],dst,true,true)
    }
    return true
  }
  // Keep a simple ascending numeric reduction in XMM registers, preserving
  // the source order of all floating-point operations and final loop index.
  function reduction(s,i,step,limit){
    if(s.type!=='March'||s.body.length!==1)return false
    if(s.step?!(s.step.type==='Lit'&&s.step.val>0):!(s.from.type==='Lit'&&s.to.type==='Lit'&&s.from.val<=s.to.val))return false
    const stmt=s.body[0],v=stmt.value
    if(stmt.type!=='AssignStmt'||stmt.op!=='='||stmt.target.type!=='Id'||stmt.target.name===s.name)return false
    if(v.type!=='Bin'||v.left.type!=='Id'||v.left.name!==stmt.target.name||v.right.type!=='Id'||v.right.name!==s.name)return false
    const inst={'+':'58','-':'5c','*':'59'}[v.op]
    if(!inst)return false
    const acc=slot(stmt.target.name)
    if(acc.fixed)die('لا يمكن تغيير ثابت')
    memory(i);hex('660f28c8');memory(step);hex('660f28d0');memory(limit);hex('660f28d8');memory(acc)
    const next=Symbol(),end=Symbol()
    mark(next);hex('660f2ecb');ref('0f87',end)
    hex('f20f'+inst+'c1f20f58ca');jump(next)
    mark(end);put(acc);hex('660f28c1');put(i);return true
  }
  // Collapse a pure, uniform translation only if every intermediate step
  // is exactly representable on one binary grid, including both endpoints.
  function exactTranslation(prev,s){
    if(prev?.type!=='Var'||prev.isConst||prev.init.type!=='Lit'||s.type!=='Repeat'||
       s.body.length!==1||s.count.type!=='Lit'||!Number.isSafeInteger(s.count.val)||s.count.val<1)return false
    const a=s.body[0],v=a.value
    if(a.type!=='AssignStmt'||a.op!=='='||a.target.type!=='Id'||a.target.name!==prev.name||slot(prev.name).fixed||
       v.type!=='Bin'||!['+','-'].includes(v.op)||v.left.type!=='Id'||v.left.name!==prev.name||
       ['PI','TAU','WIDTH','HEIGHT'].includes(prev.name)||v.right.type!=='Lit')return false
    const x=prev.init.val,d=v.right.val
    if(!Number.isFinite(x)||!Number.isFinite(d)||d===0)return false
    for(let scale=1;scale<=2**40;scale*=2){
      const base=x*scale,step=(v.op==='+'?d:-d)*scale,delta=step*s.count.val
      if([base,step,delta,base+delta].every(Number.isSafeInteger)){
        load((base+delta)/scale);put(slot(prev.name));return true
      }
    }
    return false
  }
  function block(body){
    for(const [pos,s] of body.entries()){
      line=s.line
      switch(s.type){
        case 'Assert':{
          const msg=textOf(s.message)??die('Native ASSERT needs a fixed message')
          const ok=Symbol();expr(s.test);test();ref('0f85',ok)
          const b=utf.encode((fn?.file?fn.file+':':'')+line+': '+msg+'\n')
          call('flush');ref('488d35',data(b));emit(0xba);int(b.length)
          hex('bf02000000b8010000000f05bf03000000b83c0000000f050f0b')
          mark(ok);break
        }
        case 'Event':die('الأحداث والحركة تتطلب معاينة الويب');break
        case 'FnDecl':if(fn||!fns.has(s.name))die('عرّف الدوال في المستوى الرئيسي');break
        case 'Var':{
          if(s.init.type==='Array'){
            const items=s.init.items
            if(depth||!items.length||items.length>16384||frameVectors.has(s.name)||locals.has(s.name)||strings.has(s.name))
              die('Declare a unique list of 1–16384 numbers at program or function level')
            const slots=items.map(()=>alloc(Symbol()))
            items.forEach((x,i)=>{expr(x);put(slots[i])})
            frameVectors.set(s.name,{length:items.length,off:slots[0].off,global:!fn});break
          }
          if(frameVectors.has(s.name))die('List already defined')
          if(textOf(s.init)!==undefined||gradient(s.init)){
            if(fn||depth)die('عرّف النصوص الثابتة خارج الحلقات والدوال')
            strings.set(s.name,gradient(s.init)?color(s.init):textOf(s.init));break
          }
          expr(s.init);put(alloc(s.name,s.isConst));break
        }
        case 'AssignStmt':assign(s.target,s.op,s.value);break
        case 'Expr':
          if(s.expr.type==='Call'&&s.expr.callee.name?.startsWith('__'))draw(s.expr.callee.name,s.expr.args)
          else expr(s.expr)
          break
        case 'Print':
          if(svg)die('استخدم WRITE داخل الرسم بدلاً من طباعة نص في ملف SVG')
          printed=true;print(s.value);write('\n');break
        case 'Return':{
          if(!fn)die('رجوع خارج دالة')
          const v=s.value
          if(v.type==='Call'&&v.callee.name===fn.name&&v.args.length===fn.params.length){
            args(v.args)
            for(let i=v.args.length-1;i>=0;i--){emit(0x58);hex('488985');int(16+8*(v.args.length-1-i))}
            jump(entry)
          }else{expr(v);hex('c9c3')}
          break
        }
        case 'If':{
          const alt=Symbol(),end=Symbol()
          expr(s.test);test();ref('0f84',alt);nested(s.conseq);jump(end);mark(alt);nested(s.alt||[]);mark(end);break
        }
        case 'Break':case 'Continue':
          if(!loops.length)die('خارج حلقة')
          jump(loops.at(-1)[s.type]);break
        case 'ForEach':{
          const v=vector(s.list),name=Symbol()
          if(frameVectors.has(s.name))die('Use a distinct iterator name')
          const bind={type:'Var',name:s.name,init:{type:'Index',obj:s.list,idx:id(name)},line}
          block([{type:'March',name,from:lit(0),to:lit(v.length-1),step:lit(1),line,body:[bind,...s.body]}]);break
        }
        case 'ForCell':{
          const row=Symbol(),col=Symbol()
          expr(s.rows);put(alloc(row));expr(s.cols);put(alloc(col))
          block([{type:'March',name:s.r,from:lit(0),to:bin(id(row),'-',lit(1)),step:lit(1),line,body:[
            {type:'March',name:s.c,from:lit(0),to:bin(id(col),'-',lit(1)),step:lit(1),line,body:s.body}]}]);break
        }
        case 'Repeat':case 'While':case 'March':{
          if(exactTranslation(body[pos-1],s)||registerLoop(s))break
          const start=Symbol(),end=Symbol(),next=Symbol(),rep=s.type==='Repeat'
          let i,step,limit
          if(s.type==='While'){mark(start);expr(s.test);test();ref('0f84',end)}
          else{
            i=alloc(rep?Symbol():s.name);limit=alloc(Symbol());step=alloc(Symbol())
            expr(rep?lit(0):s.from);put(i);expr(rep?s.count:s.to);put(limit)
            if(rep||s.step)expr(rep?lit(1):s.step)
            else{
              const asc=Symbol();memory(i);hex('660f2e85');int(limit.off)
              load(1);ref('0f86',asc);load(-1);mark(asc)
            }
            put(step);test();ref('0f84','failure')
            if(reduction(s,i,step,limit))break
            mark(start)
            const neg=Symbol(),ok=Symbol()
            if(!rep){memory(step);test();ref('0f82',neg)}
            memory(i);hex('660f2e85');int(limit.off);ref(rep?'0f83':'0f87',end)
            if(!rep){jump(ok);mark(neg);memory(i);hex('660f2e85');int(limit.off);ref('0f82',end);mark(ok)}
          }
          loops.push({Break:end,Continue:next});nested(s.body);loops.pop();mark(next)
          if(i){memory(i);hex('f20f5885');int(step.off);put(i)}
          jump(start);mark(end);break
        }
        default:die('الأمر غير مدعوم في التنفيذ المستقل '+s.type)
      }
    }
  }
  let depth=0
  function nested(body){
    depth++
    const g=groups,h=styles.length
    block(body)
    depth--
    if(groups!==g||styles.length!==h)die('وازن حفظ الحالة واستعادتها داخل كل كتلة')
  }
  function frame(f,body){
    fn=f;locals=f?new Map():globals;frameVectors=f?new Map():vectors;entry=Symbol()
    if(f){
      mark(f);hex('4c39fc');ref('0f82','failure');hex('55')
      f.params.forEach((k,i)=>locals.set(k,{off:16+8*(f.params.length-1-i)}))
    }
    hex('4889e54881ec');const pos=code.length;int(0)
    if(!f){hex('4989ee');alloc(seed)}
    mark(entry);hex('4889e731c0b9');const count=code.length;int(0);hex('f348ab')
    block(body)
    const size=locals.size*8
    if(size>262144)die('عدد المتغيرات كبير')
    patch(pos,size);patch(count,size/8)
    if(f){zero();hex('c9c3')}
  }
  for(const f of ast.body.filter(x=>x.type==='FnDecl')){
    line=f.line
    if(f.memo)die('MEMO غير مدعوم، استخدم دالة عادية أو حلقة')
    if(fns.has(f.name)||new Set(f.params).size!==f.params.length)die('تكرار اسم الدالة أو الوسيط')
    fns.set(f.name,f)
  }
  // Reserve output buffer; r15 is a conservative recursion guard.
  hex('4881ec000001004989e44531ed4c8dbc240000c0ff')
  frame(null,ast.body)
  if(styles.length)die('حالة رسم غير مستعادة')
  if(svg)write('</g>'.repeat(groups)+'</svg>\n')
  call('flush');hex('31ffb83c0000000f05')
  for(const f of fns.values())frame(f,f.body)
  const runtime=code.length
  for(const [k,v] of Object.entries(IO_SYMBOLS))labels.set(k,runtime+v)
  hex(IO_HEX)
  for(const {bytes,k} of pool.values()){mark(k);for(const b of bytes)emit(b)}
  for(const [p,k] of refs){
    if(!labels.has(k))die('مرجع مفقود')
    patch(p,labels.get(k)-p-4)
  }
  // ELF64: read/execute image, non-executable stack, no PT_INTERP.
  const head=176,out=new Uint8Array(head+code.length),d=new DataView(out.buffer)
  const u=(i,v)=>d.setUint32(i,v,true),w=(i,v)=>d.setUint16(i,v,true)
  out.set([127,69,76,70,2,1,1]);w(16,2);w(18,62);u(20,1);u(24,0x400000+head);u(32,64)
  w(52,64);w(54,56);w(56,2)
  u(64,1);u(68,5);u(80,0x400000);u(88,0x400000);u(96,out.length);u(104,out.length);u(112,4096)
  u(120,0x6474e551);u(124,6);u(168,16)
  out.set(code,head);return {out,svg}
}
module.exports = { nativeELF }
