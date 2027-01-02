"""Boot both Multiboot images in QEMU TCG and compare VGA words to real WASM."""
from pathlib import Path
import json, os, select, socket, subprocess as sp, tempfile, time
root=Path(__file__).resolve().parents[1]
src=root/'examples/systems/monitor.tohi'
keys=[('spc',57),('b',48),('b',48),('b',48),('ret',28),('r',19)]
def build(target):
    path=d/target
    sp.run(['node',root/'cli/tohi.cjs','build',src,'-t',target,'-o',path],check=True)
    return path
def boot(target):
    path=build(target)
    qmp=d/(target+'.sock')
    uart=d/(target+'-serial.sock')
    rx,tx=str(uart)+'.out',str(uart)+'.in'
    os.mkfifo(rx)
    os.mkfifo(tx)
    cmd=['qemu-system-x86_64','-S','-serial','pipe:'+str(uart),'-accel','tcg','-cpu','max','-m','32M','-nic','none',
         '-display','none','-no-reboot','-kernel',path,'-debugcon','file:'+str(d/(target+'.log')),
         '-qmp','unix:'+str(qmp)+',server=on,wait=off']
    with sp.Popen(cmd) as proc,socket.socket(socket.AF_UNIX) as sock, open(tx,'r+b',buffering=0) as serial, open(rx,'r+b',buffering=0) as port:
        try:
            sock.settimeout(8)
            for _ in range(200):
                if qmp.exists():break
                time.sleep(.02)
            sock.connect(str(qmp))
            stream=sock.makefile('r')
            assert 'QMP' in json.loads(stream.readline())
            def ask(op,**kw):
                sock.sendall((json.dumps(dict(execute=op,arguments=kw))+'\n').encode())
                while True:
                    v=json.loads(stream.readline())
                    if 'error' in v:raise RuntimeError(v)
                    if 'return' in v:return v['return']
            ask('qmp_capabilities')
            def monitor(text):return ask('human-monitor-command',**{'command-line':text})
            ask('cont')
            log=d/(target+'.log')
            for i,(key,_) in enumerate([('',0)]+keys):
                if i==3:serial.write(b'b')
                elif i==5:serial.write(b'\r')
                elif key:monitor('sendkey '+key+' 30')
                for _ in range(400):
                    if log.exists() and log.stat().st_size>=(i+1)*2025:break
                    if proc.poll()!=None:raise RuntimeError('Unexpected reset')
                    time.sleep(.02)
                else:raise RuntimeError('Timed out waiting for frame '+str(i))
                raw=bytearray()
                for _ in range(100):
                    if select.select([port],[],[],.05)[0]:raw.extend(port.read(2025-len(raw)))
                    if len(raw)==2025:break
                if i==0:
                    registers=monitor('info registers')
                    if target=='kernel64':
                        assert 'CS64' in registers and 'RIP=' in registers,registers
                    else:assert 'EIP=' in registers,registers
                if i==4:
                    if os.getenv('TOHI_CAPTURE'):
                        ask('screendump',filename=str(Path(os.environ['TOHI_CAPTURE']).resolve()/(target+'.ppm')))
                frame=d/'frame.bin'
                ask('pmemsave',val=0xb8000,size=4000,filename=str(frame))
                actual=frame.read_bytes()
                expected=(d/str(i)).read_bytes()
                assert raw==b''.join(expected[y*160:y*160+160:2]+b'\n' for y in range(25))
                assert len(actual)==len(expected)==4000
                assert actual==expected,(target,key,i,next(j for j in range(4000) if actual[j]!=expected[j]))
                time.sleep(.06)
            print(target, 'passed',len(keys)+1,'frames × 2000 VGA cells')
        finally:
            proc.terminate()
            proc.wait(timeout=8)
with tempfile.TemporaryDirectory() as work:
    d=Path(work)
    build('wasm')
    sp.run(['node','-e',"""
    const fs=require('fs')
    const {init,step,cell}=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('wasm'))).exports
    let state=init()
    for(const [i,key] of [0,57,48,48,48,28,19].entries()){
      if(i)state=step(state,key)
      const buffer=Buffer.alloc(4000)
      for(let y=0;y<25;y++)for(let x=0;x<80;x++)buffer.writeUInt16LE(cell(x,y,state)&65535,2*(80*y+x))
      fs.writeFileSync(String(i),buffer)
    }
    """],check=True,cwd=d)
    assert (d/'0').read_bytes()==(d/'6').read_bytes()
    assert len({(d/str(i)).read_bytes() for i in range(6)})==6
    for target in ['kernel','kernel64']:boot(target)
