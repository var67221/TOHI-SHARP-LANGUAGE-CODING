"""Execute freestanding Linux test harnesses on x86-64, AArch64 and RV64."""
from pathlib import Path
import subprocess as sp, tempfile
root=Path(__file__).resolve().parents[1]
targets=[
 ('s','x86_64',[], 'call kernel\nmov %eax,%edi\nmov $60,%eax\nsyscall'),
 ('arm64','aarch64',['qemu-aarch64'],'bl kernel\nmov x8,#93\nsvc #0'),
 ('riscv64','riscv64',['qemu-riscv64'],'call kernel\nli a7,93\necall')]
with tempfile.TemporaryDirectory() as tmp:
    d=Path(tmp)
    for target,cpu,runner,exitcode in targets:
        (d/'entry.s').write_text('.global _start\n_start:\n'+exitcode+'\n')
        for name,want in [('dispatch',75),('monitor',1)]:
            text=(root/'examples/systems'/(name+'.tohi')).read_text()
            if name=='monitor':
                text+='\nTEACH kernel() = (step(init(), 28) == 36) * (blocksUsed() == 0) * (cell(3,1,36) == 3924)'
            (d/'main.tohi').write_text(text)
            out=d/(name+'-'+cpu+'.s')
            sp.run(['node',root/'cli/tohi.cjs','build',d/'main.tohi','-t',target,'-o',out],check=True)
            sp.run(['clang','--target='+cpu+'-linux-gnu','-nostdlib','-static','-fuse-ld=lld',d/'entry.s',out,'-o',d/'test'],check=True)
            status=sp.run([*runner,d/'test'],timeout=6).returncode
            assert status==want,(name,cpu,status)
            print(cpu,name,'OK')
