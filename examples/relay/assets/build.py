"""Rebuild our original ship sprite and short pickup sound using the standard library."""
from pathlib import Path
import struct,math,wave,zlib
here=Path(__file__).parent
palette={' ':0x00000000,'w':0xf8faffff,'r':0xff637dff,'b':0x6164baff,'c':0x65fefaff,'d':0x202049ff,'y':0xffcd66ff}
top=['   rrrr','    wwwwrr','     bwwwwr','      bbwwwwr','   ddccbbwwwwr','  cwwwwwwwwwwwwww','  wwwwrrrwwwwdccccdww',' brrrwwwwwwwwddddddwwwrr',' cccbbwwwwwwwwwwwwwwwwwww']
rows=top+top[-2::-1]
def u(n):return struct.pack('>I',n)
def chunk(name,data):return u(len(data))+name+data+u(zlib.crc32(name+data))
pixels=b''.join(b'\0'+b''.join(u(palette[c])*4 for c in row.ljust(26)) for row in rows for _ in range(4))
(here/'ship.png').write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',u(104)+u(68)+bytes([8,6,0,0,0]))+chunk(b'IDAT',zlib.compress(pixels))+chunk(b'IEND',b''))
with wave.open(str(here/'ping.wav'),'wb') as w:
 w.setparams((1,2,22050,0,'NONE',''))
 for i in range(3307):
  t=i/22050
  w.writeframesraw(struct.pack('<h',round(9000*math.sin(6.283*(550*t+2500*t*t))*math.exp(-23*t)*min(1,500*t))))
