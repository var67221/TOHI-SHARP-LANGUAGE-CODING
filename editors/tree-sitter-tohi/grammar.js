// Incremental lexical grammar for editors. Statement validity is checked by
// the TOHI# compiler through the LSP, not inferred from syntax colors.
const keyword = [
  'LET','BE','REMEMBER','IS','SWEAR','NOW','SAY','SHUT','UP','AND','PRINT','SCREAM',
  'IF','YOU','DARE','THEN','ELSE','FINE','OTHERWISE','DO','IT','AGAIN','TIMES','REPEAT',
  'FOR','EACH','SOLDIER','EVERY','MARCH','FROM','TO','STEP','WHILE','AS','LONG','IN',
  'ENOUGH','DONE','GIVE','ME','BACK','MEMO','BLUEPRINT','SKILL','TRY','YOUR','LUCK',
  'EXPLODE','EXPLODES','NO','MATTER','WHAT','CHOOSE','ASK','SLEEP','WAIT','UNTIL',
  'WHEN','TAP','KEY','FRAME','SIGNAL','SEND','WITH','SQUAD','RECORD','GRID','BY',
  'RECRUIT','INTO','DISMISS','PROMOTE','DEMOTE','INSPECT','ASSERT','RETREAT','KEEP',
  'MARCHING','OR','NOT','CANVAS','BACKGROUND','DRAW','CIRCLE','RING','BOX','LINE',
  'ELLIPSE','ARC','POLYGON','STAR','CURVE','PATH','CLIP','DASH','INK','GLOW','WRITE',
  'AT','FONT','PUSH','POP','STYLE','TRANSLATE','ROTATE','SCALE','OPACITY','BLEND',
  'SEED','WIPE','MAKE','UI','CLEAR','STAGE','SPAWN','SAVE','LOAD','DELETE',
  'تحقق','تأكد','تاكد','دع','ثابت','إذا','وإلا','أرجع','ارجع','خلي','گول','احچي','كول',
  'اذا','بس','نهاية','خلص','كرر','لف','رجع','طالما','لو','لا','يلا','من','الى','مرات','مرة',
  'لوحة','خلفية','اطبع','عند','اكتب','دائرة','حبر','مستطيل','نجمة','قوس','مسار','خط','منحنى',
  'بيضاوي','مضلع','إزاحة','دوران','تحجيم','تقطيع','شفافية','توهج','حلقة','بذرة','دمج',
  'كل','إطار','امسح','اللوحة','احفظ','استعد','الحالة','ناعم','النص','قص'
]
module.exports=grammar({
  name:'tohi',
  word:$=>$.identifier,
  extras:$=>[/\s/],
  rules:{
    source_file:$=>repeat(choice($.comment,$.string,$.number,$.function_declaration,
      $.import_statement,$.constant,$.keyword,$.identifier,$.operator,$.punctuation)),
    comment:$=>token(choice(/#[^\n]*/,/\/\/[^\n]*/,/NOTE[ \t][^\n]*/,'NOTE')),
    string:$=>token(choice(/"([^"\\\n]|\\.)*"/,/'([^'\\\n]|\\.)*'/,/`([^`\\\n]|\\.)*`/)),
    function_declaration:$=>seq(alias(choice('TEACH','سوي','دالة'),$.keyword),field('name',$.identifier)),
    import_statement:$=>seq(alias(choice('USE','استخدم','استعمل','جيب'),$.keyword),$.string),
    constant:$=>choice('true','false','null','NULL','PI','TAU','TIME','DT','MOUSE','WIDTH','HEIGHT'),
    keyword:$=>choice(...keyword),
    number:$=>/[0-9٠-٩۰-۹]+([.٫][0-9٠-٩۰-۹]+)?([eE][+\-]?[0-9]+)?/,
    identifier:$=>/[a-zA-Z_$\u0620-\u065f\u066e-\u06ef\u06fa-\u06ff][a-zA-Z0-9_$\u0620-\u065f\u066e-\u06ef\u06fa-\u06ff]*/,
    operator:$=>choice('??','=>','**','+=','-=','*=','/=','%=','==','!=','<=','>=','&&','||',/[=+*%<>\/!×÷?\-]/),
    punctuation:$=>choice("(",")","[","]","{","}",".",",","،",":",";"),
  }
})
