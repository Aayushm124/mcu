"""
Adds the Shield to public/audio/battleworld-assembles.mp3: after the voice, a wall of stone grinds up out of the ground
in front of the camera, slams into place, and the rest of it locks home further and further away on both sides. Run it once, straight after make_castle.py (a second run would add it twice):

  python make_hail.py && python make_assembly.py && python make_castle.py && python make_wall.py

WALL is the same as in src/components/assembly.js: change both together.
"""
import numpy as np,soundfile as sf,subprocess
src=open('make_assembly.py').read(); exec(src[:src.index('def whoosh')])   # stone() and its helpers
OUT='../../public/audio/battleworld-assembles.mp3'
subprocess.run(f'ffmpeg -y -loglevel error -i {OUT} -ar 48000 -ac 2 wall_base.wav',shell=True,check=True); base,_=sf.read('wall_base.wav')
WALL=(16.35,1.35,.95); END=22.0                                               # it starts, how long until the last piece starts, how long one piece takes
N=int(END*SR); base=np.vstack([base,np.zeros((max(0,N-len(base)),2))])[:N]; T=np.arange(N)/SR; dry=np.zeros((N,2)); hall=np.zeros((N,2)); a,run,one=WALL; b=a+one; e=b+run                    # b: the part in front stands, e: all of it
def add(x,at,g,pan): put(dry,x,at,g,pan); put(hall,f(x,55),at,g*.75,pan*.5)
# grinding: slabs that catch and slip, low and rough
n=int((b-a+.1)*SR); u=np.arange(n)/n; r=np.random.default_rng(41); jerk=np.interp(np.arange(n)/SR,np.arange(0,4,.055),.35+.65*r.random(73)**1.6); jerk=np.convolve(jerk,np.ones(900)/900,'same')
low=nm(bp(r.standard_normal(n),30,120)); mid=nm(bp(r.standard_normal(n),120,420)); grit=nm(bp(r.standard_normal(n),420,1500))
g=(low*1.0+mid*.55*jerk+grit*.16*jerk**2)*np.clip(u/.12,0,1)*np.clip((1-u)/.05,0,1)*(.55+.45*u); g=nm(g)*1.0
dry[int(a*SR):int(a*SR)+n]+=np.stack([g,np.roll(g,331)],1)*.77; put(hall,f(g,60),a,.35,0)
# a last grinding, far off, for what is still on its way
m=int((e-b)*SR); h=nm(bp(r.standard_normal(m),40,260))*np.linspace(1,.25,m)**1.3*np.interp(np.arange(m)/SR,np.arange(0,4,.07),.4+.6*r.random(58)); put(hall,h,b,.26,0); put(dry,h,b,.10,0)
K=9
for i in range(K):
    k=(i+1)/K; w=.62-.34*k; x,pre=stone(w,410+i); add(x,b+run*k**.9-pre,.50*(1-k)**1.1+.10,(-1)**i*(.25+.6*k))
x,pre=stone(1.0,430); add(x,b-.02-pre,.95,.1); x,pre=stone(.9,431); add(x,b+.03-pre,.45,-.25); x,pre=stone(.7,432); add(x,b+.09-pre,.25,.35)
r=np.random.default_rng(10); n=int(2.8*SR); ir=np.stack([lp(r.standard_normal(n),800)*np.exp(-np.arange(n)/SR*2.2) for _ in(0,1)],1); ir/=np.sqrt((ir**2).sum(0)); wet=np.stack([fftconvolve(hall[:,c],ir[:,c])[:N] for c in(0,1)],1)
y=.34*(dry+wet*.42)*np.clip((END-T)/1.4,0,1)[:,None]
rm=lambda z,p,q:20*np.log10(np.sqrt((z[int(p*SR):int(q*SR)]**2).mean())+1e-9)
print('Doomstadt lands',round(rm(base,7.3,7.9),1),'the voice',round(rm(base,13.95,15),1),'grinding',round(rm(y,a+.3,b-.2),1),'slam',round(rm(y,b-.05,b+.5),1))
o=base+y; pk=np.abs(o).max(); late=T>a-.2; print('peak',pk)
if pk>.95: o=np.where(late[:,None],np.tanh(o*1.05)/np.tanh(max(1.05,pk*1.05))*.94,o)
sf.write('wall_mix.wav',o,SR); subprocess.run(f'ffmpeg -y -loglevel error -i wall_mix.wav -b:a 128k {OUT}',shell=True,check=True); print(N/SR)
