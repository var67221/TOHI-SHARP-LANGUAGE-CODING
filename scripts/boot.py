"""Assemble the two audited start stubs for inclusion in the portable CLI."""
from pathlib import Path
import json, subprocess as sp, tempfile
src=Path(__file__).resolve().parents[1]/'native'/'targets'
data={}
with tempfile.TemporaryDirectory() as tmp:
    for mode in [32,64]:
        sp.run(['as','--32','--defsym','LONG='+str(int(mode==64)),src/'start.S','-o','stage.o'],cwd=tmp,check=True)
        sp.run(['ld','-m','elf_i386','-Ttext','0x100100','--oformat','binary','stage.o','-o','stage.bin'],cwd=tmp,check=True)
        data[mode]=(Path(tmp)/'stage.bin').read_bytes().hex()
(src/'boot.json').write_text(json.dumps(data,indent=2)+'\n')
