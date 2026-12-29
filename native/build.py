"""Build the checked-in runtime bytes and the offline Studio, from shared source."""
import json
from pathlib import Path
import subprocess as sp
import sys
import tempfile

root = Path(__file__).resolve().parent.parent
n = root / 'native'
studio = root / 'studio'
src = studio / 'src'
sys.path.insert(0, str(src))
from english import english

with tempfile.TemporaryDirectory() as tmp:
    obj = Path(tmp) / 'output.o'
    exe, raw = obj.with_suffix('.elf'), obj.with_suffix('.bin')
    sp.run(['as', '--64', n/'output.S', '-o', obj], check=True)
    sp.run(['ld','-e','append','-Ttext=0',obj,'-o',exe], check=True)
    sp.run(['objcopy','-j','.text','-O','binary',exe,raw], check=True)
    symbols = {k:int(a,16) for a,b,k in (row.split() for row in
               sp.check_output(['nm','-g',exe],text=True).splitlines()) if b=='T'}
    io = {'IO_SYMBOLS': symbols, 'IO_HEX': raw.read_bytes().hex()}
    (n/'runtime.json').write_text(json.dumps(io, sort_keys=True)+'\n')

def browser(path):
    code = (root/path).read_text().split('\nmodule.exports =')[0]
    return '\n'.join(line for line in code.splitlines() if " = require(" not in line)

shared = browser('compiler/bytecode.cjs')
vm = browser('vm/index.cjs')
core = shared+'\n'+browser('compiler/index.cjs')+'\n'+vm
engine = 'const TOHI = (()=>{\n'+core+'\nreturn {OP,OP_NAME,parseProgram,optimizeAST,compileBytecode,disassemble,createTohiVM};})();'
# Exported web programs need just the VM and opcode definitions.
engine += '\nconst TOHI_ENGINE_SOURCE = '+json.dumps(shared+'\n'+vm).replace('<','\\u003c')+';'
backend = 'const { IO_SYMBOLS, IO_HEX } = '+json.dumps(io)+';\n'+browser('native/emit.js')
s = (src/'studio.html').read_text().replace('/*@tohi-engine*/',engine)
s = s.replace('/*@web-host*/',browser('vm/web.cjs'))
s = s.replace('const initialCode=', backend+'\n'+(n/'ui.js').read_text()+'\nconst initialCode=')
s = s.replace('<button id="web">','<button id="exportNative">تصدير تنفيذي • Linux x64</button><button id="web">')
s = s.replace('TOHI Studio 11 •','TOHI Studio 14 •').replace('>v11<','>v14<').replace('TOHI# 11','TOHI# 14')
s = s.replace('const REF=`','const REF=`'+(n/'guide.txt').read_text())
s = s.replace("setCode(EX[k]);run();", "setCode(exampleSource(k));if(k.startsWith('تنفيذ مستقل •')){tab('code');$('exportNative').click();return}run();")
s = s.replace('const EX={','const EX={...'+json.dumps({'تنفيذ مستقل • مجموع عشرة ملايين':(n/'sum.tohi').read_text()},ensure_ascii=False)+',')
s = english(s).replace('</style>',(src/'theme.css').read_text()+'</style>',1)
(studio/'index.html').write_text(s)
