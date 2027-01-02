const { linkProgram, libraries, bundleSource } = require('./modules.cjs')
const { OP, OP_NAME, tohiError } = require('../compiler/bytecode.cjs')
/* ---------- Human-friendly phrase normalizer (lexical preprocessor) ---------- */
const STR_RE = /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`[^`]*`)/;
const mapOutside = (s, fn) => s.split(STR_RE).map((p,i)=>i%2?p:fn(p)).join('');

const WORD_OPS = [
  [/\bPLUS\b/g,'+'],
  [/\bMINUS\b/g,'-'],
  [/\bMULTIPLIED BY\b/g,'*'],
  [/\bDIVIDED BY\b/g,'/'],
  [/\bIS MORE THAN\b/g,'>'],
  [/\bIS LESS THAN\b/g,'<'],
  [/\bIS BIGGER THAN\b/g,'>'],
  [/\bIS SMALLER THAN\b/g,'<'],
  [/\bIS AT LEAST\b/g,'>='],
  [/\bIS AT MOST\b/g,'<='],
  [/\bIS EQUAL TO\b/g,'=='],
  [/\bIS NOT\b/g,'!='],
  [/\bIS\b/g,'=='],
  [/\bAND\b/g,'&&'],
  [/\bOR\b/g,'||'],
  [/\bNOT\b/g,'!'],
  [/\bYES SIR\b/g,'true'],
  [/\bNO SIR\b/g,'false'],
  [/\bNULL\b/g,'null'],
];

const KEYNAME={left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',space:' '};
const AXIS={LEFT:['DEMOTE','x'],RIGHT:['PROMOTE','x'],UP:['PROMOTE','y'],DOWN:['DEMOTE','y'],FORWARD:['DEMOTE','z'],BACK:['PROMOTE','z']};
const NM='[^\\s+\\-*/(),]+';

function normalizeHumanExpr(t){
  t=t.replace(/\bI HOLD "(\w+)"/g,(_,k)=>'HELD("'+(KEYNAME[k]||k)+'")')
     .replace(new RegExp('\\bTHE (COUNT|SUM|FIRST|LAST|AVERAGE) OF ('+NM+')','g'),(_,f,x)=>(f==='AVERAGE'?'AVG':f)+'('+x+')')
     .replace(new RegExp('\\bITEM ('+NM+') OF ('+NM+')','g'),'$2[($1)-1]')
     .replace(new RegExp('('+NM+') (?:TOUCHES|BONKS) ('+NM+')','g'),'HIT($1, $2)');
  const of=new RegExp('\\bTHE ('+NM+') OF (?!THE )('+NM+')');
  while(of.test(t)) t=t.replace(of,'$2.$1');
  return t;
}

const shapes={"CANVAS": [2], "BACKGROUND": [1], "INK": [1, 3], "DRAW CIRCLE": [3, 4], "DRAW BOX": [4, 5], "DRAW LINE": [4, 6], "DRAW ELLIPSE": [4, 7], "DRAW POLYGON": [4, 7], "DRAW STAR": [5, 8], "DRAW ARC": [5, 7], "DRAW CURVE": [8, 10], "DRAW PATH": [1, 3], "CLIP PATH": [1], "PUSH STYLE": [0], "POP STYLE": [0], "TRANSLATE": [2], "ROTATE": [1], "SCALE": [1, 2], "OPACITY": [1], "BLEND": [1], "DASH": [0, 16], "FONT": [1, 4], "SEED": [1]}, arabic={"لوحة": "CANVAS", "خلفية": "BACKGROUND", "حبر": "INK", "دائرة": "DRAW CIRCLE", "مستطيل": "DRAW BOX", "خط": "DRAW LINE", "بيضاوي": "DRAW ELLIPSE", "مضلع": "DRAW POLYGON", "نجمة": "DRAW STAR", "قوس": "DRAW ARC", "منحنى": "DRAW CURVE", "مسار": "DRAW PATH", "قص مسار": "CLIP PATH", "احفظ الحالة": "PUSH STYLE", "استعد الحالة": "POP STYLE", "إزاحة": "TRANSLATE", "دوران": "ROTATE", "تحجيم": "SCALE", "شفافية": "OPACITY", "دمج": "BLEND", "تقطيع": "DASH", "خط النص": "FONT", "بذرة": "SEED", "مستطيل ناعم": "DRAW ROUND BOX", "حلقة": "DRAW RING", "توهج": "GLOW", "اكتب": "WRITE", "امسح اللوحة": "WIPE CANVAS", "كل إطار": "EVERY FRAME", "اطبع": "SHUT UP AND PRINT", "نهاية": "ENOUGH"};
const shapeKeys=Object.keys(shapes);
const arabicKeys=Object.keys(arabic).sort((a,b)=>b.length-a.length);
const IRAQI = [
[/^دع (\S+) ?= ?(.+)$/,'REMEMBER $1 IS $2'],
[/^ثابت (\S+) ?= ?(.+)$/,'SWEAR $1 IS $2'],
[/^إذا (.+)$/,'IF YOU DARE $1'],
[/^و[إا]لا$/,'ELSE FINE'],
[/^و[إا]لا [إا]ذا (.+)$/,'ELSE IF YOU DARE $1'],
[/^دالة (.+)$/,'TEACH $1'],
[/^(?:أرجع|ارجع) (.+)$/,'GIVE ME BACK $1'],
[/^(?:تحقق|تأكد|تاكد) (.+)$/,'ASSERT $1'],
[/^(?:گول|كول|احچي) (.+)$/,'SHUT UP AND PRINT $1'],
[/^خلي (\S+) ?= ?(.+)$/,'REMEMBER $1 IS $2'],
[/^اذا (.+)$/,'IF YOU DARE $1'],
[/^(?:بس|خلص)$/,'ENOUGH'],
[/^كرر (.+?)(?: مرات| مرة)?$/,'DO IT AGAIN $1 TIMES'],
[/^طالما (.+)$/,'AS LONG AS $1'],
[/^لف (\S+) من (.+) الى (.+)$/,'MARCH $1 FROM $2 TO $3'],
[/^سوي (.+)$/,'TEACH $1'],
[/^رجع (.+)$/,'GIVE ME BACK $1'],
[/^ELSE IF (?!YOU DARE)(.+)$/,'ELSE IF YOU DARE $1'],
[/^ELSE$/,'ELSE FINE'],
];
const HUMAN_STMTS = [
  [/^LET (\S+) BE A RANDOM NUMBER FROM (.+) TO (.+)$/,'ROLL $1 FROM $2 TO $3'],
  [/^LET (\S+) BE A LIST(?: OF (.+))?$/,'SQUAD $1 IS $2'],
  [/^LET (\S+) BE (.+)$/,'REMEMBER $1 IS $2'],
  [/^(.+?) BECOMES (.+)$/,'NOW $1 IS $2'],
  [/^ADD (.+) TO (\S+)$/,'PROMOTE $2 BY $1'],
  [/^TAKE (.+) FROM (\S+)$/,'DEMOTE $2 BY $1'],
  [/^DOUBLE (\S+)$/,'NOW $1 IS $1 * 2'],
  [/^HALVE (\S+)$/,'NOW $1 IS $1 / 2'],
  [/^PUT (.+) INTO (\S+)$/,'RECRUIT $1 INTO $2'],
  [/^SAY (.+)$/,'SHUT UP AND PRINT $1'],
  [/^WAIT (.+) SECONDS?$/,'SLEEP $1'],
  [/^REPEAT (.+) TIMES$/,'DO IT AGAIN $1 TIMES'],
  [/^FOR EVERY (\S+) IN (.+)$/,'FOR EACH SOLDIER $1 IN $2'],
  [/^ALL THE TIME$/,'EVERY FRAME'],
  [/^(?:DONE|THE END|SHUT IT)$/,'ENOUGH'],
  [/^OTHERWISE IF (.+)$/,'ELSE IF YOU DARE $1'],
  [/^OTHERWISE$/,'ELSE FINE'],
  [/^IF (?!YOU DARE|IT EXPLODES)(.+)$/,'IF YOU DARE $1'],
  [/^WHILE (.+)$/,'AS LONG AS $1'],
  [/^HOW TO (\S+)(?: USING (.+))?$/,'TEACH $1($2)'],
  [/^PLEASE (\S+)(?: WITH (.+))?$/,'DO $1($2)'],
  [/^ANSWER WITH (.+)$/,'GIVE ME BACK $1'],
  [/^MAKE A 3D WORLD$/,'STAGE 3D'],
  [/^CREATE AN? (\S+) CALLED (\S+)(?: COLORED ("[^"]*"))?(?: AT (.+))?$/,(_,t,n,c,at)=>'SPAWN '+t+' AS '+n+(c?' COLOR '+c:'')+(at?' AT '+at:'')],
  [/^MOVE (\S+) (LEFT|RIGHT|UP|DOWN|FORWARD|BACK) BY (.+)$/,(_,o,d,v)=>AXIS[d][0]+' '+o+'.position.'+AXIS[d][1]+' BY '+v],
  [/^TURN (\S+) BY (.+)$/,'PROMOTE $1.rotation.y BY $2'],
  [/^PLACE (\S+) AT (.+)$/,'DO $1.position.set($2)'],
  [/^COLOR (\S+) (.+)$/,'DO $1.material.color.set($2)'],
  [/^HIDE (\S+)$/,'NOW $1.visible IS NO SIR'],
  [/^SHOW (\S+)$/,'NOW $1.visible IS YES SIR'],
  [/^GROW (\S+) BY (.+)$/,'DO $1.scale.multiplyScalar($2)'],
  [/^DRAW A CIRCLE AT (.+) SIZE (.+) COLORED (.+)$/,'DRAW CIRCLE $1, $2, $3'],
  [/^DRAW A BOX AT (.+) SIZE (.+) BY (.+) COLORED (.+)$/,'DRAW BOX $1, $2, $3, $4'],
  [/^YAP (.+)$/,'SHUT UP AND PRINT $1'],
  [/^NAP (.+)$/,'SLEEP $1'],
];

function splitMultiDecl(l){
  const m=l.match(/^(REMEMBER|NOW|LET) /); if(!m) return [l];
  const out=[]; let d=0,q='',from=0;
  for(let i=0;i<l.length;i++){
    const c=l[i];
    if(q){if(c==='\\')i++;else if(c===q)q=''}
    else if('"`\''.includes(c))q=c;
    else if('([{'.includes(c))d++;
    else if(')]}'.includes(c))d--;
    else if(c===',' && !d && /^ *[^\s,()"]+ (IS|BE) /.test(l.slice(i+1))){
      out.push(l.slice(from,i).trim()); from=i+1;
    }
  }
  out.push(l.slice(from).trim());
  return out.map((x,i)=>i?m[1]+' '+x:x);
}

/* ---------- Expression Lexer (true char-by-char scanner) ---------- */
function lexExpr(src, line=1){
  const toks=[];
  let s = mapOutside(src, p=>{
    p = normalizeHumanExpr(p);
    for(const [re,rep] of WORD_OPS) p = p.replace(re, rep);
    return p;
  });
  let i=0;
  while(i<s.length){
    const c=s[i];
    if(/\s/.test(c)){i++;continue}
    const start=i;
    if(c==='"'||c==="'"||c==='`'){
      const q=c; i++; let v='';
      while(i<s.length && s[i]!==q){
        if(s[i]==='\\' && i+1<s.length){
          const n=s[++i];
          v += n==='n'?'\n':n==='t'?'\t':n==='r'?'\r':n;
        } else v+=s[i];
        i++;
      }
      if(s[i]!==q) throw tohiError('001','نص غير مغلق',line,start+1);
      i++; toks.push({t:'STR',v,line,col:start+1}); continue;
    }
    if(/[0-9]/.test(c)||(c==='.'&&/[0-9]/.test(s[i+1]||''))){
      const invalid=()=>{throw tohiError('001','عدد غير صالح · Invalid number',line,start+1)}
      const digits=(re,group=false)=>{
        let n=0,arabic=false,underscore=false
        while(i<s.length){
          if(re.test(s[i])){i++;n++;continue}
          if(s[i]!=='_'&&s[i]!=='٬')break
          if(!n||!re.test(s[i+1]||''))invalid()
          if(s[i]==='٬'){
            if(!group||underscore||(arabic?n!==3:n>3))invalid()
            arabic=true
          }else{
            if(arabic)invalid()
            underscore=true
          }
          i++;n=0
        }
        if(arabic&&n!==3)invalid()
        return n
      }
      const prefix=c==='0'?s[i+1]?.toLowerCase():''
      if(prefix==='x'||prefix==='b'){
        i+=2
        if(!digits(prefix==='x'?/[0-9a-fA-F]/:/[01]/)||/[\w.]/.test(s[i]||''))invalid()
      }else{
        digits(/[0-9]/,true)
        if(s[i]==='.'){i++;digits(/[0-9]/)}
        if(s[i]==='e'||s[i]==='E'){
          i++;if(s[i]==='+'||s[i]==='-')i++
          if(!digits(/[0-9]/))invalid()
        }
        if(s[i]==='.')invalid()
      }
      const v=Number(s.slice(start,i).replace(/[_٬]/g,''))
      if(!Number.isFinite(v))invalid()
      toks.push({t:'NUM',v,line,col:start+1}); continue;
    }
    const two=s.slice(i,i+2), three=s.slice(i,i+3);
    if(['===','!=='].includes(three)){toks.push({t:'OP',v:three.slice(0,2),line,col:start+1});i+=3;continue}
    if(['==','!=','<=','>=','&&','||','??','+=','-=','*=','/=','%=','=>','**'].includes(two)){
      toks.push({t:'OP',v:two,line,col:start+1});i+=2;continue;
    }
    if('+-*/%<>=!(),[]:.;?{}'.includes(c)){
      toks.push({t:'OP',v:c,line,col:start+1});i++;continue;
    }
    if(/[\w$\u0600-\u06FF]/.test(c)){
      while(i<s.length&&/[\w$\u0600-\u06FF]/.test(s[i]))i++;
      const w=s.slice(start,i);
      if(w==='true') toks.push({t:'BOOL',v:true,line,col:start+1});
      else if(w==='false') toks.push({t:'BOOL',v:false,line,col:start+1});
      else if(w==='null') toks.push({t:'NULL',v:null,line,col:start+1});
      else toks.push({t:'ID',v:w,line,col:start+1});
      continue;
    }
    throw tohiError('001',`رمز غير معروف: ${c}`,line,start+1);
  }
  toks.push({t:'EOF',v:'',line,col:i+1});
  return toks;
}

/* ---------- Expression Recursive-Descent Parser ---------- */
function parseExpr(src, line=1){
  const toks=lexExpr(src, line);
  let p=0;
  const peek=()=>toks[p];
  const next=()=>toks[p++];
  const match=(t,v)=>peek().t===t&&(v===undefined||peek().v===v)?(p++,true):false;
  const expect=(t,v)=>{const x=next();if(x.t!==t||(v!==undefined&&x.v!==v))throw tohiError('001',`متوقع '${v||t}' بدل '${x.v||'نهاية السطر'}'`,x.line,x.col);return x};

  function expr(){ return assign(); }
  function assign(){
    const left=ternary();
    if(peek().t==='OP'&&['=','+=','-=','*=','/=','%='].includes(peek().v)){
      const op=next().v;
      const right=assign();
      return {type:'Assign',op,left,right,line};
    }
    return left;
  }
  function ternary(){
    let c=or();
    while(match('OP','??')) c={type:'Bin',op:'??',left:c,right:or(),line};
    if(match('OP','?')){
      const a=expr();
      expect('OP',':');
      const b=expr();
      return {type:'Cond',test:c,conseq:a,alt:b,line};
    }
    return c;
  }
  function or(){
    let l=and();
    while(match('OP','||')) l={type:'Bin',op:'||',left:l,right:and(),line};
    return l;
  }
  function and(){
    let l=eq();
    while(match('OP','&&')) l={type:'Bin',op:'&&',left:l,right:eq(),line};
    return l;
  }
  function eq(){
    let l=rel();
    while(peek().t==='OP'&&(peek().v==='=='||peek().v==='!=')){
      const op=next().v; l={type:'Bin',op,left:l,right:rel(),line};
    }
    return l;
  }
  function rel(){
    let l=add();
    while(peek().t==='OP'&&['<','<=','>','>='].includes(peek().v)){
      const op=next().v; l={type:'Bin',op,left:l,right:add(),line};
    }
    return l;
  }
  function add(){
    let l=mul();
    while(peek().t==='OP'&&(peek().v==='+'||peek().v==='-')){
      const op=next().v; l={type:'Bin',op,left:l,right:mul(),line};
    }
    return l;
  }
  function mul(){
    let l=pow();
    while(peek().t==='OP'&&['*','/','%'].includes(peek().v)){
      const op=next().v; l={type:'Bin',op,left:l,right:pow(),line};
    }
    return l;
  }
  function pow(){
    let l=unary();
    if(match('OP','**')) l={type:'Bin',op:'**',left:l,right:pow(),line};
    return l;
  }
  function unary(){
    if(match('OP','-')) return {type:'Unary',op:'-',arg:unary(),line};
    if(match('OP','!')) return {type:'Unary',op:'!',arg:unary(),line};
    if(match('OP','+')) return unary();
    return postfix();
  }
  function postfix(){
    let node=primary();
    for(;;){
      if(match('OP','(')){
        const args=[];
        if(!match('OP',')')){
          do { args.push(expr()); } while(match('OP',',') && !(peek().t==='OP' && peek().v===')'));
          expect('OP',')');
        }
        node={type:'Call',callee:node,args,line};
      } else if(match('OP','[')){
        const idx=expr();
        expect('OP',']');
        node={type:'Index',obj:node,idx,line};
      } else if(match('OP','.')){
        const prop=next();
        if(prop.t!=='ID') throw tohiError('001','اسم خاصية غير صالح بعد النقطة',prop.line,prop.col);
        node={type:'Prop',obj:node,prop:prop.v,line};
      } else break;
    }
    return node;
  }
  function primary(){
    const x=peek();
    if(x.t==='NUM'||x.t==='STR'||x.t==='BOOL'||x.t==='NULL'){next();return {type:'Lit',val:x.v,line}}
    if(x.t==='ID'){
      next();
      if(peek().t==='OP'&&peek().v==='=>'){
        next();
        return {type:'Lambda',params:[x.v],body:expr(),line};
      }
      return {type:'Id',name:x.v,line};
    }
    if(match('OP','(')){
      if(peek().t==='OP'&&peek().v===')'&&toks[p+1]?.v==='=>'){
        p+=2; return {type:'Lambda',params:[],body:expr(),line};
      }
      // Check multi-param arrow (a, b) => expr
      let save=p, params=[], ok=true;
      while(toks[save]?.t==='ID'){
        params.push(toks[save].v); save++;
        if(toks[save]?.v===',') save++;
        else break;
      }
      if(ok&&toks[save]?.v===')'&&toks[save+1]?.v==='=>'){
        p=save+2; return {type:'Lambda',params,body:expr(),line};
      }
      const e=expr();
      expect('OP',')');
      return e;
    }
    if(match('OP','[')){
      const items=[];
      if(!match('OP',']')){
        do { items.push(expr()); } while(match('OP',',') && !(peek().t==='OP' && peek().v===']'));
        expect('OP',']');
      }
      return {type:'Array',items,line};
    }
    if(match('OP','{')){
      const pairs=[];
      if(!match('OP','}')){
        do {
          const k=next();
          if(k.t!=='ID'&&k.t!=='STR') throw tohiError('001','مفتاح غير صالح في الكائن',k.line,k.col);
          expect('OP',':');
          pairs.push([k.v,expr()]);
        } while(match('OP',',') && !(peek().t==='OP' && peek().v==='}'));
        expect('OP','}');
      }
      return {type:'Object',pairs,line};
    }
    throw tohiError('001',`تعبير غير مكتمل عند '${x.v||'نهاية السطر'}'`,x.line,x.col);
  }
  const ast=expr();
  if(peek().t!=='EOF') throw tohiError('001',`بقايا غير متوقعة: '${peek().v}'`,peek().line,peek().col);
  return ast;
}

// Habits carried over from other languages, answered with the TOHI# spelling.
const COMMAND_HINTS={FOR:'MARCH i FROM 1 TO 5 ... ENOUGH',WHILE:'AS LONG AS condition ... ENOUGH',PRINT:'SAY value',PRNT:'SAY value',SAI:'SAY value',ECHO:'SAY value',DEF:'TEACH name(x) ... ENOUGH',FUNCTION:'TEACH name(x) ... ENOUGH',RETURN:'GIVE ME BACK value',END:'ENOUGH',VAR:'LET name BE value',CONST:'SWEAR name IS value'}
function commandHint(text){
  const word=text.split(/[\s(]/)[0].toUpperCase()
  return Object.hasOwn(COMMAND_HINTS,word)?' · جرّب: '+COMMAND_HINTS[word]:''
}

function brokenExpression(text){
  let quote='',depth=0
  for(let i=0;i<text.length;i++){
    const c=text[i]
    if(quote){if(c==='\\')i++;else if(c===quote)quote=''}
    else if(c==='"'||c==='`'||(c==="'"&&!/[\w\u0600-\u06FF]/.test(text[i-1]||'')))quote=c
    else if('([{'.includes(c))depth++
    else if(')]}'.includes(c))depth--
  }
  if(quote&&/^["'`]/.test(text))return true
  return depth!==0&&(/^[([{]/.test(text)||/[\w\u0600-\u06FF][([]/.test(text))
}

function parseSmartValue(raw, line){
  const t=raw.trim();
  if(!t) return {type:'Lit',val:'',line};
  try{
    return parseExpr(t, line);
  }catch(error){
    // Bare sentences stay valid text, but a half-written string or expression is a mistake.
    if(brokenExpression(t)) throw error;
    return {type:'Lit',val:t,line,bare:true};
  }
}

/* =====================================================================
   STAGE 2: STATEMENT PARSER -> FULL PROGRAM AST
   ===================================================================== */
// A continuation starts only at an explicit opening delimiter or comma.
// Keep physical line offsets for diagnostics and ignore delimiters in strings.
function logicalRows(src){
  const lines=src.split('\n'), rows=[]
  const delta=part=>mapOutside(part,x=>x.replace(/[^()[\]{}]/g,'')).split(STR_RE)
    .reduce((n,s,i)=>i%2?n:n+[...s].reduce((k,c)=>k+('([{'.includes(c)?1:-1),0),0)
  for(let i=0;i<lines.length;i++){
    const raw=lines[i], line=i+1
    let trimmed=raw.trim()
    if(!trimmed||/^(NOTE\b|#|\/\/)/.test(trimmed)) continue
    if(/[([{,،]$/.test(trimmed)){
      let depth=delta(trimmed)
      if(depth>0){
        const parts=[trimmed]
        while(depth>0 && i+1<lines.length){
          const t=lines[++i].trim()
          if(!t||/^(NOTE\b|#|\/\/)/.test(t))continue
          depth+=delta(t)
          parts.push(t)
        }
        if(depth!==0)throw tohiError('001','Unbalanced delimiters · أقواس غير متوازنة',line)
        trimmed=parts.join(' ')
      }
    }
    rows.push({raw,trimmed,line,endLine:i+1})
  }
  return rows
}
function splitTopLines(src){
  const out=[];
  for(const {raw,trimmed,line,endLine} of logicalRows(src)){
    // Handle THEN chaining on single line
    let src1 = mapOutside(trimmed, s=>s.replace(/[٠-٩۰-۹]/g,d=>String(d.charCodeAt(0)&15)).replace(/،/g,',').replace(/٫/g,'.').replace(/×/g,'*').replace(/÷/g,'/').replace(/(^|\s)لو اذا(?=\s)/g,'$1ELSE IF').replace(/(^|\s)لو لا(?=\s|$)/g,'$1ELSE').replace(/ يلا /g,' THEN '));
    if(/^(IF|اذا) /.test(src1)) src1 = mapOutside(src1, s=>s.replace(/\s+(?=(?:ELSE|OTHERWISE)\b)/g,' THEN '));
    const parts = mapOutside(src1, s=>s.replace(/\s+THEN\s+/g,'\u0001')).split('\u0001')
      .flatMap(p=>{const e=p.trim().match(/^(ELSE FINE|ELSE|OTHERWISE) (?!IF )(.+)$/);return e?[e[1],e[2]]:[p]});
    const expanded=[];
    for(const part of parts){
      const p=part.trim();
      if(!p) continue;
      for(const decl of splitMultiDecl(p)){
        let q=decl.trim();
        const alias=arabicKeys.find(k=>q===k||q.startsWith(k+' '));
        if(alias){
          q=arabic[alias]+q.slice(alias.length);
          if(alias==='اكتب') q=mapOutside(q,p=>p.replace(' عند ',' AT '));
        }
        const ir=IRAQI.find(r=>r[0].test(q));
        if(ir) q=q.replace(ir[0],ir[1]);
        q=mapOutside(q, normalizeHumanExpr);
        const h=HUMAN_STMTS.find(r=>r[0].test(q));
        if(h) q=q.replace(h[0],h[1]);
        expanded.push({text:q,line});
      }
    }
    out.push({items:expanded,hasThen:parts.length>1,line,endLine,indent:raw.length-raw.trimStart().length});
  }
  return out;
}

const BLOCK_OPENERS=/^(IF YOU DARE|DO IT AGAIN|AS LONG AS|FOR EACH SOLDIER|FOR EACH CELL|MARCH|TEACH|MEMO TEACH|BLUEPRINT|SKILL|TRY YOUR LUCK|CHOOSE|EVERY|MEANWHILE|WHEN KEY|WHEN TAP|WHEN SIGNAL)\b(?!.*\) ?= )/;

function loadProgram(src,options){
  return linkProgram(src,parseUnit,options)
}
function parseProgram(src,options){
  return loadProgram(src,options).ast
}
function parseUnit(src){
  const groups=splitTopLines(src);
  const flat=[];
  let pend=null; // سطر IF المختصر ينتظر فروع ELSE
  const close=(n,line)=>{for(let k=0;k<n;k++) flat.push({text:'ENOUGH',line})};
  for(const g of groups){
    if(!g.items.length) continue;
    const first=g.items[0].text;
    if(pend){
      if(/^ELSE (IF YOU DARE|FINE)/.test(first)){ pend.els=true; pend.line=g.line; if(!g.hasThen) pend=null; }
      else { if(!(pend.els && first==='ENOUGH' && g.indent===pend.indent)) close(1,pend.line); else pend.own=true; pend=null; }
    }
    let opened=0;
    for(const it of g.items){
      flat.push(it);
      if(BLOCK_OPENERS.test(it.text) && !/^TEACH \S+ ?\([^()]*\) ?= /.test(it.text)) opened++;
      else if(/^ENOUGH$/.test(it.text)) opened--;
    }
    if(g.hasThen && opened>0){
      if(/^IF YOU DARE /.test(first)){ close(opened-1,g.line); pend={line:g.line,indent:g.indent}; }
      else close(opened,g.line);
    }
  }
  if(pend) close(1,pend.line);

  let idx=0;
  const peek=()=>flat[idx];
  const next=()=>flat[idx++];

  function parseBlock(stopRe){
    const body=[];
    while(idx<flat.length){
      const cur=peek();
      if(stopRe.test(cur.text)) break;
      body.push(parseStmt());
    }
    return body;
  }

  function splitArgs(str){
    const res=[]; let d=0, q='', start=0;
    for(let i=0;i<str.length;i++){
      const c=str[i];
      if(q){if(c==='\\')i++;else if(c===q)q=''}
      else if(c==='"'||c==="'")q=c;
      else if('([{'.includes(c))d++;
      else if(')]}'.includes(c))d--;
      else if(c===','&&!d){res.push(str.slice(start,i).trim());start=i+1}
    }
    const last=str.slice(start).trim();
    if(last) res.push(last);
    return res;
  }

  function parseStmt(){
    const {text:l, line}=next();
    let m;
    if(m=l.match(/^REMEMBER (\S+) IS (.+)$/))
      return {type:'Var',name:m[1],init:parseSmartValue(m[2],line),isConst:false,line};
    if(m=l.match(/^SWEAR (\S+) IS (.+)$/))
      return {type:'Var',name:m[1],init:parseSmartValue(m[2],line),isConst:true,line};
    if(m=l.match(/^NOW (.+?) IS (.+)$/))
      return {type:'AssignStmt',target:parseExpr(m[1],line),op:'=',value:parseSmartValue(m[2],line),line};
    if(m=l.match(/^SQUAD (\S+) IS ?(.*)$/))
      return {type:'Var',name:m[1],init:parseExpr('['+(m[2]||'')+']',line),isConst:false,line};
    if(m=l.match(/^RECORD (\S+) IS (.+)$/))
      return {type:'Var',name:m[1],init:parseExpr('{'+m[2]+'}',line),isConst:false,line};
    if(m=l.match(/^GRID (\S+) IS (.+?) BY (.+?)(?: WITH (.+))?$/))
      return {type:'Var',name:m[1],init:{type:'Call',callee:{type:'Id',name:'__GRID',line},args:[parseExpr(m[2],line),parseExpr(m[3],line),m[4]?parseSmartValue(m[4],line):{type:'Lit',val:0,line}],line},isConst:false,line};
    if(m=l.match(/^RECRUIT (.+) INTO (\S+)$/))
      return {type:'Expr',expr:{type:'Call',callee:{type:'Id',name:'__PUSH',line},args:[{type:'Id',name:m[2],line},parseSmartValue(m[1],line)],line},line};
    if(m=l.match(/^DISMISS (\S+)$/))
      return {type:'Expr',expr:{type:'Call',callee:{type:'Id',name:'__POP',line},args:[{type:'Id',name:m[1],line}],line},line};
    if(m=l.match(/^ROLL (\S+) FROM (.+) TO (.+)$/))
      return {type:'Var',name:m[1],init:{type:'Call',callee:{type:'Id',name:'__ROLL',line},args:[parseExpr(m[2],line),parseExpr(m[3],line)],line},isConst:false,line};
    if(m=l.match(/^(PROMOTE|DEMOTE) (\S+?)(?: BY (.+))?$/))
      return {type:'AssignStmt',target:parseExpr(m[2],line),op:m[1]==='PROMOTE'?'+=':'-=',value:parseExpr(m[3]||'1',line),line};
    if(m=l.match(/^SHUT UP AND PRINT (.+)$/))
      return {type:'Print',value:parseSmartValue(m[1],line),scream:false,line};
    if(m=l.match(/^SCREAM (.+)$/))
      return {type:'Print',value:parseSmartValue(m[1],line),scream:true,line};
    if(l==='STOP EATING MY RAM') return {type:'Clear',line};
    if(l==='WIPE CANVAS') return {type:'Expr',expr:{type:'Call',callee:{type:'Id',name:'__WIPE',line},args:[],line},line};
    if(m=l.match(/^SLEEP (.+)$/)) return {type:'Sleep',value:parseExpr(m[1],line),line};
    if(m=l.match(/^ASK (\S+) (.+)$/)) return {type:'Ask',name:m[1],prompt:parseSmartValue(m[2],line),line};
    if(m=l.match(/^WAIT UNTIL (.+)$/)) return {type:'While',test:{type:'Unary',op:'!',arg:parseExpr(m[1],line),line},body:[{type:'Sleep',value:{type:'Lit',val:0.05,line},line}],line};
    if(l==='RETREAT') return {type:'Break',line};
    if(l==='KEEP MARCHING') return {type:'Continue',line};
    if(m=l.match(/^GIVE ME BACK (.+)$/)) return {type:'Return',value:parseSmartValue(m[1],line),line};
    if(m=l.match(/^EXPLODE (.+)$/)) return {type:'Throw',value:parseSmartValue(m[1],line),line};
    // A closed interval over a binding. Reading an identifier twice has no side effects.
    if(m=l.match(/^(?:GUARD|احصر|خلي بحدود) ([\p{L}_][\p{L}\p{N}_]*) (?:IN|بين) (-?\d+(?:\.\d+)?|[\p{L}_][\p{L}\p{N}_]*)\s*\.\.\s*(-?\d+(?:\.\d+)?|[\p{L}_][\p{L}\p{N}_]*)$/u)){
      const [,name,lo,hi]=m
      const numeric=v=>/^-?\d/.test(v)
      const invalid=v=>numeric(v)&&(!Number.isFinite(+v)||Math.abs(+v)>Number.MAX_SAFE_INTEGER)
      if(invalid(lo)||invalid(hi)||(numeric(lo)&&numeric(hi)&&+lo>+hi))
        throw tohiError('001','Invalid range · نطاق غير صالح',line)
      return {type:'Assert',test:parseExpr(name+' >= '+lo+' && '+name+' <= '+hi,line),
        message:{type:'Lit',val:name+' outside '+lo+'..'+hi+' · خارج النطاق',line},line}
    }
    if(m=l.match(/^ASSERT (.+)$/)){
      const a=splitArgs(m[1])
      if(!a.length || a.length>2)throw tohiError('001','ASSERT condition, "message"',line)
      return {type:'Assert',test:parseExpr(a[0],line),message:a[1]?parseExpr(a[1],line):{type:'Lit',val:'Assertion failed · فشل التحقق',line},line}
    }
    if(m=l.match(/^INSPECT (.+) OTHERWISE (.+)$/))
      return {type:'If',test:{type:'Unary',op:'!',arg:parseExpr(m[1],line),line},conseq:[{type:'Throw',value:parseSmartValue(m[2],line),line}],alt:null,line};
    if(m=l.match(/^DO (?!IT AGAIN )(.+)$/)) return {type:'Expr',expr:parseExpr(m[1],line),line};

    /* Single-line function definition: TEACH f(x) = expr */
    if(m=l.match(/^(MEMO )?TEACH ([^\s(]+) ?\(([^()]*)\) ?= ?(.+)$/)){
      const params=m[3].split(',').map(x=>x.trim()).filter(Boolean);
      return {type:'FnDecl',name:m[2],params,memo:!!m[1],body:[{type:'Return',value:parseExpr(m[4],line),line}],line};
    }
    /* Block function definition */
    if(m=l.match(/^(MEMO )?TEACH ([^\s(]+) ?\(([^()]*)\)$/)){
      const params=m[3].split(',').map(x=>x.trim()).filter(Boolean);
      const body=parseBlock(/^ENOUGH$/);
      if(!peek()) throw tohiError('002','دالة TEACH مفتوحة بلا ENOUGH',line);
      next();
      return {type:'FnDecl',name:m[2],params,memo:!!m[1],body,line};
    }
    /* BLUEPRINT */
    if(m=l.match(/^BLUEPRINT ([^\s(]+) ?\(([^()]*)\)$/)){
      const fields=m[2].split(',').map(x=>x.trim()).filter(Boolean);
      const methods=[];
      while(idx<flat.length && !/^ENOUGH$/.test(peek().text)){
        const sk=next();
        const sm=sk.text.match(/^SKILL ([^\s(]+) ?\(([^()]*)\)$/);
        if(!sm) throw tohiError('002','داخل BLUEPRINT يُسمح بـ SKILL فقط',sk.line);
        const sbody=parseBlock(/^ENOUGH$/);
        if(!peek()) throw tohiError('002','SKILL مفتوح بلا ENOUGH',sk.line);
        next();
        methods.push({name:sm[1],params:sm[2].split(',').map(x=>x.trim()).filter(Boolean),body:sbody,line:sk.line});
      }
      if(!peek()) throw tohiError('002','BLUEPRINT مفتوح بلا ENOUGH',line);
      next();
      return {type:'Blueprint',name:m[1],fields,methods,line};
    }
    /* IF YOU DARE */
    if(m=l.match(/^IF YOU DARE (.+)$/)){
      const test=parseExpr(m[1],line);
      const conseq=parseBlock(/^(ELSE IF YOU DARE .+|ELSE FINE|ENOUGH)$/);
      const node={type:'If',test,conseq,alt:null,line};
      let tail=node;
      while(peek() && /^ELSE IF YOU DARE (.+)$/.test(peek().text)){
        const em=next();
        const em2=em.text.match(/^ELSE IF YOU DARE (.+)$/);
        const eb=parseBlock(/^(ELSE IF YOU DARE .+|ELSE FINE|ENOUGH)$/);
        const branch={type:'If',test:parseExpr(em2[1],em.line),conseq:eb,alt:null,line:em.line};
        tail.alt=[branch]; tail=branch;
      }
      if(peek() && /^ELSE FINE$/.test(peek().text)){
        next();
        tail.alt=parseBlock(/^ENOUGH$/);
      }
      if(!peek()||peek().text!=='ENOUGH') throw tohiError('002','شرط IF مفتوح بلا ENOUGH',line);
      next();
      return node;
    }
    /* CHOOSE / CASE */
    if(m=l.match(/^CHOOSE (.+)$/)){
      const expr=parseExpr(m[1],line);
      const cases=[]; let def=null;
      while(peek() && peek().text!=='ENOUGH'){
        const c=next();
        if(c.text==='CASE ELSE'){
          def=parseBlock(/^(CASE |CASE ELSE|ENOUGH)$/);
        } else if(c.text.startsWith('CASE ')){
          const vals=c.text.slice(5).split(',').map(v=>parseExpr(v.trim(),c.line));
          const body=parseBlock(/^(CASE |CASE ELSE|ENOUGH)$/);
          cases.push({vals,body,line:c.line});
        } else throw tohiError('002','متوقع CASE داخل CHOOSE',c.line);
      }
      if(!peek()) throw tohiError('002','CHOOSE مفتوح بلا ENOUGH',line);
      next();
      return {type:'Choose',expr,cases,def,line};
    }
    /* LOOPS */
    if(m=l.match(/^DO IT AGAIN (.+) TIMES$/)){
      const count=parseExpr(m[1],line);
      const body=parseBlock(/^ENOUGH$/);
      if(!peek()) throw tohiError('002','تكرار DO IT AGAIN مفتوح بلا ENOUGH',line);
      next();
      return {type:'Repeat',count,body,line};
    }
    if(m=l.match(/^AS LONG AS (.+)$/)){
      const test=parseExpr(m[1],line);
      const body=parseBlock(/^ENOUGH$/);
      if(!peek()) throw tohiError('002','حلقة AS LONG AS مفتوحة بلا ENOUGH',line);
      next();
      return {type:'While',test,body,line};
    }
    if(m=l.match(/^MARCH (\S+) FROM (.+?) TO (.+?)(?: STEP (.+))?$/)){
      const body=parseBlock(/^ENOUGH$/);
      if(!peek()) throw tohiError('002','حلقة MARCH مفتوحة بلا ENOUGH',line);
      next();
      return {type:'March',name:m[1],from:parseExpr(m[2],line),to:parseExpr(m[3],line),step:m[4]?parseExpr(m[4],line):null,body,line};
    }
    if(m=l.match(/^FOR EACH SOLDIER (\S+) IN (.+)$/)){
      const body=parseBlock(/^ENOUGH$/);
      if(!peek()) throw tohiError('002','حلقة FOR EACH مفتوحة بلا ENOUGH',line);
      next();
      return {type:'ForEach',name:m[1],list:parseExpr(m[2],line),body,line};
    }
    if(m=l.match(/^FOR EACH CELL (\S+?) ?, ?(\S+) IN (.+?) BY (.+)$/)){
      const body=parseBlock(/^ENOUGH$/);
      if(!peek()) throw tohiError('002','حلقة FOR EACH CELL مفتوحة بلا ENOUGH',line);
      next();
      return {type:'ForCell',r:m[1],c:m[2],rows:parseExpr(m[3],line),cols:parseExpr(m[4],line),body,line};
    }
    /* TRY / CATCH / FINALLY */
    if(l==='TRY YOUR LUCK'){
      const tryBody=parseBlock(/^(IF IT EXPLODES|NO MATTER WHAT|ENOUGH)$/);
      let errName=null, catchBody=null, finallyBody=null;
      if(peek() && (m=peek().text.match(/^IF IT EXPLODES (\S+)$/))){
        errName=m[1]; next();
        catchBody=parseBlock(/^(NO MATTER WHAT|ENOUGH)$/);
      }
      if(peek() && peek().text==='NO MATTER WHAT'){
        next();
        finallyBody=parseBlock(/^ENOUGH$/);
      }
      if(!peek()||peek().text!=='ENOUGH') throw tohiError('002','TRY مفتوح بلا ENOUGH',line);
      next();
      return {type:'Try',tryBody,errName,catchBody,finallyBody,line};
    }
    /* Events / Fibers */
    if(l==='EVERY FRAME'){
      const body=parseBlock(/^ENOUGH$/);
      if(!peek()) throw tohiError('002','EVERY FRAME مفتوح بلا ENOUGH',line);
      next();
      return {type:'Event',kind:'frame',arg:null,body,line};
    }
    if(m=l.match(/^EVERY (.+) SECONDS?$/)){
      const body=parseBlock(/^ENOUGH$/);
      if(!peek()) throw tohiError('002','EVERY مفتوح بلا ENOUGH',line);
      next();
      return {type:'Event',kind:'every',arg:parseExpr(m[1],line),body,line};
    }
    if(l==='MEANWHILE'){
      const body=parseBlock(/^ENOUGH$/);
      if(!peek()) throw tohiError('002','MEANWHILE مفتوح بلا ENOUGH',line);
      next();
      return {type:'Event',kind:'fiber',arg:null,body,line};
    }
    if(m=l.match(/^WHEN KEY (.+)$/)){
      const body=parseBlock(/^ENOUGH$/);
      if(!peek()) throw tohiError('002','WHEN KEY مفتوح بلا ENOUGH',line);
      next();
      return {type:'Event',kind:'key',arg:parseSmartValue(m[1],line),body,line};
    }
    if(m=l.match(/^WHEN TAP (\S+?) ?, ?(\S+)$/)){
      const body=parseBlock(/^ENOUGH$/);
      if(!peek()) throw tohiError('002','WHEN TAP مفتوح بلا ENOUGH',line);
      next();
      return {type:'Event',kind:'tap',arg:[m[1],m[2]],body,line};
    }
    if(m=l.match(/^WHEN SIGNAL ("[^"]*")$/)){
      const body=parseBlock(/^ENOUGH$/);
      if(!peek()) throw tohiError('002','WHEN SIGNAL مفتوح بلا ENOUGH',line);
      next();
      return {type:'Event',kind:'signal',arg:parseExpr(m[1],line),body,line};
    }
    if(m=l.match(/^WHEN SIGNAL ("[^"]*") WITH (\S+)$/)){
      const body=parseBlock(/^ENOUGH$/);
      if(!peek()) throw tohiError('002','WHEN SIGNAL مفتوح بلا ENOUGH',line);
      next();
      return {type:'Event',kind:'signal',arg:parseExpr(m[1],line),param:m[2],body,line};
    }
    /* High-level data commands */
    if(m=l.match(/^DRAFT (\S+) FROM (.+?) AS (\S+) WHERE (.+)$/))
      return {type:'Var',name:m[1],init:{type:'Call',callee:{type:'Id',name:'__FILTER',line},args:[parseExpr(m[2],line),{type:'Lambda',params:[m[3]],body:parseExpr(m[4],line),line}],line},isConst:false,line};
    if(m=l.match(/^DRILL (\S+) FROM (.+?) AS (\S+) TO (.+)$/))
      return {type:'Var',name:m[1],init:{type:'Call',callee:{type:'Id',name:'__MAP',line},args:[parseExpr(m[2],line),{type:'Lambda',params:[m[3]],body:parseExpr(m[4],line),line}],line},isConst:false,line};
    if(m=l.match(/^RANK (\S+) FROM (.+?) AS (\S+) BY (.+)$/))
      return {type:'Var',name:m[1],init:{type:'Call',callee:{type:'Id',name:'__SORTBY',line},args:[parseExpr(m[2],line),{type:'Lambda',params:[m[3]],body:parseExpr(m[4],line),line}],line},isConst:false,line};
    if(m=l.match(/^(BEST|WORST) (\S+) FROM (.+?) AS (\S+) BY (.+)$/))
      return {type:'Var',name:m[2],init:{type:'Call',callee:{type:'Id',name:m[1]==='BEST'?'__BEST':'__WORST',line},args:[parseExpr(m[3],line),{type:'Lambda',params:[m[4]],body:parseExpr(m[5],line),line}],line},isConst:false,line};
    if(m=l.match(/^OUTSMART (\S+) FOR (.+?) DEPTH (.+?) USING (\S+?) ?, ?(\S+?) ?, ?(\S+)$/))
      return {type:'Var',name:m[1],init:{type:'Call',callee:{type:'Id',name:'__MIND',line},args:[parseExpr(m[2],line),{type:'Id',name:m[4],line},{type:'Id',name:m[5],line},{type:'Id',name:m[6],line},parseExpr(m[3],line)],line},isConst:false,line};

    /* Built-in game / graphics / UI shortcuts mapped to VM native intrinsics */
    const native=(fn,args)=>({type:'Expr',expr:{type:'Call',callee:{type:'Id',name:fn,line},args,line},line});
    if(m=l.match(/^DEPLOY (.+) TROOPS AS (\S+)$/)) return {type:'Var',name:m[2],init:{type:'Call',callee:{type:'Id',name:'__ARMY',line},args:[parseExpr(m[1],line)],line},isConst:false,line};
    if(m=l.match(/^BIRTH (\S+)(?: ("[^"]*"))?$/)) return {type:'Var',name:m[1],init:{type:'Call',callee:{type:'Id',name:'__DOT',line},args:m[2]?[parseExpr(m[2],line)]:[],line},isConst:false,line};
    if(m=l.match(/^(CHARGE|PARADE|YEET|KABOOM) (\S+)$/)) return native('__'+m[1],[parseExpr(m[2],line)]);
    if(m=l.match(/^SMOKE SCREEN(?: (.+))?$/)) return native('__SMOKE',m[1]?[parseExpr(m[1],line)]:[]);
    if(m=l.match(/^OBEY MY ARROWS (\S+)(?: AT (.+))?$/)) return native('__OBEY',m[2]?[parseExpr(m[1],line),parseExpr(m[2],line)]:[parseExpr(m[1],line)]);
    if(m=l.match(/^HUNT (\S+) (\S+)(?: AT (.+))?$/)) return native('__HUNT',m[3]?[parseExpr(m[1],line),parseExpr(m[2],line),parseExpr(m[3],line)]:[parseExpr(m[1],line),parseExpr(m[2],line)]);
    if(m=l.match(/^DANCE MONKEY (\S+)$/)) return native('__DANCE',[parseExpr(m[1],line)]);
    if(l==='PANIC') return native('__PANIC',[]);
    if(l==='CEASE FIRE') return native('__CEASE',[]);
    if(m=l.match(/^BRAG (.+)$/)) return native('__BRAG',[parseSmartValue(m[1],line)]);
    if(m=l.match(/^GAME OVER BABY (.+)$/)) return native('__OVER',[parseSmartValue(m[1],line)]);
    if(l!=='CANVAS FULL'&&l!=='GLOW OFF'){
      const key=shapeKeys.find(k=>l===k||l.startsWith(k+' '));
      if(key){
        const values=splitArgs(l.slice(key.length).trim()),[min,max=min]=shapes[key];
        if(values.length<min||values.length>max||values.includes('')||l.endsWith(','))
          throw tohiError('014',key+' يحتاج إلى '+min+(max===min?'':' حتى '+max)+' من القيم المفصولة بفواصل',line);
        return native('__'+key.replace('DRAW ','').replaceAll(' ','_'),values.map(x=>parseExpr(x,line)));
      }
    }
    if(m=l.match(/^CANVAS FULL$/)) return native('__FULL',[]);
    if(m=l.match(/^CANVAS (.+)$/)) return native('__CANVAS',splitArgs(m[1]).map(x=>parseExpr(x,line)));
    if(m=l.match(/^INK (.+)$/)) return native('__INK',splitArgs(m[1]).map(x=>parseExpr(x,line)));
    if(l==='GLOW OFF') return native('__GLOW',[]);
    if(m=l.match(/^GLOW (.+)$/)) return native('__GLOW',splitArgs(m[1]).map(x=>parseExpr(x,line)));
    if(m=l.match(/^DRAW BOX (.+)$/)) return native('__BOX',splitArgs(m[1]).map(x=>parseExpr(x,line)));
    if(m=l.match(/^DRAW CIRCLE (.+)$/)) return native('__CIRCLE',splitArgs(m[1]).map(x=>parseExpr(x,line)));
    if(m=l.match(/^DRAW LINE (.+)$/)) return native('__LINE',splitArgs(m[1]).map(x=>parseExpr(x,line)));
    if(m=l.match(/^WRITE (.+) AT (.+)$/)) return native('__TEXT',[parseSmartValue(m[1],line),...splitArgs(m[2]).map(x=>parseExpr(x,line))]);
    if(m=l.match(/^BEEP (.+)$/)) return native('__BEEP',splitArgs(m[1]).map(x=>parseExpr(x,line)));
    if(m=l.match(/^MAKE (TITLE|TEXT) (.+)$/)) return native('__MAKE',[ {type:'Lit',val:m[1]==='TITLE'?'h1':'p',line}, parseSmartValue(m[2],line) ]);
    if(m=l.match(/^MAKE BUTTON (.+) DOES (\S+)$/)) return native('__BUTTON',[parseSmartValue(m[1],line),{type:'Id',name:m[2],line}]);
    if(m=l.match(/^PAINT (BACKGROUND|TEXT) (.+)$/)) return native('__PAINT',[{type:'Lit',val:m[1],line},parseSmartValue(m[2],line)]);
    if(m=l.match(/^STYLE ("[^"]*") ("[^"]*")$/)) return native('__STYLE',[parseExpr(m[1],line),parseExpr(m[2],line)]);
    if(m=l.match(/^SEND SIGNAL ("[^"]*")$/)) return native('__SIGNAL',[parseExpr(m[1],line)]);
    if(m=l.match(/^SEND SIGNAL ("[^"]*") WITH (.+)$/)) return native('__SIGNAL',[parseExpr(m[1],line),parseSmartValue(m[2],line)]);
    if(m=l.match(/^SAVE (.+) AS (.+)$/)) return native('__SAVE',[parseSmartValue(m[2],line),parseExpr(m[1],line)]);
    /* === TOHI# 11: Creative UI / App / Animation / Game Engine === */
    if(m=l.match(/^SPRITE (\S+) AT (.+?) SIZE (.+?) COLOR (.+)$/)){
      const pos=splitArgs(m[2]).map(x=>parseExpr(x,line));
      const sz=splitArgs(m[3]).map(x=>parseExpr(x,line));
      return {type:'Var',name:m[1],init:{type:'Call',callee:{type:'Id',name:'__SPRITE',line},args:[pos[0],pos[1],sz[0],sz[1]||sz[0],parseSmartValue(m[4],line)],line},isConst:false,line};
    }
    if(m=l.match(/^TWEEN (\S+) (\S+) TO (.+?) IN (.+?)(?: EASE (\S+))?$/))
      return native('__TWEEN',[parseExpr(m[1],line),{type:'Lit',val:m[2],line},parseExpr(m[3],line),parseExpr(m[4],line),{type:'Lit',val:(m[5]||'EASE').toUpperCase(),line}]);
    if(m=l.match(/^PARTICLES (.+?) COUNT (.+?) COLOR (.+)$/)){
      const xy=splitArgs(m[1]).map(x=>parseExpr(x,line));
      return native('__PARTICLES',[xy[0],xy[1],parseExpr(m[2],line),parseSmartValue(m[3],line)]);
    }
    if(m=l.match(/^(?:DRAW IMAGE|ارسم صورة) (.+?) (?:AT|عند) (.+)$/)){
      const args=splitArgs(m[2]).map(x=>parseExpr(x,line))
      if(![2,4,8].includes(args.length))throw tohiError('asset','Image needs x,y and optional w,h then crop x,y,w,h',line)
      return native('__IMAGE',[parseExpr(m[1],line),...args])
    }
    if(m=l.match(/^(?:PLAY AUDIO|شغل صوت) (.+)$/))return native('__AUDIO',[parseExpr(m[1],line)])
    if(m=l.match(/^SOUND (.+)$/)) return native('__SOUND',[parseSmartValue(m[1],line)]);
    if(m=l.match(/^CAMERA (.+)$/)) return native('__CAMERA',splitArgs(m[1]).map(x=>parseExpr(x,line)));
    if(l==='RESET CAMERA') return native('__RESET_CAM',[]);
    if(m=l.match(/^APPLY GRAVITY (\S+) (.+)$/)) return native('__GRAVITY',[parseExpr(m[1],line),parseExpr(m[2],line)]);
    if(m=l.match(/^MOVE_OBJ (\S+)$/)) return native('__MOVE_OBJ',[parseExpr(m[1],line)]);
    if(m=l.match(/^BOUNCE (\S+)$/)) return native('__BOUNCE',[parseExpr(m[1],line)]);
    if(m=l.match(/^UI CARD (.+?) BODY (.+)$/)) return native('__CARD',[parseSmartValue(m[1],line),parseSmartValue(m[2],line)]);
    if(m=l.match(/^UI CARD (.+)$/)){ const parts=splitArgs(m[1]); if(parts.length>=2) return native('__CARD',[parseSmartValue(parts[0],line),parseSmartValue(parts.slice(1).join(', '),line)]); }
    if(m=l.match(/^UI BADGE (.+?) COLOR (.+)$/)) return native('__BADGE',[parseSmartValue(m[1],line),parseSmartValue(m[2],line)]);
    if(m=l.match(/^UI PROGRESS (.+?) OF (.+)$/)) return native('__PROGRESS',[parseExpr(m[1],line),parseExpr(m[2],line)]);
    if(m=l.match(/^UI INPUT (\S+) PLACEHOLDER (.+)$/)) return native('__INPUT',[{type:'Lit',val:m[1],line},parseSmartValue(m[2],line)]);
    if(m=l.match(/^UI SLIDER (\S+) FROM (.+?) TO (.+?) VALUE (.+)$/)) return native('__SLIDER',[{type:'Lit',val:m[1],line},parseExpr(m[2],line),parseExpr(m[3],line),parseExpr(m[4],line)]);
    if(m=l.match(/^UI TOGGLE (\S+) LABEL (.+?) VALUE (.+)$/)) return native('__TOGGLE',[{type:'Lit',val:m[1],line},parseSmartValue(m[2],line),parseExpr(m[3],line)]);
    if(m=l.match(/^UI ROW (.+)$/)) return native('__ROW',splitArgs(m[1]).map(x=>parseSmartValue(x,line)));
    if(m=l.match(/^UI CLEAR$/)) return native('__CLEAR_UI',[]);
    if(m=l.match(/^DELETE SAVE (.+)$/)) return native('__DEL_SAVE',[parseSmartValue(m[1],line)]);
    if(m=l.match(/^DRAW ROUND BOX (.+)$/)) return native('__RBOX',splitArgs(m[1]).map(x=>parseExpr(x,line)));
    if(m=l.match(/^DRAW RING (.+)$/)) return native('__RING',splitArgs(m[1]).map(x=>parseExpr(x,line)));
    if(m=l.match(/^LOAD (\S+) FROM (.+) OTHERWISE (.+)$/)) return {type:'Var',name:m[1],init:{type:'Call',callee:{type:'Id',name:'__LOAD',line},args:[parseSmartValue(m[2],line),parseSmartValue(m[3],line)],line},isConst:false,line};
    if(l==='STAGE 3D') return native('__STAGE3D',[]);
    if(m=l.match(/^SPAWN (\S+) AS (\S+?)(?: COLOR ("[^"]*"|\S+))?(?: AT (.+))?$/)){
      const args=[{type:'Lit',val:m[1],line}, m[3]?parseExpr(m[3],line):{type:'Lit',val:'#88cc66',line}];
      if(m[4]) args.push(...splitArgs(m[4]).map(x=>parseExpr(x,line)));
      return {type:'Var',name:m[2],init:{type:'Call',callee:{type:'Id',name:'__SPAWN3D',line},args,line},isConst:false,line};
    }

    if(l==='ENOUGH'||l==='ELSE FINE'||/^ELSE IF\b/.test(l)||l==='NO MATTER WHAT'||/^IF IT EXPLODES/.test(l))
      throw tohiError('002','إغلاق أو فرع بلوك في غير مكانه: '+l,line);

    /* Direct assignment statement: x = expr, x += expr, board[i] = "X" */
    if(l.includes('=') && /^[\p{L}_$]/u.test(l)){
      // Let the expression parser balance nested, computed indices.
      const e=parseExpr(l,line);
      if(e.type==='Assign')return {type:'Expr',expr:e,line};
    }

    if(/^[\p{L}_][\p{L}\p{N}_]*\s*\(.*\)$/u.test(l)){
      const expr=parseExpr(l,line)
      if(expr.type==='Call')return {type:'Expr',expr,line}
    }
    throw tohiError('001','أمر غير معروف: '+l+commandHint(l),line);
  }

  const body=[];
  while(idx<flat.length) body.push(parseStmt());
  return {type:'Program',body};
}

/* =====================================================================
   STAGE 3: AST OPTIMIZER (Constant Folding + Dead Code Elimination)
   ===================================================================== */
function optimizeAST(ast){
  const stats = { folded: 0, dead: 0, superinst: 0, rawOps: 0, optOps: 0 };

  function foldExpr(node){
    if(!node||typeof node!=='object') return node;
    if(node.type==='Unary'){
      node.arg=foldExpr(node.arg);
      if(node.arg.type==='Lit'){
        stats.folded++;
        return {type:'Lit',val:node.op==='-'?-node.arg.val:!node.arg.val,line:node.line};
      }
    } else if(node.type==='Bin'){
      node.left=foldExpr(node.left);
      node.right=foldExpr(node.right);
      if(node.left.type==='Lit'&&node.right.type==='Lit'){
        const a=node.left.val, b=node.right.val;
        let v, ok=true;
        switch(node.op){
          case '+': v=a+b; break;
          case '-': v=a-b; break;
          case '*': v=a*b; break;
          case '/': v=b===0?(ok=false):a/b; break;
          case '%': v=b===0?(ok=false):a%b; break;
          case '**': v=Math.pow(a,b); break;
          case '==': v=a===b; break;
          case '!=': v=a!==b; break;
          case '<': v=a<b; break;
          case '<=': v=a<=b; break;
          case '>': v=a>b; break;
          case '>=': v=a>=b; break;
          case '&&': v=a&&b; break;
          case '||': v=a||b; break;
          case '??': v=a??b; break;
          default: ok=false;
        }
        if(ok){ stats.folded++; return {type:'Lit',val:v,line:node.line}; }
      }
    } else if(node.type==='Cond'){
      node.test=foldExpr(node.test);
      node.conseq=foldExpr(node.conseq);
      node.alt=foldExpr(node.alt);
      if(node.test.type==='Lit'){
        stats.folded++;
        return node.test.val ? node.conseq : node.alt;
      }
    } else if(node.type==='Call'){
      node.callee=foldExpr(node.callee);
      node.args=node.args.map(foldExpr);
    } else if(node.type==='Array'){
      node.items=node.items.map(foldExpr);
    } else if(node.type==='Object'){
      node.pairs=node.pairs.map(([k,v])=>[k,foldExpr(v)]);
    } else if(node.type==='Index'){
      node.obj=foldExpr(node.obj); node.idx=foldExpr(node.idx);
    } else if(node.type==='Prop'){
      node.obj=foldExpr(node.obj);
    } else if(node.type==='Assign'){
      node.left=foldExpr(node.left); node.right=foldExpr(node.right);
    } else if(node.type==='Lambda'){
      node.body=foldExpr(node.body);
    }
    return node;
  }

  function foldStmts(stmts){
    const out=[];
    for(const s of stmts){
      if(s.type==='Var') s.init=foldExpr(s.init);
      else if(s.type==='AssignStmt'){ s.target=foldExpr(s.target); s.value=foldExpr(s.value); }
      else if(s.type==='Print'||s.type==='Sleep'||s.type==='Return'||s.type==='Throw') s.value=foldExpr(s.value);
      else if(s.type==='Expr') s.expr=foldExpr(s.expr);
      else if(s.type==='Assert'){ s.test=foldExpr(s.test); s.message=foldExpr(s.message); }
      else if(s.type==='If'){
        s.test=foldExpr(s.test);
        s.conseq=foldStmts(s.conseq);
        if(s.alt) s.alt=foldStmts(s.alt);
        if(s.test.type==='Lit'){
          stats.dead++;
          const kept = s.test.val ? s.conseq : (s.alt||[]);
          out.push(...kept);
          continue;
        }
      } else if(s.type==='While'){
        s.test=foldExpr(s.test); s.body=foldStmts(s.body);
        if(s.test.type==='Lit'&&!s.test.val){ stats.dead++; continue; }
      } else if(s.type==='Repeat'){ s.count=foldExpr(s.count); s.body=foldStmts(s.body); }
      else if(s.type==='March'){ s.from=foldExpr(s.from); s.to=foldExpr(s.to); if(s.step)s.step=foldExpr(s.step); s.body=foldStmts(s.body); }
      else if(s.type==='ForEach'){ s.list=foldExpr(s.list); s.body=foldStmts(s.body); }
      else if(s.type==='ForCell'){ s.rows=foldExpr(s.rows); s.cols=foldExpr(s.cols); s.body=foldStmts(s.body); }
      else if(s.type==='FnDecl'){ s.body=foldStmts(s.body); }
      else if(s.type==='Blueprint'){ for(const m of s.methods) m.body=foldStmts(m.body); }
      else if(s.type==='Try'){ s.tryBody=foldStmts(s.tryBody); if(s.catchBody)s.catchBody=foldStmts(s.catchBody); if(s.finallyBody)s.finallyBody=foldStmts(s.finallyBody); }
      else if(s.type==='Event'){ s.body=foldStmts(s.body); }
      out.push(s);
      if(s.type==='Return'||s.type==='Break'||s.type==='Continue'||s.type==='Throw'){
        const skipped = stmts.length - out.length;
        if(skipped>0) stats.dead += skipped;
        break;
      }
    }
    return out;
  }

  ast.body = foldStmts(ast.body);
  return { ast, stats };
}

/* =====================================================================
   STAGE 4: BYTECODE COMPILER + PEEPHOLE SUPERINSTRUCTION PASS
   Emits numeric bytecode chunks + tail-call markers
   ===================================================================== */
function compileBytecode(programAst){
  const { ast, stats } = optimizeAST(programAst);
  const functions = [];
  let fnSeq = 0;

  // Compiler-only state. Bytecode stores compact relative capture descriptors,
  // never the owning AST, environment objects, or host closures.
  const parents=new Map(), pools=new Map(), loops=new Map(), negativeZero=Symbol();
  function makeChunk(name, params=[], memo=false, parent=null){
    const chunk={id:fnSeq++,name,params,memo,locals:[...params],captures:[],code:[],consts:[],lines:[],tcoCalls:0};
    if(parent?.file)chunk.file=parent.file;
    parents.set(chunk,parent);
    pools.set(chunk,new Map());
    loops.set(chunk,[]);
    return chunk;
  }

  function addConst(ch,v){
    const pool=pools.get(ch), key=Object.is(v,-0)?negativeZero:v;
    if(pool.has(key))return pool.get(key);
    const slot=ch.consts.push(v)-1;
    pool.set(key,slot);
    return slot;
  }

  // A capture points either to a slot in the immediate parent's local frame
  // or to a binding the parent has already captured from a more distant frame.
  function captureSlot(ch,name){
    const parent=parents.get(ch);
    if(!parent || parent.id===0)return -1;
    const local=localSlot(parent,name);
    const kind=local===-1?1:0;
    const index=kind?captureSlot(parent,name):local;
    if(index===-1)return -1;
    const found=ch.captures.findIndex(([k,i])=>k===kind&&i===index);
    return found<0?ch.captures.push([kind,index])-1:found;
  }
  function binding(ch,name,write,line){
    const s=localSlot(ch,name);
    if(ch.id!==0 && s!==-1)return emit(ch,write?OP.STORE_L:OP.LOAD_L,s,0,line);
    const capture=captureSlot(ch,name);
    if(capture!==-1)return emit(ch,write?OP.STORE_CAPTURE:OP.LOAD_CAPTURE,capture,0,line);
    return emit(ch,write?OP.STORE_G:OP.LOAD_G,addConst(ch,name),0,line);
  }

  function emit(ch, op, a=0, b=0, line=0){
    ch.code.push([op, a, b]);
    ch.lines.push(line);
    return ch.code.length-1;
  }

  function localSlot(ch, name){
    return ch.locals.indexOf(name);
  }
  function allocLocal(ch, name){
    let s=ch.locals.indexOf(name);
    if(s===-1){ s=ch.locals.length; ch.locals.push(name); }
    return s;
  }

  const root = makeChunk('<main>', [], false);
  const isGlobal = ch => ch.id===0;
  let tempCounter = 0;
  const fresh = () => '__t'+(tempCounter++);

  function compileExpr(ch, node, isTail=false){
    const line=node.line||0;
    switch(node.type){
      case 'Lit':
        emit(ch, OP.CONST, addConst(ch,node.val), 0, line);
        break;
      case 'Id': binding(ch,node.name,false,line); break;
      case 'Unary':
        compileExpr(ch, node.arg);
        emit(ch, node.op==='-'?OP.NEG:OP.NOT, 0, 0, line);
        break;
      case 'Bin': {
        if(node.op==='&&'){
          compileExpr(ch, node.left);
          const j=emit(ch, OP.JMP_F, 0, 0, line);
          emit(ch, OP.POP, 0, 0, line);
          compileExpr(ch, node.right);
          ch.code[j][1]=ch.code.length;
          break;
        }
        if(node.op==='||'||node.op==='??'){
          compileExpr(ch, node.left);
          const j=emit(ch, node.op==='??'?OP.JMP_PRESENT:OP.JMP_T, 0, 0, line);
          emit(ch, OP.POP, 0, 0, line);
          compileExpr(ch, node.right);
          ch.code[j][1]=ch.code.length;
          break;
        }
        compileExpr(ch, node.left);
        compileExpr(ch, node.right);
        const map={'+':OP.ADD,'-':OP.SUB,'*':OP.MUL,'/':OP.DIV,'%':OP.MOD,'**':OP.POW,'==':OP.EQ,'!=':OP.NEQ,'<':OP.LT,'<=':OP.LTE,'>':OP.GT,'>=':OP.GTE};
        emit(ch, map[node.op], 0, 0, line);
        break;
      }
      case 'Cond': {
        compileExpr(ch, node.test);
        const jf=emit(ch, OP.POP_JMP_F, 0, 0, line);
        compileExpr(ch, node.conseq, isTail);
        const je=emit(ch, OP.JMP, 0, 0, line);
        ch.code[jf][1]=ch.code.length;
        compileExpr(ch, node.alt, isTail);
        ch.code[je][1]=ch.code.length;
        break;
      }
      case 'Array':
        for(const it of node.items) compileExpr(ch, it);
        emit(ch, OP.MAKE_ARR, node.items.length, 0, line);
        break;
      case 'Object':
        for(const [k,v] of node.pairs){
          emit(ch, OP.CONST, addConst(ch,k), 0, line);
          compileExpr(ch, v);
        }
        emit(ch, OP.MAKE_OBJ, node.pairs.length, 0, line);
        break;
      case 'Index':
        compileExpr(ch, node.obj);
        compileExpr(ch, node.idx);
        emit(ch, OP.GET_IDX, 0, 0, line);
        break;
      case 'Prop':
        compileExpr(ch, node.obj);
        emit(ch, OP.GET_PROP, addConst(ch,node.prop), 0, line);
        break;
      case 'Lambda': {
        const lch=makeChunk('<lambda>', node.params, false,ch);
        compileExpr(lch, node.body, true);
        emit(lch, OP.RET, 0, 0, line);
        peephole(lch, stats);
        functions.push(lch);
        emit(ch, OP.MAKE_FN, lch.id, 0, line);
        break;
      }
      case 'Assign': {
        compileStoreExpr(ch, node.left, node.op, node.right, true, line);
        break;
      }
      case 'Call': {
        // Tail-Call Optimization: direct recursive or general call in tail position!
        if(isTail && !isGlobal(ch) && !ch.memo && node.callee.type==='Id'){
          for(const a of node.args) compileExpr(ch, a);
          compileExpr(ch, node.callee);
          emit(ch, OP.TAIL_CALL, node.args.length, 0, line);
          ch.tcoCalls++;
        } else {
          for(const a of node.args) compileExpr(ch, a);
          compileExpr(ch, node.callee);
          emit(ch, OP.CALL, node.args.length, 0, line);
        }
        break;
      }
    }
  }

  function compileStoreExpr(ch, target, op, valNode, keepOnStack, line){
    const binOp = op==='='?null:{'+=':OP.ADD,'-=':OP.SUB,'*=':OP.MUL,'/=':OP.DIV,'%=':OP.MOD}[op];
    if(target.type==='Id'){
      if(binOp){
        binding(ch,target.name,false,line);
        compileExpr(ch, valNode);
        emit(ch, binOp, 0, 0, line);
      } else {
        compileExpr(ch, valNode);
      }
      if(keepOnStack) emit(ch, OP.DUP, 0, 0, line);
      binding(ch,target.name,true,line);
    } else if(target.type==='Index'){
      compileExpr(ch, target.obj);
      compileExpr(ch, target.idx);
      if(binOp){
        // Preserve the evaluated lvalue. Both the index and the base may
        // have side effects, so an update must evaluate them only once.
        emit(ch, OP.DUP2, 0, 0, line);
        emit(ch, OP.GET_IDX, 0, 0, line);
        compileExpr(ch, valNode);
        emit(ch, binOp, 0, 0, line);
      } else compileExpr(ch, valNode);
      emit(ch, OP.SET_IDX, keepOnStack?1:0, 0, line);
    } else if(target.type==='Prop'){
      compileExpr(ch, target.obj);
      if(binOp){
        emit(ch, OP.DUP, 0, 0, line);
        emit(ch, OP.GET_PROP, addConst(ch,target.prop), 0, line);
        compileExpr(ch, valNode);
        emit(ch, binOp, 0, 0, line);
      } else compileExpr(ch, valNode);
      emit(ch, OP.SET_PROP, addConst(ch,target.prop), keepOnStack?1:0, line);
    } else throw tohiError('001','Invalid assignment target · الطرف الأيسر لا يقبل الإسناد',line);
  }

  function compileStmt(ch, s){
    const loopStack=loops.get(ch);
    const line=s.line||0;
    switch(s.type){
      case 'Var': {
        compileExpr(ch, s.init);
        if(!isGlobal(ch)){
          const slot=allocLocal(ch,s.name);
          emit(ch, OP.STORE_L, slot, 0, line);
        } else {
          emit(ch, s.isConst?OP.DEF_CONST:OP.STORE_G, addConst(ch,s.name), 0, line);
        }
        break;
      }
      case 'AssignStmt':
        compileStoreExpr(ch, s.target, s.op, s.value, false, line);
        break;
      case 'Expr':
        compileExpr(ch, s.expr);
        emit(ch, OP.POP, 0, 0, line);
        break;
      case 'Print':
        compileExpr(ch, s.value);
        emit(ch, s.scream?OP.SCREAM:OP.PRINT, 0, 0, line);
        break;
      case 'Clear':
        emit(ch, OP.CLEAR, 0, 0, line);
        break;
      case 'Sleep':
        compileExpr(ch, s.value);
        emit(ch, OP.SLEEP, 0, 0, line);
        break;
      case 'Ask':
        compileExpr(ch, s.prompt);
        emit(ch, OP.ASK, 0, 0, line);
        if(!isGlobal(ch)) emit(ch, OP.STORE_L, allocLocal(ch,s.name), 0, line);
        else emit(ch, OP.STORE_G, addConst(ch,s.name), 0, line);
        break;
      case 'Return':
        if(s.value && s.value.type==='Call' && !isGlobal(ch) && !ch.memo && s.value.callee.type==='Id'){
          compileExpr(ch, s.value, true);
        } else {
          compileExpr(ch, s.value, true);
        }
        emit(ch, OP.RET, 0, 0, line);
        break;
      case 'Assert': {
        compileExpr(ch,s.test);
        const ok=emit(ch,OP.JMP_T,0,0,line);
        emit(ch,OP.POP,0,0,line);
        compileExpr(ch,s.message);
        emit(ch,OP.THROW,0,0,line);
        ch.code[ok][1]=ch.code.length;
        emit(ch,OP.POP,0,0,line);
        break;
      }
      case 'Throw':
        compileExpr(ch, s.value);
        emit(ch, OP.THROW, 0, 0, line);
        break;
      case 'If': {
        // Unlike short-circuit expressions a branch consumes its condition
        // on both paths. A second POP would eat the caller's operands.
        compileExpr(ch, s.test);
        const jf=emit(ch, OP.POP_JMP_F, 0, 0, line);
        for(const st of s.conseq) compileStmt(ch, st);
        if(s.alt){
          const je=emit(ch, OP.JMP, 0, 0, line);
          ch.code[jf][1]=ch.code.length;
          for(const st of s.alt) compileStmt(ch, st);
          ch.code[je][1]=ch.code.length;
        } else ch.code[jf][1]=ch.code.length;
        break;
      }
      case 'Choose': {
        const tmp=fresh();
        compileExpr(ch, s.expr);
        const store=(nm,v)=>{
          if(!isGlobal(ch)) emit(ch, OP.STORE_L, allocLocal(ch,nm), 0, line);
          else emit(ch, OP.STORE_G, addConst(ch,nm), 0, line);
        };
        const load=(nm)=>{
          if(!isGlobal(ch)) emit(ch, OP.LOAD_L, localSlot(ch,nm), 0, line);
          else emit(ch, OP.LOAD_G, addConst(ch,nm), 0, line);
        };
        store(tmp);
        const exits=[];
        for(const c of s.cases){
          const hits=[];
          for(const v of c.vals){
            load(tmp); compileExpr(ch, v); emit(ch, OP.EQ, 0, 0, line);
            hits.push(emit(ch, OP.JMP_T, 0, 0, line));
            emit(ch, OP.POP, 0, 0, line);
          }
          const skip=emit(ch, OP.JMP, 0, 0, line);
          const bodyStart=ch.code.length;
          for(const h of hits) ch.code[h][1]=bodyStart;
          emit(ch, OP.POP, 0, 0, line);
          for(const st of c.body) compileStmt(ch, st);
          exits.push(emit(ch, OP.JMP, 0, 0, line));
          ch.code[skip][1]=ch.code.length;
        }
        if(s.def) for(const st of s.def) compileStmt(ch, st);
        for(const e of exits) ch.code[e][1]=ch.code.length;
        break;
      }
      case 'While': {
        const start=ch.code.length;
        const ctx={breaks:[],continues:[]};
        loopStack.push(ctx);
        compileExpr(ch, s.test);
        const jf=emit(ch, OP.POP_JMP_F, 0, 0, line);
        for(const st of s.body) compileStmt(ch, st);
        const contPos=ch.code.length;
        for(const c of ctx.continues) ch.code[c][1]=start;
        emit(ch, OP.JMP, start, 0, line);
        ch.code[jf][1]=ch.code.length;
        for(const b of ctx.breaks) ch.code[b][1]=ch.code.length;
        loopStack.pop();
        break;
      }
      case 'Repeat': {
        const iName=fresh(), nName=fresh();
        compileExpr(ch, s.count);
        const nStore=()=>isGlobal(ch)?emit(ch,OP.STORE_G,addConst(ch,nName),0,line):emit(ch,OP.STORE_L,allocLocal(ch,nName),0,line);
        const iStore=()=>isGlobal(ch)?emit(ch,OP.STORE_G,addConst(ch,iName),0,line):emit(ch,OP.STORE_L,allocLocal(ch,iName),0,line);
        const nLoad=()=>isGlobal(ch)?emit(ch,OP.LOAD_G,addConst(ch,nName),0,line):emit(ch,OP.LOAD_L,localSlot(ch,nName),0,line);
        const iLoad=()=>isGlobal(ch)?emit(ch,OP.LOAD_G,addConst(ch,iName),0,line):emit(ch,OP.LOAD_L,localSlot(ch,iName),0,line);
        nStore();
        emit(ch, OP.CONST, addConst(ch,0), 0, line);
        iStore();
        const start=ch.code.length;
        const ctx={breaks:[],continues:[]};
        loopStack.push(ctx);
        iLoad(); nLoad(); emit(ch, OP.LT, 0, 0, line);
        const jf=emit(ch, OP.POP_JMP_F, 0, 0, line);
        for(const st of s.body) compileStmt(ch, st);
        const cont=ch.code.length;
        for(const c of ctx.continues) ch.code[c][1]=cont;
        iLoad(); emit(ch, OP.CONST, addConst(ch,1), 0, line); emit(ch, OP.ADD, 0, 0, line); iStore();
        emit(ch, OP.JMP, start, 0, line);
        ch.code[jf][1]=ch.code.length;
        for(const b of ctx.breaks) ch.code[b][1]=ch.code.length;
        loopStack.pop();
        break;
      }
      case 'March': {
        const endName=fresh(), stepName=fresh();
        const store=(nm)=>isGlobal(ch)?emit(ch,OP.STORE_G,addConst(ch,nm),0,line):emit(ch,OP.STORE_L,allocLocal(ch,nm),0,line);
        const load=(nm)=>isGlobal(ch)?emit(ch,OP.LOAD_G,addConst(ch,nm),0,line):emit(ch,OP.LOAD_L,localSlot(ch,nm),0,line);
        compileExpr(ch, s.from); store(s.name);
        compileExpr(ch, s.to); store(endName);
        if(s.step) compileExpr(ch, s.step);
        else {
          load(s.name); load(endName); emit(ch, OP.LTE, 0, 0, line);
          const j1=emit(ch, OP.POP_JMP_F, 0, 0, line);
          emit(ch, OP.CONST, addConst(ch,1), 0, line);
          const j2=emit(ch, OP.JMP, 0, 0, line);
          ch.code[j1][1]=ch.code.length;
          emit(ch, OP.CONST, addConst(ch,-1), 0, line);
          ch.code[j2][1]=ch.code.length;
        }
        if(s.step)emit(ch,OP.CHECK_STEP,0,0,line);
        store(stepName);
        const start=ch.code.length;
        const ctx={breaks:[],continues:[]};
        loopStack.push(ctx);
        load(stepName); emit(ch, OP.CONST, addConst(ch,0), 0, line); emit(ch, OP.GT, 0, 0, line);
        const jneg=emit(ch, OP.POP_JMP_F, 0, 0, line);
        load(s.name); load(endName); emit(ch, OP.LTE, 0, 0, line);
        const jcmpDone=emit(ch, OP.JMP, 0, 0, line);
        ch.code[jneg][1]=ch.code.length;
        load(s.name); load(endName); emit(ch, OP.GTE, 0, 0, line);
        ch.code[jcmpDone][1]=ch.code.length;
        const jf=emit(ch, OP.POP_JMP_F, 0, 0, line);
        for(const st of s.body) compileStmt(ch, st);
        const cont=ch.code.length;
        for(const c of ctx.continues) ch.code[c][1]=cont;
        load(s.name); load(stepName); emit(ch, OP.ADD, 0, 0, line); store(s.name);
        emit(ch, OP.JMP, start, 0, line);
        ch.code[jf][1]=ch.code.length;
        for(const b of ctx.breaks) ch.code[b][1]=ch.code.length;
        loopStack.pop();
        break;
      }
      case 'ForEach': {
        const arrName=fresh(), iName=fresh();
        const store=(nm)=>isGlobal(ch)?emit(ch,OP.STORE_G,addConst(ch,nm),0,line):emit(ch,OP.STORE_L,allocLocal(ch,nm),0,line);
        const load=(nm)=>isGlobal(ch)?emit(ch,OP.LOAD_G,addConst(ch,nm),0,line):emit(ch,OP.LOAD_L,localSlot(ch,nm),0,line);
        compileExpr(ch, s.list); store(arrName);
        emit(ch, OP.CONST, addConst(ch,0), 0, line); store(iName);
        const start=ch.code.length;
        const ctx={breaks:[],continues:[]};
        loopStack.push(ctx);
        load(iName); load(arrName); emit(ch, OP.GET_PROP, addConst(ch,'length'), 0, line); emit(ch, OP.LT, 0, 0, line);
        const jf=emit(ch, OP.POP_JMP_F, 0, 0, line);
        load(arrName); load(iName); emit(ch, OP.GET_IDX, 0, 0, line); store(s.name);
        for(const st of s.body) compileStmt(ch, st);
        const cont=ch.code.length;
        for(const c of ctx.continues) ch.code[c][1]=cont;
        load(iName); emit(ch, OP.CONST, addConst(ch,1), 0, line); emit(ch, OP.ADD, 0, 0, line); store(iName);
        emit(ch, OP.JMP, start, 0, line);
        ch.code[jf][1]=ch.code.length;
        for(const b of ctx.breaks) ch.code[b][1]=ch.code.length;
        loopStack.pop();
        break;
      }
      case 'ForCell': {
        const rn=fresh(), cn=fresh();
        const store=(nm)=>isGlobal(ch)?emit(ch,OP.STORE_G,addConst(ch,nm),0,line):emit(ch,OP.STORE_L,allocLocal(ch,nm),0,line);
        const load=(nm)=>isGlobal(ch)?emit(ch,OP.LOAD_G,addConst(ch,nm),0,line):emit(ch,OP.LOAD_L,localSlot(ch,nm),0,line);
        compileExpr(ch, s.rows); store(rn);
        compileExpr(ch, s.cols); store(cn);
        emit(ch, OP.CONST, addConst(ch,0), 0, line); store(s.r);
        const rStart=ch.code.length;
        const ctx={breaks:[],continues:[]};
        loopStack.push(ctx);
        load(s.r); load(rn); emit(ch, OP.LT, 0, 0, line);
        const rjf=emit(ch, OP.JMP_F, 0, 0, line);
        emit(ch, OP.POP, 0, 0, line);
        emit(ch, OP.CONST, addConst(ch,0), 0, line); store(s.c);
        const cStart=ch.code.length;
        load(s.c); load(cn); emit(ch, OP.LT, 0, 0, line);
        const cjf=emit(ch, OP.JMP_F, 0, 0, line);
        emit(ch, OP.POP, 0, 0, line);
        for(const st of s.body) compileStmt(ch, st);
        load(s.c); emit(ch, OP.CONST, addConst(ch,1), 0, line); emit(ch, OP.ADD, 0, 0, line); store(s.c);
        emit(ch, OP.JMP, cStart, 0, line);
        ch.code[cjf][1]=ch.code.length;
        emit(ch, OP.POP, 0, 0, line);
        const cont=ch.code.length;
        for(const c of ctx.continues) ch.code[c][1]=cont;
        load(s.r); emit(ch, OP.CONST, addConst(ch,1), 0, line); emit(ch, OP.ADD, 0, 0, line); store(s.r);
        emit(ch, OP.JMP, rStart, 0, line);
        ch.code[rjf][1]=ch.code.length;
        emit(ch, OP.POP, 0, 0, line);
        for(const b of ctx.breaks) ch.code[b][1]=ch.code.length;
        loopStack.pop();
        break;
      }
      case 'Break': {
        const ctx=loopStack.at(-1);
        if(!ctx) throw tohiError('002','RETREAT خارج حلقة تكرار',line);
        ctx.breaks.push(emit(ch, OP.JMP, 0, 0, line));
        break;
      }
      case 'Continue': {
        const ctx=loopStack.at(-1);
        if(!ctx) throw tohiError('002','KEEP MARCHING خارج حلقة تكرار',line);
        ctx.continues.push(emit(ch, OP.JMP, 0, 0, line));
        break;
      }
      case 'FnDecl': {
        if(!isGlobal(ch))allocLocal(ch,s.name);
        const fch=makeChunk(s.name, s.params, s.memo,ch);
        if(s.file) fch.file=s.file;
        try{for(const st of s.body) compileStmt(fch, st)}
        catch(e){if(s.file){e.file=s.file;e.importLine=s.importLine}throw e}
        emit(fch, OP.CONST, addConst(fch, null), 0, line);
        emit(fch, OP.RET, 0, 0, line);
        peephole(fch, stats);
        functions.push(fch);
        emit(ch, OP.MAKE_FN, fch.id, 0, line);
        if(!isGlobal(ch)) emit(ch, OP.STORE_L, allocLocal(ch,s.name), 0, line);
        else emit(ch, OP.STORE_G, addConst(ch,s.name), 0, line);
        break;
      }
      case 'Blueprint': {
        const bch=makeChunk(s.name, s.fields, false,ch);
        const meSlot=allocLocal(bch,'ME');
        for(const f of s.fields){
          emit(bch, OP.CONST, addConst(bch,f), 0, line);
          emit(bch, OP.LOAD_L, localSlot(bch,f), 0, line);
        }
        emit(bch, OP.MAKE_OBJ, s.fields.length, 0, line);
        emit(bch, OP.STORE_L, meSlot, 0, line);
        for(const m of s.methods){
          const mch=makeChunk(s.name+'.'+m.name, m.params, false,bch);
          allocLocal(mch,'ME');
          for(const st of m.body) compileStmt(mch, st);
          emit(mch, OP.CONST, addConst(mch,null), 0, m.line);
          emit(mch, OP.RET, 0, 0, m.line);
          peephole(mch, stats);
          functions.push(mch);
          emit(bch, OP.LOAD_L, meSlot, 0, m.line);
          emit(bch, OP.MAKE_FN, mch.id, 0, m.line);
          emit(bch, OP.SET_PROP, addConst(bch,m.name), 0, m.line);
        }
        emit(bch, OP.LOAD_L, meSlot, 0, line);
        emit(bch, OP.RET, 0, 0, line);
        peephole(bch, stats);
        functions.push(bch);
        emit(ch, OP.MAKE_FN, bch.id, 0, line);
        emit(ch, OP.STORE_G, addConst(ch,s.name), 0, line);
        break;
      }
      case 'Try': {
        const tb=emit(ch, OP.TRY_BEGIN, 0, 0, line);
        for(const st of s.tryBody) compileStmt(ch, st);
        emit(ch, OP.TRY_END, 0, 0, line);
        const je=emit(ch, OP.JMP, 0, 0, line);
        ch.code[tb][1]=ch.code.length;
        if(s.catchBody){
          if(!isGlobal(ch)) emit(ch, OP.STORE_L, allocLocal(ch,s.errName||'err'), 0, line);
          else emit(ch, OP.STORE_G, addConst(ch,s.errName||'err'), 0, line);
          for(const st of s.catchBody) compileStmt(ch, st);
        } else {
          emit(ch, OP.POP, 0, 0, line);
        }
        ch.code[je][1]=ch.code.length;
        if(s.finallyBody) for(const st of s.finallyBody) compileStmt(ch, st);
        break;
      }
      case 'Event': {
        const params = s.kind==='tap' ? s.arg : s.param ? [s.param] : [];
        const ech=makeChunk('<'+s.kind+'>', params, false,ch);
        for(const st of s.body) compileStmt(ech, st);
        emit(ech, OP.CONST, addConst(ech,null), 0, line);
        emit(ech, OP.RET, 0, 0, line);
        peephole(ech, stats);
        functions.push(ech);
        emit(ch, OP.MAKE_FN, ech.id, 0, line);
        if(s.kind==='every') compileExpr(ch, s.arg);
        else if(s.kind==='key'||s.kind==='signal') compileExpr(ch, s.arg);
        else emit(ch, OP.CONST, addConst(ch,null), 0, line);
        emit(ch, OP.CONST, addConst(ch,s.kind), 0, line);
        emit(ch, OP.LOAD_G, addConst(ch,'__EVENT'), 0, line);
        emit(ch, OP.CALL, 3, 0, line);
        emit(ch, OP.POP, 0, 0, line);
        break;
      }
    }
  }

  for(const st of ast.body) compileStmt(root, st);
  emit(root, OP.HALT, 0, 0, 0);
  peephole(root, stats);
  functions.unshift(root);

  stats.optOps = functions.reduce((a,f)=>a+f.code.length, 0);
  stats.tcoCalls = functions.reduce((a,f)=>a+f.tcoCalls, 0);
  return { entry: 0, functions, stats, ast };
}

/* ---------- Peephole Superinstruction Fusion ---------- */
function peephole(ch, stats){
  const c=ch.code;
  stats.rawOps += c.length;
  // Pattern: LOAD_L x, CONST k, ADD, STORE_L x  => INC_L x, k
  // Remap jump targets safely
  const remap = new Array(c.length+1).fill(0);
  const out=[], lines=[];
  for(let i=0;i<c.length;i++){
    remap[i]=out.length;
    const a=c[i], b=c[i+1], d=c[i+2], e=c[i+3];
    if(a&&b&&d&&e && a[0]===OP.LOAD_L && b[0]===OP.CONST && d[0]===OP.ADD && e[0]===OP.STORE_L && a[1]===e[1] && typeof ch.consts[b[1]]==='number'){
      out.push([OP.INC_L, a[1], ch.consts[b[1]]]);
      lines.push(ch.lines[i]);
      remap[i+1]=remap[i+2]=remap[i+3]=out.length;
      stats.superinst++;
      i+=3; continue;
    }
    if(a&&b&&d&&e && a[0]===OP.LOAD_G && b[0]===OP.CONST && d[0]===OP.ADD && e[0]===OP.STORE_G && a[1]===e[1] && typeof ch.consts[b[1]]==='number'){
      out.push([OP.INC_G, a[1], ch.consts[b[1]]]);
      lines.push(ch.lines[i]);
      remap[i+1]=remap[i+2]=remap[i+3]=out.length;
      stats.superinst++;
      i+=3; continue;
    }
    if(a&&b&&d && a[0]===OP.LOAD_L && b[0]===OP.CONST && d[0]===OP.ADD){
      out.push([OP.LOAD_L_CONST_ADD, a[1], b[1]]);
      lines.push(ch.lines[i]);
      remap[i+1]=remap[i+2]=out.length;
      stats.superinst++;
      i+=2; continue;
    }
    if(a&&b&&d && a[0]===OP.LOAD_L && b[0]===OP.CONST && d[0]===OP.MUL){
      out.push([OP.LOAD_L_CONST_MUL, a[1], b[1]]);
      lines.push(ch.lines[i]);
      remap[i+1]=remap[i+2]=out.length;
      stats.superinst++;
      i+=2; continue;
    }
    out.push(a);
    lines.push(ch.lines[i]);
  }
  remap[c.length]=out.length;
  for(const ins of out){
    if(ins[0]===OP.JMP||ins[0]===OP.JMP_F||ins[0]===OP.JMP_T||ins[0]===OP.JMP_PRESENT||ins[0]===OP.POP_JMP_F||ins[0]===OP.TRY_BEGIN){
      if(ins[1]>=0&&ins[1]<=c.length) ins[1]=remap[ins[1]];
    }
  }
  ch.code=out;
  ch.lines=lines;
}

function disassemble(bundle){
  const lines=[];
  for(const fn of bundle.functions){
    lines.push(`=== ${fn.name} (id=${fn.id}, params=[${fn.params.join(', ')}]${fn.memo?', MEMO':''}${fn.tcoCalls?', TCO='+fn.tcoCalls:''}) ===`);
    for(let i=0;i<fn.code.length;i++){
      const [op,a,b]=fn.code[i];
      const nm=(OP_NAME[op]||('OP_'+op)).padEnd(16);
      let extra='';
      if(op===OP.CONST) extra=` ; ${JSON.stringify(fn.consts[a])}`;
      else if(op===OP.LOAD_G||op===OP.STORE_G||op===OP.DEF_CONST||op===OP.GET_PROP||op===OP.SET_PROP) extra=` ; ${fn.consts[a]}`;
      else if(op===OP.INC_L) extra=` ; local[${a}] += ${b}`;
      else if(op===OP.INC_G) extra=` ; ${fn.consts[a]} += ${b}`;
      else if(op===OP.LOAD_L_CONST_ADD) extra=` ; local[${a}] + ${JSON.stringify(fn.consts[b])}`;
      else if(op===OP.LOAD_L_CONST_MUL) extra=` ; local[${a}] * ${JSON.stringify(fn.consts[b])}`;
      lines.push(`  ${String(i).padStart(4,'0')}  ${nm} ${String(a).padStart(4)} ${String(b).padStart(4)}${extra}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

module.exports = { OP, OP_NAME, lexExpr, parseExpr, parseProgram, loadProgram, libraries, bundleSource, optimizeAST, compileBytecode, disassemble, arabic, splitTopLines, BLOCK_OPENERS }
