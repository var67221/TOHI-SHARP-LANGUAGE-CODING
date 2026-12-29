from pathlib import Path
import subprocess as sp,tempfile,json
root=Path(__file__).resolve().parent.parent
n=root/'native'
with tempfile.TemporaryDirectory() as t:
 o=Path(t)/'output.o'
 exe=o.with_suffix('.elf')
 raw=o.with_suffix('.bin')
 sp.run(['as','--64',n/'output.S','-o',o],check=True)
 sp.run(['ld','-e','append','-Ttext=0',o,'-o',exe],check=True)
 sp.run(['objcopy','-j','.text','-O','binary',exe,raw],check=True)
 symbols={k:int(a,16) for a,b,k in (row.split() for row in sp.check_output(['nm','-g',exe],text=True).splitlines()) if b=='T'}
 io='const IO_SYMBOLS='+json.dumps(symbols)+', IO_HEX="'+raw.read_bytes().hex()+'";\n'
s=(root/'src/studio.html').read_text()
s=s.replace("match(/^DO (.+)$/)","match(/^DO (?!IT AGAIN )(.+)$/)")
s=s.replace("OP_NAME, parseProgram, compileBytecode, disassemble","OP_NAME, parseProgram, optimizeAST, compileBytecode, disassemble")
backend=io+(n/'emit.js').read_text()
s=s.replace('const initialCode=',backend+'\nconst initialCode=')
if (n/'ui.js').exists():
 s=s.replace('const initialCode=',(n/'ui.js').read_text()+'\nconst initialCode=')
 s=s.replace('<button id="web">','<button id="exportNative">تصدير تنفيذي • Linux x64</button><button id="web">')
 s=s.replace('TOHI Studio 11 •','TOHI Studio 13 •').replace('>v11<','>v13<').replace('TOHI# 11','TOHI# 13')
 s=s.replace('const REF=`','const REF=`'+(n/'guide.txt').read_text())
 s=s.replace("setCode(EX[k]);run();", "setCode(exampleSource(k));if(k.startsWith('تنفيذ مستقل •')){tab('code');$('exportNative').click();return}run();")
 s=s.replace('const EX={','const EX={...'+json.dumps({'تنفيذ مستقل • مجموع عشرة ملايين':(n/'sum.tohi').read_text()},ensure_ascii=False)+',')
import sys
sys.path.insert(0,str(root/'src'))
from english import english
s=english(s).replace('</style>',(root/'src/theme.css').read_text()+'</style>',1)
(root/'index.html').write_text(s)
