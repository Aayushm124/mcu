# shared maths: which land is where (map.npz), an even grid of points on a ball, noise
import json,struct,os,numpy as np
from scipy.spatial import cKDTree
unit=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
R=720; S=1.35  # padded cube faces
FACES=[np.array(m,float) for m in ([[0,0,-1],[0,1,0],[1,0,0]],[[0,0,1],[0,1,0],[-1,0,0]],[[1,0,0],[0,0,-1],[0,1,0]],[[1,0,0],[0,0,1],[0,-1,0]],[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,1,0],[0,0,-1]])]
def lookup(maps,d):
    out=np.zeros(len(d),np.uint8); a=np.stack([d@F[2] for F in FACES]); k=a.argmax(0)
    for i,F in enumerate(FACES):
        m=k==i; q=d[m]@F.T; xy=((q[:,:2]/q[:,2:])/S*.5+.5)*R; xy=np.clip(xy.astype(int),0,R-1); out[m]=maps[i][xy[:,1],xy[:,0]]
    return out
def geodesic(n):
    g=(1+5**.5)/2; V=unit(np.array([[-1,g,0],[1,g,0],[-1,-g,0],[1,-g,0],[0,-1,g],[0,1,g],[0,-1,-g],[0,1,-g],[g,0,-1],[g,0,1],[-g,0,-1],[-g,0,1]],float))
    F=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]]
    I,J=np.meshgrid(np.arange(n+1),np.arange(n+1),indexing='ij'); m=I+J<=n; i,j=I[m],J[m]; idx=-np.ones((n+1,n+1),int); idx[m]=np.arange(m.sum())
    t=[]; a,b=np.nonzero(I+J<n); t.append(np.stack([idx[a,b],idx[a+1,b],idx[a,b+1]],1)); a,b=np.nonzero(I+J<n-1); t.append(np.stack([idx[a+1,b],idx[a+1,b+1],idx[a,b+1]],1)); t=np.vstack(t)
    P=[];T=[];o=0
    for f in F:
        A,B,C=V[f]; w=np.stack([n-i-j,i,j],1)/n
        # even spacing: tangent-corrected weights
        p=unit(w[:,:1]*A+w[:,1:2]*B+w[:,2:]*C); P.append(p); T.append(t+o); o+=len(p)
    P=np.vstack(P);T=np.vstack(T); _,first,inv=np.unique(np.round(P,6),axis=0,return_index=True,return_inverse=True)
    return P[first],inv.reshape(-1)[T]
rng0=np.random.default_rng(7); PERM=rng0.permutation(512); PERM=np.concatenate([PERM,PERM,PERM]); GR=unit(rng0.normal(size=(512,3)))
def noise(p):
    i=np.floor(p).astype(int); f=p-i; i&=511; u=f*f*f*(f*(f*6-15)+10); r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):
                g=GR[PERM[PERM[PERM[(i[:,0]+a)&511]+((i[:,1]+b)&511)]+((i[:,2]+c)&511)]]
                w=(u[:,0] if a else 1-u[:,0])*(u[:,1] if b else 1-u[:,1])*(u[:,2] if c else 1-u[:,2])
                r=r+w*(g*(f-[a,b,c])).sum(1)
    return r*1.6
def fbm(p,f=4,o=5,g=.5):
    r=0;a=1;s=0
    for k in range(o): r=r+a*noise(p*f+k*17.3); s+=a; a*=g; f*=2.03
    return r/s
def ridged(p,f=4,o=5):
    r=0;a=1;s=0;w=1
    for k in range(o): n=(1-np.abs(noise(p*f+k*11.7))*1.5).clip(0,1)**2; r=r+a*n*w; w=n; s+=a; a*=.5; f*=2.05
    return r/s
def step(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def hexc(h): h=h.lstrip('#'); c=np.array([int(h[i:i+2],16) for i in(0,2,4)])/255; return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
