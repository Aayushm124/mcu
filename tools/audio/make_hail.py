"""
Makes hail.wav, the voice at the end of the Secret Wars opening. make_assembly.py mixes it in.

  pip install kokoro-onnx pyworld soundfile numpy scipy      (ffmpeg is needed too)
  kokoro.onnx and voices.bin have to be here: see make_opening.py for where they come from.
  python make_hail.py && python make_assembly.py

The voice is Kokoro's "onyx", made deeper and slower. A, B and C are when the lines start, in seconds.
"""
from kokoro_onnx import Kokoro
import numpy as np,pyworld as pw,soundfile as sf,subprocess
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
SR=48000; rg=np.random.default_rng(5); f=lambda x,a,b=None,o=2: sosfilt(butter(o,(a,b) if a and b else (b or a),'band' if a and b else ('low' if b else 'high'),fs=SR,output='sos'),x,axis=0); nm=lambda x:x/(np.abs(x).max()+1e-9); sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))

k=Kokoro('kokoro.onnx','voices.bin'); raw={}; fr=24000; AN={}; LEADER={}
for key,t,sp in(('lead_h','All hail.',.72),('lead_e','God Emperor',.72),('lead_d','Doom.',.6)):
    x,_=k.create(t,voice='am_onyx',speed=sp,lang='en-us'); e=np.convolve(np.abs(x),np.ones(240)/240,'same'); on=np.where(e>.03*e.max())[0]; raw['am_onyx',key]=x[max(0,on[0]-120):on[-1]+900].astype(np.float64)
def analyse(x):
    f0,t=pw.harvest(x,fr,f0_floor=55,f0_ceil=420); sp=pw.cheaptrick(x,f0,t,fr); return f0,sp,pw.d4c(x,f0,t,fr)
def get(v,key):
    if (v,key) not in AN: a=analyse(raw[v,key]); AN[v,key]=(*a,np.arange(len(a[0])).astype(float))
    return AN[v,key]
def held(f0,sp,length,hold):   # the timeline of the leader, with the last vowel held
    vo=f0>0; n=len(f0); en=sp.sum(1); last=np.where(vo&(en>en.max()*.04))[0]; e=last[-1]; b=e
    while b>0 and vo[b-1]: b-=1
    b0=max(b,e-int((e-b)*.75)); c=(b0+e)//2; w=1+hold*np.exp(-((np.arange(n)-c)/max(4,(e-b0)*.30))**2); pos=np.concatenate([[0],np.cumsum(w)]); return np.interp(np.linspace(0,pos[-1],int(length*200)),pos,np.arange(n+1))
def shape(v,key,target,flat,length,hold,formant=1.,tilt=0.,rough=0.):
    """The same person, but calling out: syllables on the leader's beat, one pitch level, last vowel held, more edge."""
    f0,sp,ap,path=get(v,key); L=get(LEADER.get(key,v),key); src=np.interp(np.clip(held(L[0],L[1],length,hold),0,len(path)-1),np.arange(len(path)),path); i=np.clip(np.round(src).astype(int),0,len(f0)-1); N=len(i)
    f1=f0[i].copy(); med=np.median(f0[f0>0]); q=f1>0; u=np.arange(N)/N; f1[q]=target*(f1[q]/med)**flat*(1+.03*np.sin(np.pi*u[q])-.07*sm(.82,1,u[q]))*(1+rough*rg.normal(0,1,q.sum()))*(1+.012*np.sin(2*np.pi*rg.uniform(1.5,4)*np.arange(N)/200+rg.random()*6))[q]
    S=sp[i]; F=S.shape[1]
    if formant!=1: g=np.clip(np.arange(F)/formant,0,F-1); lo=np.floor(g).astype(int); hi=np.minimum(lo+1,F-1); S=S[:,lo]*(1-(g-lo))+S[:,hi]*(g-lo)
    hz=np.arange(F)*fr/2/(F-1); S=S*10**(tilt*np.clip(np.log2(np.maximum(hz,200)/700),-1,2.2)/10); y=pw.synthesize(f1,np.ascontiguousarray(S),np.ascontiguousarray(ap[i]),fr); y=resample_poly(y,2,1); return y/np.sqrt(np.mean(y**2))*.1
def ir(sec,hi,pre,seed):
    r=np.random.default_rng(seed); n=int(sec*1.2*SR); t=np.arange(n)/SR; o=np.zeros((n,2))
    for lo,h,m,a in((80,300,1,.8),(300,1200,.95,1),(1200,3600,.62,.7),(3600,9000,.34,hi)): o+=f(r.standard_normal((n,2)),lo,h)*np.exp(-6.9*t/(sec*m))[:,None]*a
    o[:int(.01*SR)]*=np.linspace(0,1,int(.01*SR))[:,None]; return np.vstack([np.zeros((int(pre*SR),2)),o/np.sqrt((o**2).sum(0))])
D=9.6; N=int(D*SR); T=np.arange(N)/SR; con=lambda x,h:np.stack([fftconvolve(x[:,c],h[:,c])[:N] for c in(0,1)],1)
def put(b,x,at,g,pan=0):
    i=int(at*SR); n=min(len(x),N-i); 
    if n>0: b[i:i+n,0]+=x[:n]*g*np.sqrt((1-pan)/2)*1.41; b[i:i+n,1]+=x[:n]*g*np.sqrt((1+pan)/2)*1.41
A,B,C=.25,1.85,3.45     # when each line starts
def lead(v,key,at,L,h,b,tgt,fm=.94):
    x=shape(v,key,tgt,.75,L,h,fm,1.6,.006); low=f(x,None,240); x=np.tanh((x+low*.25)*2.6)*.33; x=f(x,60)+f(x,900,2600)*.8+f(x,2600,6000)*1.0; put(b,x,at,1); return x
def master(y,name,lufs=-15):
    y=f(y,42); e=np.sqrt(np.convolve((y**2).mean(1),np.ones(2400)/2400,'same')); th=.35*e.max(); y*=np.convolve(np.where(e>th,(th+(e-th)/2)/np.maximum(e,1e-6),1),np.ones(960)/960,'same')[:,None]; y=np.tanh(nm(y)*1.5); y*=(1-sm(D-1.2,D-.05,T))[:,None]; sf.write('t.wav',nm(y)*.9,SR); subprocess.run(f'ffmpeg -y -loglevel error -i t.wav -af loudnorm=I={lufs}:TP=-1.2:LRA=14 -ar 48000 {name}.wav',shell=True,check=True)
b=np.zeros((N,2)); lead('am_onyx','lead_h',A,1.25,1.2,b,80); lead('am_onyx','lead_h',B,1.32,1.5,b,76); lead('am_onyx','lead_e',C,1.1,.1,b,78); lead('am_onyx','lead_d',C+1.2,1.55,1.7,b,67); sub=np.stack([f(np.interp(np.arange(N)*1.0,np.arange(N),b[:,0]),None,150)]*2,1)*.22; hall=ir(5.0,.35,.06,3); master(b+sub+con(f(b,180),hall)*.20,'hail')
