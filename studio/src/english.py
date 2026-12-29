from pathlib import Path
import json,re
src=Path(__file__).resolve().parent
def read(file):return (src/file).read_text()
def js(v):return json.dumps(v,ensure_ascii=False).replace('<','\\u003c')
def english(s):
 ref=s.split('const REF=`')[1].split('`;')[0].splitlines()
 rows=read('reference.en').splitlines()
 assert len(rows)==len(ref),(len(rows),len(ref))
 lines=[]
 for r,d in zip(ref,rows):
  assert r.startswith('##')==d.startswith('##'),r
  key=r.split('|')[0]
  for ar,en in {"# تشغيل":"# Run","# حساب":"# Math","# رسم":"# Graphics","# حدود":"# Limits","قيمة غير صالحة":"Invalid value","رسالة خطأ":"Error message","عنوان الكرت":"Card title","محتوى الكرت":"Card text","عنوان":"Title","فقرة":"Paragraph","اضغطني":"Click","جديد":"New","اكتب اسمك":"Your name","الوضع الليلي":"Dark mode","العنصر":"Item","نقاط":"Score","النقاط":"Score","انتهت":"Game over","سؤال":"Question","علي":"Ali"}.items():key=key.replace(ar,en)
  if key.startswith('اطبع '):key='SAY '+key[5:]
  lines.append(d if d.startswith('##') else key+'|'+d)
 s=s.replace('const REF=`','const REF=EN?'+js('\n'.join(lines))+':`')
 ex=json.loads(s.split('const EX={...')[1].split(',...')[1].split(',\n')[0])
 sunset=ex['بحيرة الغروب']
 for x,y in zip(['# بحيرة الغروب • غيّر موقع الشمس وألوان السماء','# وهج الشمس وطبقات الجبال','# انعكاس الضوء على الماء','# ضفاف وأشجار','لوحة','خلي','شمس','سماء','خلفية','بذرة','لف i من','الى','دائرة','نهاية','مسار','مستطيل','بيضاوي','احفظ الحالة','إزاحة','تحجيم','استعد الحالة','،'],['# Sunset Lake · edit sun and sky below','# Sun and mountain ranges','# Light on the water','# Shores and pines','CANVAS','LET','sun','sky','BACKGROUND','SEED','MARCH i FROM','TO','DRAW CIRCLE','ENOUGH','DRAW PATH','DRAW BOX','DRAW ELLIPSE','PUSH STYLE','TRANSLATE','SCALE','POP STYLE',',']):sunset=sunset.replace(x,y)
 sunset=sunset.replace(' = ',' BE ')
 examples={'بحيرة الغروب':sunset,'تنفيذ مستقل • مجموع عشرة ملايين':'LET total BE 0\nMARCH i FROM 1 TO 10000000\n  NOW total IS total + i\nENOUGH\nSAY "Total = " + total','أول رسمة بالعربية':'CANVAS 640, 480\nBACKGROUND "#152338"\nDRAW STAR 320, 200, 130, 60, 5, "gold"\nFONT "sans-serif", 700, "center", "ltr"\nWRITE "My first star" AT 320, 410, "white", 32'}
 words=dict(row.split('|',1) for row in read('ui.en').splitlines())
 loc=read('locale.js').replace('__WORDS__',js(words)).replace('__SAMPLES__',js(read('samples.en').splitlines())).replace('__ENEX__',js(examples))
 s=s.replace('const $=id=>',loc+'\nconst $=id=>',1).replace('const initialCode=',read('finish.js')+'\nconst initialCode=')
 return s
