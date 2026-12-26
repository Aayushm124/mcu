"""
Makes public/audio/battleworld-assembles.mp3: stone, energy and light for the scene where the globe is put together.

  pip install numpy scipy soundfile      (ffmpeg is needed too)
  python make_hail.py && python make_assembly.py

landings.json says when each land hits, how big it is and where it is. The same times are in LANDS_AT in
src/components/assembly.js: change both together. stone() is the sound of one land. Everything is generated.
"""
import numpy as np,json,soundfile as sf,subprocess
from scipy.signal import butter,sosfilt,fftconvolve
SR=48000; D=12.6; N=int(D*SR); rg=np.random.default_rng(3); P=json.load(open('landings.json')); L=P['land']; PK=P['peak']
T=np.arange(N)/SR; dry=np.zeros((N,2)); hall=np.zeros((N,2)); big=np.zeros((N,2))
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); f=lambda x,a,b=None,o=2: sosfilt(butter(o,(a,b) if b and a else (b or a),'band' if (a and b) else ('low' if b else 'high'),fs=SR,output='sos'),x,axis=0); nz=lambda n:rg.standard_normal(n); nm=lambda x:x/(np.abs(x).max()+1e-9)
def put(bus,x,at,g,pan=0):
    i=int(at*SR); 
    if i<0: x=x[-i:]; i=0
    n=min(len(x),N-i); 
    if n>0: bus[i:i+n,0]+=x[:n]*g*np.sqrt((1-pan)/2)*1.41; bus[i:i+n,1]+=x[:n]*g*np.sqrt((1+pan)/2)*1.41
def lp(x,c,o=2): return sosfilt(butter(o,c,'low',fs=SR,output='sos'),x)
def bp(x,a,b,o=2): return sosfilt(butter(o,(a,b),'band',fs=SR,output='sos'),x)
def stone(w,seed):
    """One land locking into place, w = how heavy (0..1). Plates of rock, so everything sits low:
    they grind along each other, meet in two or three uneven knocks, press the air down, and settle."""
    r=np.random.default_rng(seed); n=int((1.5+1.3*w)*SR); t=np.arange(n)/SR; y=np.zeros(n); z=lambda k=n:r.standard_normal(k)
    for i,(at,g) in enumerate([(0,1),(r.uniform(.028,.05),.62),(r.uniform(.085,.15),.42)]):   # rock never lands flat: corner, corner, face
        k=int(at*SR); q=t[:n-k]; m=len(q); j=1-.10*i
        wob=1+lp(z(m),14)*3.5                                                      # uneven, so it never sounds like a drum
        f=(47+22*(1-w))*(1+1.1*np.exp(-q*30))*j*wob; low=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-q/(.07+.11*w))
        mass=nm(bp(z(m),65,210-40*w))*np.exp(-q/(.07+.11*w)); knock=nm(bp(z(m),170,620-170*w))*np.exp(-q/(.032+.04*w))
        ring=sum(np.sin(2*np.pi*u*q*j+r.random()*6)*np.exp(-q/r.uniform(.02,.07))*r.uniform(.4,1) for u in r.uniform(110,640-200*w,10))/4   # dead, inharmonic, like a boulder
        y[k:]+=np.clip(q/.0025,0,1)*(np.tanh(low*2.4)*.27+mass*1.0+knock*1.15+ring*.85)*g
    dull=nm(bp(z(),350,1100))*np.exp(-t/.016)*.34; y+=dull                          # just enough edge to place the hit
    for c in np.concatenate([.05+r.exponential(.22,int(9+14*w))]):                  # broken pieces rolling to a stop, dull and heavy
        k=int(c*SR); m=int(.09*SR)
        if k+m<n: q=t[:m]; y[k:k+m]+=(np.sin(2*np.pi*r.uniform(140,520)*q)+nm(bp(z(m),150,850))*.8)*np.clip(q/.002,0,1)*np.exp(-q/r.uniform(.012,.03))*.30*np.exp(-c*2.6)*r.uniform(.3,1)
    def grind(d,up):    # stone dragged over stone: it sticks and slips
        m=int(d*SR); u=np.arange(m)/m; rate=(16+22*u if up else 30-20*u)*(1+lp(z(m),9)*4); ph=np.cumsum(rate)/SR; slip=np.exp(-(ph%1)*5.5); return nm((nm(bp(z(m),70,260))+nm(bp(z(m),200,900))*.55)*(.22+slip))*(u**2.0 if up else (1-u)**2.2*np.clip(u/.02,0,1))
    d=.34+.30*w; pre=grind(d,True)*(.20+.16*w); post=grind(.35+.35*w,False)*.13; y[int(.06*SR):int(.06*SR)+len(post)]+=post[:n-int(.06*SR)]
    pre[-240:]*=np.linspace(1,0,240); return np.tanh(np.concatenate([pre,y*.85])*1.3),d
def whoosh(n,lo,hi):   # something large passing in the dark
    u=np.arange(n)/n; a=f(nz(n),lo,lo*2.2); b=f(nz(n),hi*.5,hi); return nm(nm(a)*np.sin(np.pi*u)**2+nm(b)*np.sin(np.pi*np.clip(u*1.25-.25,0,1))**3*.35)
doom=[p for p in P['pieces'] if 'Doomstadt' in p['name']][0]; d=np.array(doom['n']); 
hits=sorted([p for p in P['pieces'] if p is not doom],key=lambda p:p['t'])
dry_b=dry; dry=np.zeros((N,2)); hall_b=hall; hall=np.zeros((N,2)); duck=np.ones(N)
for i,p in enumerate(hits):
    w=min(1,(p['area']/.55)**.7); x,pre=stone(w,i+5); x=x*np.where(np.arange(len(x))/SR-pre<.12,1,np.exp(-np.clip(np.arange(len(x))/SR-pre-.12,0,9)*(9*sm(4.2,6.2,p['t'])))); early=1-sm(4.2,6.2,p['t']); pan=float(np.clip(p['n'][0]*.75,-.8,.8)); g=(.26+.34*w)*(.42+.58*early); put(dry,x,p['t']-pre,g,pan); put(hall,f(x,55),p['t']-pre,g*.75,pan*.6)
    if w>.42 or early>.6: put(hall,whoosh(int(.85*SR),130+120*(1-w),1100),p['t']-.88,.14+.1*w,pan)
hitD,hitH=dry,hall; dry,hall=dry_b,hall_b
for p in hits+[doom]: duck*=1-.6*np.where(T>=p['t']-.01,np.exp(-(T-p['t'])/.16),0)*(.5+.5*min(1,p['area']/.4))
# the energy: a hum that thickens with every land it holds, then holds its breath
full=np.interp(T,[0]+[p['t'] for p in hits],np.concatenate([[0],np.cumsum([p['area'] for p in hits])])/sum(p['area'] for p in hits)); full=np.convolve(full,np.ones(9600)/9600,'same')
env=.62*(.10*sm(1.1,2.2,T)+.75*full**1.6)*(1-.9*sm(6.35,6.6,T))*(1-sm(L-.12,L-.03,T)); vib=1+.0025*np.sin(2*np.pi*.7*T)
hum=sum(np.sin(2*np.pi*np.cumsum(k*vib*(1+.06*full))/SR+i)*a for i,(k,a) in enumerate([(36.7,.7),(55,.8),(73.4,.6),(73.9,.5),(110,.32),(146.8,.2),(220.6,.09)])); air=np.stack([f(nz(N),90,420),f(nz(N),90,420)],1); air/=air.std(); trem=.75+.25*np.sin(2*np.pi*np.cumsum(5+9*full)/SR)
dry+=((nm(hum)*.42*trem)[:,None]+air*.05)*env[:,None]
gr=np.zeros((N,2))
for c in(0,1):
    k=nz(N); ph=np.cumsum((7+9*full)*(1+f(nz(N),None,5)*6))/SR; gr[:,c]=(nm(f(k,60,230))+nm(f(nz(N),200,800))*.4)*(.35+np.exp(-(ph%1)*4))
dry+=gr/np.abs(gr).max()*(.20*sm(1.9,3.2,T)*(.45+.55*full)*(1-sm(6.35,6.6,T))+.16*sm(6.55,L-.1,T)*(T<L-.04))[:,None]
rise=np.stack([f(nz(N),500,5200),f(nz(N),500,5200)],1); rise/=rise.std(); hall+=rise*(.035*(sm(3.2,6.35,T)**2.6)*(1-sm(6.33,6.5,T)))[:,None]
for at,g in((.15,.16),(1.15,.30)): n=int(.9*SR); u=np.arange(n)/SR; put(hall,nm(f(nz(n),70,260))*np.clip(u/.10,0,1)*np.exp(-u*4.5),at,g)   # the spark breathes
n=int(1.0*SR); u=np.arange(n)/SR; put(hall,nm(f(nz(n),110,1500))*np.clip(u/.03,0,1)*np.exp(-u*5),1.17,.12)
# Doom's land comes down: weight, a gap of nothing, then the biggest hit of all
n=int(1.0*SR); u=np.arange(n)/n; fall=nm(f(nz(n),32,130))*u**2.4+nm(f(nz(n),200,900))*u**3.5*.25; fall*=np.clip((1-u)*n/(.02*SR),0,1); put(dry,fall,L-1.09,.34); put(hall,fall,L-1.09,.2)
x,pre=stone(1,99); x2,pre2=stone(.8,98); put(dry,x,L-pre,1.15); put(dry,x2,L-pre2+.018,.5,.4); y3,p3=stone(.9,97); put(dry,y3,L-p3+.03,.45,-.4); put(big,f(x,40),L-pre,1.0)
n=int(3.2*SR); u=np.arange(n)/SR; low=nm(f(nz(n),26,95))*np.exp(-u*2.2)*np.clip(u/.006,0,1)*.7+nm(f(nz(n),110,520))*np.exp(-u*2.6)*.7; put(dry,low,L,.38); put(big,f(low,60),L,.3)
# the borders weld: sizzling light running over the globe
n=int(1.35*SR); u=np.arange(n)/n; siz=nm(f(nz(n),2600,9000))*(.35+.65*(rg.random(n//240+1).repeat(240)[:n]>.55))*np.sin(np.pi*u**.7)**1.3; put(hall,siz,L+.02,.16,-.3); put(dry,siz[::-1]*.7,L+.05,.12,.4)
for c in np.sort(rg.random(70))**.8*1.25: m=int(.03*SR); q=np.arange(m)/SR; put(hall,f(nz(m),1500,7000)*np.exp(-q/.003),L+.05+c,.16*rg.random(),rg.uniform(-.8,.8))
# the light: open fifths, like far-off voices, swelling until there is nothing but white
sw=np.where(T<PK,sm(L+.12,PK,T)**1.9,np.exp(-(T-PK)*1.0)); ch=np.zeros((N,2))
for k,a in((73.42,.9),(110,.9),(146.83,1),(220,.9),(293.66,.75),(440,.45),(587.33,.28),(880,.10)):
    for v in range(4):
        fr=k*(1+(v-1.5)*.0028)*(1+.0032*np.sin(2*np.pi*(4.6+v*.33)*T+v)); ph=2*np.pi*np.cumsum(fr)/SR+v*1.7; w=sum(np.sin(ph*h)/h**1.15 for h in range(1,9) if k*h<6000); pan=(v-1.5)/1.9; ch[:,0]+=w*a*(1-pan)/2; ch[:,1]+=w*a*(1+pan)/2
ah=f(ch,560,900)*1.5+f(ch,980,1350)*1.2+f(ch,2300,3200)*.8+f(ch,60,420)*.4; ah/=np.abs(ah).max(); hall+=ah*(sw*1.25)[:,None]; dry+=ah*(sw*.8)[:,None]
glow=np.stack([f(nz(N),3000,11000),f(nz(N),3000,11000)],1); glow/=glow.std(); hall+=glow*(.13*sm(L+.3,PK,T)**3*(1-sm(PK,PK+.5,T)))[:,None]
n=int(2.6*SR); u=np.arange(n)/SR; put(big,nm(f(nz(n),30,160))*np.clip(u/.16,0,1)*np.exp(-u*1.9),PK-.12,.34)
q=.09*sm(PK+.6,PK+2.2,T); dry+=(nm(hum)*q*(.8+.2*np.sin(2*np.pi*T/3)))[:,None]
dry*=np.convolve(duck,np.ones(480)/480,'same')[:,None]; dry+=hitD; hall+=hitH
def ir(sec,hi):
    n=int(sec*1.2*SR); t=np.arange(n)/SR; o=np.zeros((n,2))
    for lo,h,m,a in((45,250,1,1),(250,1100,.85,.9),(1100,3600,.55,.6),(3600,10000,.3,hi)): o+=f(rg.standard_normal((n,2)),lo,h)*np.exp(-6.9*t/(sec*m))[:,None]*a
    return np.vstack([np.zeros((int(.03*SR),2)),o/np.sqrt((o**2).sum(0))])
conv=lambda x,h:np.stack([fftconvolve(x[:,c],h[:,c])[:N] for c in(0,1)],1)
y=dry+f(conv(hall,ir(2.4,.45)),240)*.30+f(conv(hall,ir(3.4,.05)),None,420)*.20+hall*.35+conv(big,ir(5.2,.2))*.45; y=f(y,32)
e=np.sqrt(np.convolve((y**2).mean(1),np.ones(2400)/2400,'same')); th=.20*np.sqrt(np.max(e)/.45); y*=np.convolve(np.where(e>th,(th+(e-th)/2.0)/np.maximum(e,1e-6),1),np.ones(960)/960,'same')[:,None]; y=np.tanh(y/np.abs(y).max()*1.9); y*=(1-sm(D-.9,D-.05,T))[:,None]
sf.write('a_.wav',y/np.abs(y).max()*.9,SR); subprocess.run('ffmpeg -y -loglevel error -i a_.wav -af loudnorm=I=-15:TP=-1.2:LRA=16 -ar 48000 asm2.wav',shell=True,check=True)
# the voice comes in as the light clears, 9.35 s after the start (its first line is at 9.6: LINES in assembly.js)
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','asm2.wav','-i','hail.wav','-filter_complex',"[0]volume='if(lt(t,8.8),1,max(0.7,1-(t-8.8)*0.4))':eval=frame,apad=whole_dur=17.4[a];[1]volume=.80,adelay=9350|9350[b];[a][b]amix=inputs=2:normalize=0:duration=longest,alimiter=limit=0.95:level=0,atrim=0:17.4,afade=t=out:st=16.4:d=1[o]",'-map','[o]','-b:a','128k','../../public/audio/battleworld-assembles.mp3'],check=True)
