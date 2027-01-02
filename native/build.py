"""Build the checked-in runtime bytes and the offline Studio, from shared source."""
import json,base64,re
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
vm = browser('vm/physics.cjs')+'\n'+browser('vm/index.cjs')
libraries = {p.stem:p.read_text() for p in sorted((root/'compiler/lib').glob('*.tohi'))}
core = '\n'.join([shared,'const libraries = '+json.dumps(libraries)+';',browser('compiler/modules.cjs'),
                  browser('compiler/index.cjs'), browser('compiler/service.cjs'),browser('language-server/catalog.cjs'),vm])
engine = 'const TOHI = (()=>{\n'+core+'\nreturn {OP,OP_NAME,parseProgram,loadProgram,libraries,bundleSource,splitTopLines,symbols,format,diagnostics,closeBlocks,layout,optimizeAST,compileBytecode,disassemble,createTohiVM};})();'
# Exported web programs need just the VM and opcode definitions.
engine += '\nconst TOHI_ENGINE_SOURCE = '+json.dumps(shared+'\n'+vm).replace('<','\\u003c')+';'
backend = 'const { IO_SYMBOLS, IO_HEX } = '+json.dumps(io)+';\n'+browser('native/emit.js')
s = (src/'studio.html').read_text().replace('/*@tohi-engine*/',engine)
s = s.replace('/*@web-host*/',browser('vm/web.cjs'))
s = s.replace('const initialCode=', backend+'\n'+(n/'ui.js').read_text()+'\nconst initialCode=')
s = s.replace('<button id="web">','<button id="exportNative">تصدير تنفيذي • Linux x64</button><button id="web">')
s = s.replace('TOHI Studio 11 •','TOHI Studio 21 •').replace('>v11<','>v21<').replace('TOHI# 11','TOHI# 21')
s = s.replace('const REF=`','const REF=`'+(n/'guide.txt').read_text()+(n/'guide15.txt').read_text())
s = s.replace('const EX={','const EX={...'+json.dumps({'تنفيذ مستقل • مجموع عشرة ملايين':(n/'sum.tohi').read_text()},ensure_ascii=False)+',')
s = s.replace('/*@workspace*/',(src/'workspace.js').read_text()).replace('/*@assistant*/',(src/'assistant.js').read_text())
examples = {ar:(root/'examples'/(name+'.tohi')).read_text() for ar,name in [
    ('أمسية على دجلة','tigris'),('وردة قطبية','bloom'),('المكتبات','library'),('الدوال والحروف','functions'),('طيف • زجاج','design/prism-ar'),('Prism • Glass','design/prism')]}
s = s.replace('/*@examples15*/',json.dumps(examples, ensure_ascii=False).replace('<','\\u003c'))
design=root/'design'
style=(design/'material.css').read_text()
for font in sorted((design/'fonts').glob('*.woff2')):
    style=style.replace('/fonts/'+font.name,'data:font/woff2;base64,'+base64.b64encode(font.read_bytes()).decode())
s = english(s).replace('</style>',style+'\n'+(src/'theme.css').read_text()+'</style>',1)
s = s.replace('/*@logo*/',(root/'editors/vscode/icons/tohi.svg').read_text())
s = s.replace('/*@appearance*/',(design/'material.js').read_text())
s = re.sub(r'@icon\((\w+)\)',r'<svg aria-hidden="true" class="mi" viewBox="0 0 960 960"><use href="#i-\1"></use></svg>',s)
s = s.replace('<header>',(design/'symbols.svg').read_text()+'<header>',1)
s = s.replace('<head>', '<head>\n<!-- Fonts and Material assets: LICENSES.txt in the TOHI Studio download. -->',1)
(studio/'index.html').write_text(s)
