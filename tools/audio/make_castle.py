"""
Lays the stone of the rising castle under the voice in public/audio/battleworld-assembles.mp3.
Run it once, straight after make_assembly.py (a second run would add the stones twice):

  python make_hail.py && python make_assembly.py && python make_castle.py && python make_wall.py

LINES and the moments of the towers are the same as in src/components/assembly.js: change both together.
"""
import numpy as np,soundfile as sf,subprocess
src=open('make_assembly.py').read(); exec(src[:src.index('def whoosh')])   # stone() and its helpers
OUT='../../public/audio/battleworld-assembles.mp3'
subprocess.run(f'ffmpeg -y -loglevel error -i {OUT} -ar 48000 -ac 2 castle_base.wav',shell=True,check=True); base,_=sf.read('castle_base.wav'); N=len(base); T=np.arange(N)/SR
LINES=[9.6,11.2,12.8,13.95]; dry=np.zeros((N,2)); hall=np.zeros((N,2))
def add(x,at,g,pan): put(dry,x,at,g,pan); put(hall,f(x,55),at,g*.7,pan*.5)
for i in range(11):
    at=LINES[min(2,i//4)]-.12+(i%4)*.19; w=.32+.035*i; x,pre=stone(w,200+i); add(x,at+.30-pre,.17+.013*i,[-.4,.35,-.15,.2][i%4])   # it hits when the tower is nearly up
x,pre=stone(1.0,260); add(x,LINES[3]+.02-pre,.62,0); x,pre=stone(.85,261); add(x,LINES[3]+.10-pre,.30,.2)
m=int(.62*SR); u=np.arange(m)/m; add(nm(bp(rg.standard_normal(m),45,170))*u**2*.8,LINES[3]-.6,.30,0)          # the hill gives way
r=np.random.default_rng(9); n=int(2.4*SR); ir=np.stack([lp(r.standard_normal(n),900)*np.exp(-np.arange(n)/SR*2.6) for _ in(0,1)],1); ir/=np.sqrt((ir**2).sum(0)); wet=np.stack([fftconvolve(hall[:,c],ir[:,c])[:N] for c in(0,1)],1)
y=dry+wet*.35; y=np.stack([y[:,c]-.55*bp(y[:,c],700,3200) for c in(0,1)],1)                                         # leave room for the words
rm=lambda z,a,b:20*np.log10(np.sqrt((z[int(a*SR):int(b*SR)]**2).mean())+1e-9)
v=bp(base.mean(1),700,3200); q=bp(y.mean(1),700,3200)
for a,b in((9.6,10.9),(11.2,12.5),(12.8,13.9),(13.95,15.4)): print(a,'voice',round(rm(v,a,b),1),'stone in the same range',round(rm(q,a,b),1),'| all: before',round(rm(base,a,b),1),'stone',round(rm(y,a,b),1))
o=base+y; pk=np.abs(o).max(); print('peak',pk); o=np.tanh(o*1.0)/np.tanh(1.0) if pk>1 else o; o*=min(1,.93/np.abs(o).max()); sf.write('mix.wav',o,SR)
subprocess.run('ffmpeg -y -loglevel error -i mix.wav -b:a 128k ../../public/audio/battleworld-assembles.mp3',shell=True,check=True); print(N/SR)
