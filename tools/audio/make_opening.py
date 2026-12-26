"""
Makes public/audio/multiverse-collapsed.mp3, the sound of the Secret Wars opening.

  pip install kokoro-onnx soundfile scipy numpy      (ffmpeg with rubberband is needed too)
  Download kokoro-v1.0.onnx and voices-v1.0.bin from
  https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0 and save them here as kokoro.onnx and voices.bin.
  python make_opening.py

It prints the moments that opening.js needs. To make "multiverse" clearer, lower .27 (the other voices) in base().
"""
from kokoro_onnx import Kokoro
import soundfile as sf,numpy as np,subprocess,json
from scipy.signal import fftconvolve,butter,sosfilt,resample_poly
SR=48000; k=Kokoro('kokoro.onnx','voices.bin'); rg=np.random.default_rng(7); V=k.get_voice_style
def say(v,sp=.8,t='The multiverse... has collapsed.',gb=True):
    x,sr=k.create(t,voice=v,speed=sp,lang='en-gb' if gb else 'en-us'); x=resample_poly(x,2,1); x/=np.abs(x).max(); on=np.where(env(x)>.02)[0]; return x[max(0,on[0]-480):on[-1]+4800]
def env(x,ms=20): n=int(SR*ms/1000); return np.sqrt(np.convolve(x**2,np.ones(n)/n,'same'))
def comp(x,th=.25,r=3): e=env(x,25); g=np.where(e>th,(th+(e-th)/r)/np.maximum(e,1e-6),1); return x*np.convolve(g,np.ones(480)/480,'same')
def line(v,sp,pause,gb=True,last=1.12):   # two halves, matched in level, with an exact pause between them
    p=[say(v,sp,t,gb) for t in('The multiverse...','Has collapsed.')]; p=[comp(q/np.sqrt(np.mean(q[env(q)>.05]**2))*.16,.16,4) for q in p]
    p[1]=p[1]*last*np.sqrt(np.mean(p[0][env(p[0])>.03]**2)/np.mean(p[1][env(p[1])>.03]**2)); n=int(pause*SR); m=len(p[0]); return np.concatenate([p[0],np.zeros(n),p[1]]),m/SR,(m+n)/SR
def pitch(x,st,formant='shifted'):
    sf.write('/tmp/a.wav',x,SR); subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/a.wav','-af',f'rubberband=pitch={2**(st/12)}:formant={formant}:pitchq=quality:window=long','/tmp/b.wav'],check=True); y,_=sf.read('/tmp/b.wav'); return y[:len(x)] if len(y)>=len(x) else np.pad(y,(0,len(x)-len(y)))
flt=lambda x,f,t,o=2: sosfilt(butter(o,f,t,fs=SR,output='sos'),x,axis=0)
def ir(sec,dark,pre=.035):  # a big dark hall made from noise: highs die faster than lows
    n=int(sec*1.3*SR); t=np.arange(n)/SR; out=np.zeros((n,2))
    for lo,hi,m in((60,300,1.0),(300,1200,.8),(1200,3500,.5),(3500,9000,.28*(1-dark))): out+=flt(rg.standard_normal((n,2)),(lo,hi),'band')*np.exp(-6.9*t/(sec*m))[:,None]*(1,1,.8,.6)[(60,300,1200,3500).index(lo)]
    out[:int(.004*SR)]*=np.linspace(0,1,int(.004*SR))[:,None]; out/=np.sqrt((out**2).sum(0)); return np.vstack([np.zeros((int(pre*SR),2)),out])
def wet(x,h): x=x if x.ndim==2 else np.stack([x,x],1); return np.stack([fftconvolve(x[:,c],h[:,c]) for c in(0,1)],1)
clear=lambda x: x+flt(x,(1500,4500),'band')*1.1   # consonants forward, so a deep voice stays easy to understand
def duck(w,x,at,d=.75):   # the hall stays quiet while he speaks and swells after
    e=np.zeros(len(w)); e[:len(x)]=np.minimum(1,env(x,120)*9); e=np.convolve(e,np.ones(4800)/4800,'same'); return w*(1-d*e)[:,None]
class Bed:
    def __init__(s,sec): s.b=np.zeros((int(sec*SR),2))
    def add(s,x,at=0,g=1,pan=0):
        x=x if x.ndim==2 else np.stack([x*(1-max(0,pan)),x*(1+min(0,pan))],1); i=int(at*SR); n=min(len(x),len(s.b)-i); s.b[i:i+n]+=x[:n]*g
def comp_(x,th=.25,r=3): e=env(x,25); g=np.where(e>th,(th+(e-th)/r)/np.maximum(e,1e-6),1); return x*np.convolve(g,np.ones(480)/480,'same')
def out(b,name,meta):
    n=int(1.0*SR); b[-n:]*=np.linspace(1,0,n)[:,None]**2; b=flt(b,28,'high'); b/=np.abs(b).max()/.89; sf.write(name+'_.wav',b,SR)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',name+'_.wav','-af','loudnorm=I=-16:TP=-1.2:LRA=14','-ar','48000',name+'.wav'],check=True); json.dump(meta,open(name+'.json','w'))
dbg={}
def onsets(x,at,m2): sf.write(f'dry{len(dbg)}.wav',x/np.abs(x).max()*.9,SR); dbg[len(dbg)]=1; e=env(x); on=np.where(e>.12*e.max())[0]/SR; return dict(a=at+on[0],b=at+m2,end=at+on[-1])

norm=lambda x: x/np.abs(x).max()
def rumble(sec,peak,seed,lo=30,hi=240):   # far-off thunder: rolling noise in uneven waves, no tone and no drum hit
    r=np.random.default_rng(seed); n=int(sec*SR); t=np.arange(n)/SR; e=1.5*np.exp(-((t-peak)/np.where(t<peak,peak*.5,.75))**2)
    for i in range(9): c=peak+r.random()**1.4*(sec-peak)*.8; w=.22+r.random()*.5; e+=.8*np.exp(-((t-c)/w)**2)*(1-(c-peak)/(sec-peak))**2.2*(.5+r.random()*.5)
    e*=np.clip(t/peak,0,1)**1.5*np.clip((sec-t)/1.2,0,1); lowp=flt(r.standard_normal((n,2)),(lo,hi),'band'); mid=flt(r.standard_normal((n,2)),(hi,900),'band'); lowp/=lowp.std(); mid/=mid.std(); y=(lowp+mid*.22)*e[:,None]; return norm(y)
x,m,m2=line('bm_lewis',.78,.95); lead=clear(comp(pitch(x,-2.5))); dead=flt(lead,55,'high'); at=.9; H=ir(3.8,.35,.05); cut=at+m+.12; back=at+m2
others=['bm_george','am_michael','bf_emma','am_fenrir','bm_daniel','af_kore','bm_fable','am_adam']; crowd=Bed(10)
for i,v in enumerate(others):
    q=pitch(say(v,.74+.05*(i%4),'The multiverse.',gb=v[0]=='b'),[-2,-4,-3,-5,-1,-4,-3,-2][i]); d=.62*(1-i/8)**1.2*(1 if i%2 else -1); crowd.add(flt(q,3200,'low'),max(0,at-.05+d),.34,(-1)**i*(.95-.1*i))
T=np.arange(10*SR)/SR; crowd.b*=(1-.72*np.clip((T-(at+m*.12))/(m*.4),0,1))[:,None]
one=np.where(np.arange(len(dead))<int((m2-.05)*SR),1,0); first=dead*one; second=dead*(1-one)
def base(stop):   # stop: seconds at which every world is switched off (None = the hall rings on)
    B=Bed(10); B.add(crowd.b,0,.27); w=wet(crowd.b,H)[:10*SR]*.1; q=Bed(10); q.add(duck(wet(first,H),first,at),at,.42); w[:len(q.b)]+=q.b; B.add(first,at)
    B.add(w)
    if stop: B.b*=np.clip((stop-T)/.03,0,1)[:,None]
    B.add(second,back-m2+0); return B
hall=duck(wet(second,H),second,back-m2)
def meta(**k): o=onsets(dead,at,m2); o['a']=.3; o.update(k); return o
end=meta()['end']; L=np.sqrt(np.mean(second[env(second)>.03]**2)); print('voice level',L,'cut',cut,'back',back,'end',end)
def fin(B,name,o,trim=9): B.b=B.b[:int(trim*SR)]; out(B.b,name,o)
def put(B,x,a,db): B.add(x/np.sqrt(np.mean(x[env(x.mean(1))>.15*env(x.mean(1)).max()]**2))*L*10**(db/20),a)

seg=env(second,30); t0=int((m2+.18)*SR); col=(t0+int(np.argmin(seg[t0:t0+int(.3*SR)])))/SR+at; snap=end+.38; print('collapsed at',col,'snap',snap)
B=base(cut+.03); s=wet(crowd.b[int((at+.3)*SR):int((at+1.2)*SR)],ir(1.1,.4,0))[:int(1.3*SR)][::-1]; s=s*np.linspace(0,1,len(s))[:,None]**2; put(B,s,cut-1.3+.03,-5); B.b*=np.where((T>cut+.03)&(T<cut+.06),0,1)[:len(B.b),None]
# the implosion: air rushing inwards, thin and quiet under the word, then swelling and shutting off dead
n=int((snap-col+.05)*SR); u=np.arange(n)/n; w=np.zeros((n,2))
for i,(lo,hi) in enumerate(((60,160),(160,420),(420,1000),(1000,2300),(2300,5200),(5200,11000))):
    q=flt(rg.standard_normal((n,2)),(lo,hi),'band'); q/=q.std(); c=i/5; w+=q*(np.exp(-((u*1.15-c)/.42)**2)*(1,.9,.7,.5,.32,.18)[i])[:,None]
tail=wet(second[int((col-at)*SR):int((end-at)*SR)],ir(1.4,.3,0)); tail=tail[:n][::-1]; tail=np.pad(tail,((n-len(tail),0),(0,0))); f=70-38*u**2; dr=np.sin(2*np.pi*np.cumsum(f)/SR); dr=dr+.4*np.sin(2*np.pi*np.cumsum(2*f)/SR)
g=np.where(u<(end-col)/(snap-col),.16+.12*u,0); k0=(end-.12-col)/(snap-col); g=.10+.10*u+.9*np.clip((u-k0)/(1-k0),0,1)**1.6; g*=np.clip(u/.12,0,1)*np.clip((1-u)*n/(.012*SR),0,1)
W=norm(w)*1.0+norm(tail)*.55+dr[:,None]*.3; B.add(W/np.abs(W).max()*g[:,None],col-.05,L*8.5)
h=duck(wet(second,H),second,back-m2)*.25; keep=np.clip((snap-(back-m2)-np.arange(len(h))/SR)/.02,0,1); B.add(h*keep[:,None],back-m2)
put(B,rumble(3.6,1.2,4),snap+.45,-10); fin(B,'i1',meta(cut=cut+.03,col=col,snap=snap),8.2)
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','i1.wav','-b:a','128k','../../public/audio/multiverse-collapsed.mp3'],check=True); print(open('i1.json').read())
