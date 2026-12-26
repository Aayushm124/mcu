"""
Builds the Battleworld globe: ground, cliffs, plants and buildings of all 41 lands.

  pip install numpy scipy
  python3 tools/world/build.py 170 public/models/battleworld.bin          # computers
  python3 tools/world/build.py 95 public/models/battleworld-phone.bin .5  # phones: coarser ground, half the plants

How a land looks is in lands.py, the golden wall in shield.py. The site reads the result with src/components/globeWorld.js.
"""
import sys,time; from base import *
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; N=int(sys.argv[1]); OUT=sys.argv[2]
BOX,CYL,CONE,DOME,GABLE,PYR,RING,TAPER,CONIFER,TREE,PALM,DEAD,FERN,ROCK,SPIKE,TCYL,BALL=range(17)
ids=np.load(HERE+'map.npz')['ids']; P,T=geodesic(N)
warp=np.stack([fbm(P*1.0+s,9,3) for s in(0,31,67)],1)*.022
tc=unit(P[T].mean(1)); tw=unit((P+warp)[T].mean(1)); tid=lookup(ids,tw)
tm=time.time()
class Land: pass
def make(k):
    t=T[tid==k]
    # keep only real pieces, not crumbs
    u,inv=np.unique(t,return_inverse=True); q=inv.reshape(-1,3); e=np.vstack([q[:,:2],q[:,1:]])
    n,l=connected_components(coo_matrix((np.ones(len(e)),e.T),shape=(len(u),)*2)); cnt=np.bincount(l[q[:,0]]); q=q[cnt[l[q[:,0]]]>max(250,cnt.max()*.06)]
    u2,inv=np.unique(q,return_inverse=True); L=Land(); L.k=k; L.q=inv.reshape(-1,3); L.p=P[u[u2]].copy()
    # rim edges = edges used once
    E=np.vstack([L.q[:,[0,1]],L.q[:,[1,2]],L.q[:,[2,0]]]); key=np.sort(E,1)@[1<<20,1]; _,f,c=np.unique(key,return_index=True,return_counts=True); L.rim=E[f[c==1]]
    rv=np.unique(L.rim); nx=[[] for _ in range(len(L.p))]
    for a,b in L.rim: nx[a].append(b); nx[b].append(a)
    A=np.array([(nx[v]+nx[v])[:2] for v in rv]); p=L.p
    for _ in range(5): p[rv]=unit(p[rv]*.4+p[A].mean(1)*.6)
    # pull the rim back from the border so the light shows between lands
    s=np.zeros_like(p); c=np.zeros(len(p))
    for a,b in((0,1),(1,2),(2,0)):
        np.add.at(s,L.q[:,a],p[L.q[:,b]]); np.add.at(s,L.q[:,b],p[L.q[:,a]]); np.add.at(c,L.q[:,a],1); np.add.at(c,L.q[:,b],1)
    dirn=unit(s/c[:,None]-p); tr=cKDTree(p[rv]); 
    p[rv]=unit(p[rv]+unit(np.array([dirn[rv][i].mean(0) for i in tr.query(p[rv],5)[1]]))*.0062)
    d=tr.query(p)[0]; L.rv=rv; L.d=d; L.c=unit(p.mean(0)); i=d.argmax(); L.R=d[i]
    L.e1=unit(np.cross([0,1,0],L.c)); L.e2=np.cross(L.c,L.e1); L.a=p[i]; L.tree=cKDTree(p); L.n=len(p)
    L.x=(p-L.a)@L.e1; L.y=(p-L.a)@L.e2; L.r=np.hypot(L.x,L.y); L.rng=np.random.default_rng(k*13+1); L.inst=[]; L.flat=[]; return L
# ---- ground shapes. Each returns height above the land's own level
def hills(L,a,f=5): return a*(fbm(L.p+L.k,f,5)*.9+.25)
def mounts(L,a,f=4): return a*ridged(L.p+L.k,f,6)*(.45+.75*step(-.3,.4,fbm(L.p+L.k*3,3,2)))
def mesas(L,a,f=7):
    n=fbm(L.p+L.k,f,4)*1.6+.45; s=5; q=np.floor(n*s)/s; r=n*s-np.floor(n*s); return a*(q+step(.72,1,r)/s).clip(0,1.1)
def dunes(L,a,f=70): w=fbm(L.p+L.k,6,3)*2.4; s=np.sin((L.x*.8+L.y*.6)*f+w*3); return a*((1-np.abs(s))**1.5*.35*(.4+step(-.3,.3,w))+.5*(fbm(L.p,5,3)+.3))
def craters(L,a,n=26):
    h=hills(L,a*.45,8)
    for _ in range(n):
        i=L.rng.integers(L.n); r=L.rng.uniform(.012,.045); x=np.linalg.norm(L.p-L.p[i],axis=1)/r
        h+=a*r*14*(-.5*(1-step(0,.95,x))+.34*np.exp(-((x-1)/.2)**2))
    return h
def flat(L,a): return a*(fbm(L.p+L.k,8,3)*.5+.2)
def at(L,x,y): 
    q=unit(L.a+x*L.e1+y*L.e2); return np.linalg.norm(L.p-q,axis=1)
def volcano(h,L,x,y,r,a):
    q=at(L,x,y)/r; c=a*np.exp(-q*2.1)*(1+.22*ridged(L.p,14,3)); lip=a*np.exp(-.17*2.1); h=np.maximum(h,np.where(q<.17,lip*.72,c)); return h,q<.165
# ---- placing things
def put(L,t,x,y,z,s,col,yaw=0,glow=0,base=None,o=None):
    q=unit((L.a if o is None else o)+x*L.e1+y*L.e2); d,i=L.tree.query(q); r=(L.lvl+L.h[i] if base is None else base)+z
    s=(s,s,s) if np.isscalar(s) else s; L.inst.append((t,q*r,q,yaw,s,hexc(col) if isinstance(col,str) else col,glow))
def pts(L,sp,jit=.8,edge=.012,rot=0,mask=None):
    g=np.arange(-.75,.75,sp); X,Y=np.meshgrid(g,g); X=X.ravel(); Y=Y.ravel(); c,s=np.cos(rot),np.sin(rot)
    j=L.rng.uniform(-.5,.5,(2,len(X)))*sp*jit; X=X+j[0]; Y=Y+j[1]; X,Y=c*X-s*Y,s*X+c*Y
    q=unit(L.a+X[:,None]*L.e1+Y[:,None]*L.e2); d,i=L.tree.query(q); ok=(d<sp*.9)&(L.d[i]>edge)&(L.wet[i]<.3)&(L.hot[i]<.2)&(np.abs(L.keep[i])<.5)
    if mask is not None: ok&=mask(i)
    return q[ok],i[ok],X[ok],Y[ok]
def var(L,cols,v=.18): c=hexc(cols[L.rng.integers(len(cols))]); return c*(1+L.rng.uniform(-v,v))
def scatter(L,t,sp,size,cols,asp=.6,jit=.9,edge=.01,slope=.9,clump=None,mask=None,glow=0,sink=.002,cap=9e9):
    q,i,X,Y=pts(L,sp,jit,edge,L.rng.uniform(0,3),mask); n=fbm(q+L.k*5,7,3) if clump is not None else None; m=0
    for a in range(len(q)):
        if L.sl[i[a]]>slope or (clump is not None and n[a]<clump+L.rng.uniform(-.08,.08)): continue
        s=size*L.rng.uniform(.65,1.35); w=s*asp*L.rng.uniform(.85,1.2); L.inst.append((t,q[a]*(L.lvl+L.h[i[a]]-sink),unit(q[a]+L.rng.normal(0,.05,3)),L.rng.uniform(0,6.3),(w,w,s),var(L,cols),glow)); m+=1
        if m>=cap: break
def city(L,sp,lo,hi,cols,r0=0,r1=9,rot=.2,win=-.5,core=.12,fill=.93,street=4,kinds=(BOX,),jit=.12,asp=.78,mask=None,edge=.012,roof=None):
    q,i,X,Y=pts(L,sp,jit,edge,rot,mask); c,s=np.cos(-rot),np.sin(-rot); gx=np.round((c*X-s*Y)/sp).astype(int); gy=np.round((s*X+c*Y)/sp).astype(int)
    for a in range(len(q)):
        r=np.hypot(X[a],Y[a])
        if r<r0 or r>r1 or L.sl[i[a]]>.75 or (street and (gx[a]%street==0 or gy[a]%(street+1)==0)) or L.rng.random()>fill: continue
        b=np.exp(-(r/core)**2); h=lo+(hi-lo)*(b*.75+.25*(1-b)*.35)*L.rng.random()**1.4+lo*.5*L.rng.random(); w=sp*asp*L.rng.uniform(.75,1.08); w2=sp*asp*L.rng.uniform(.75,1.08)
        t=kinds[L.rng.integers(len(kinds))]; col=var(L,cols,.2); z=L.lvl+L.h[i[a]]-.004; L.inst.append((t,q[a]*z,q[a],rot,(w,w2,h+.004),col,win if t in(BOX,TAPER,CYL,TCYL) else 0))
        if t==BOX and h>.035 and L.rng.random()<.6: L.inst.append((BOX,q[a]*(z+h+.003),q[a],rot,(w*.62,w2*.62,h*L.rng.uniform(.15,.4)),col*1.05,win)) # set-backs
        elif t==BOX and roof: L.inst.append((GABLE,q[a]*(z+h+.003),q[a],rot+(L.rng.random()<.5)*1.571,(w*1.15,w2*1.15,min(w,w2)*.6),var(L,roof),0))
def houses(L,sp,size,walls,roofs,r0=0,r1=9,fill=.8,rot=None,mask=None,edge=.015):
    q,i,X,Y=pts(L,sp,.5,edge,.4,mask)
    for a in range(len(q)):
        r=np.hypot(X[a],Y[a])
        if r<r0 or r>r1 or L.sl[i[a]]>.6 or L.rng.random()>fill: continue
        yw=L.rng.choice([0,1.571])+L.rng.normal(0,.15)+(0 if rot is None else rot); s=size*L.rng.uniform(.8,1.25); z=L.lvl+L.h[i[a]]-.003
        L.inst.append((BOX,q[a]*z,q[a],yw,(s,s*1.45,s*.85),var(L,walls),-.35)); L.inst.append((GABLE,q[a]*(z+s*.85),q[a],yw,(s*1.2,s*1.6,s*.8),var(L,roofs),0))
def ring(n,r,o=0): return [(r*np.cos(a),r*np.sin(a),a) for a in np.arange(n)*2*np.pi/n+o]
def wall(L,r,h,w,col,n=None,towers=0,x=0,y=0,tcol=None,roof=None,z=0,base=None):
    n=n or int(max(10,r*2*np.pi/.02))
    for a,b,g in ring(n,r): put(L,BOX,x+a,y+b,z-.012,(w,r*6.6/n,h+.012),col,g,base=base)
    for a,b,g in ring(towers,r):
        put(L,CYL,x+a,y+b,z-.012,(w*2.6,w*2.6,h*1.5+.012),tcol or col,g,base=base)
        if roof: put(L,CONE,x+a,y+b,z+h*1.5,(w*3.2,w*3.2,h*1.1),roof,g,base=base)
def castle(L,s,wal,roof,x=0,y=0,z=0,glow=-2.45,base=None):
    p=lambda t,a,b,c,sz,col,g=0,yw=0: put(L,t,x+a*s,y+b*s,z+c*s,tuple(q*s for q in sz),col,yw,g,base=base)
    p(BOX,0,0,-.1,(.62,.5,.75),wal,glow); p(BOX,0,0,.65,(.42,.36,.42),wal,glow); p(PYR,0,0,1.07,(.5,.44,.42),roof)
    p(CYL,0,.02,.5,(.2,.2,1.05),wal,glow); p(CONE,0,.02,1.55,(.27,.27,.62),roof)
    for a,b,h in((-.36,-.3,1.0),(.36,-.3,1.15),(-.36,.3,1.25),(.36,.3,.95),(-.17,-.36,.8),(.17,-.36,.8)): p(CYL,a,b,-.1,(.17,.17,h+.1),wal,glow); p(CONE,a,b,h,(.24,.24,.48),roof)
exec(open(HERE+'lands.py').read())
def finish(L):
    p=L.p; Q=L.q
    top=p*(L.lvl+L.h)[:,None]; fn=np.cross(top[Q[:,1]]-top[Q[:,0]],top[Q[:,2]]-top[Q[:,0]]); nn=np.zeros_like(top)
    for a in range(3): np.add.at(nn,Q[:,a],fn)
    nn=unit(nn); col=L.col.copy()
    # walls: rings going down and tucking in
    rv=L.rv; ix=-np.ones(L.n,int); ix[rv]=np.arange(len(rv)); inn=unit(L.a+L.c-p[rv]); rows=9; W=[];C=[];D=L.lvl+L.h[rv]
    rock=hexc(L.rock); 
    for r in range(rows):
        f=r/(rows-1); rad=D*(1-f)+.80*f; q=unit(p[rv]+inn*(.002*(r>0)+.05*f**1.5)); n=fbm(q*1+f*.6,26,3); n2=fbm(q,60,2)
        q=unit(q+inn*((n*.030+n2*.010)*(0 if r==0 else 1))[:,None]); W.append(q*(rad+(n2*.010 if 0<r<rows-1 else 0))[:,None])
        band=.75+.5*noise(np.stack([rad*55,n*2,q[:,0]*2],1)); soil=step(.0,.03,D-rad); c=(hexc(L.soil)*(1-soil[:,None])+rock*soil[:,None])*band[:,None]*(1-.45*f); C.append(c if r else c*.9)
    m=len(rv); a,b=ix[L.rim[:,0]],ix[L.rim[:,1]]; F=[]
    _,pc=connected_components(coo_matrix((np.ones(len(a)),(a,b)),shape=(m,m))); mid=np.stack([np.bincount(pc,p[rv][:,i])/np.bincount(pc) for i in range(3)],1); low=unit(W[-1]); cq=unit(low*.5+unit(mid)[pc]*.5)
    W.append(cq*(.765+.035*fbm(cq,14,3))[:,None]); C.append(C[-1]*.8); W.append(unit(mid)*.74); C.append(np.repeat(C[-1][:1]*.7,len(mid),0)); W=np.vstack(W);C=np.vstack(C).clip(0,1)
    for r in range(rows-1): o=r*m; F+= [np.stack([b+o,a+o,a+o+m],1),np.stack([b+o,a+o+m,b+o+m],1)]
    o=(rows-1)*m; F+=[np.stack([b+o,a+o,a+o+m],1),np.stack([b+o,a+o+m,b+o+m],1),np.stack([b+o+m,a+o+m,rows*m+m+pc[a]],1)]
    F=np.vstack(F); wn=np.zeros_like(W); fn=np.cross(W[F[:,1]]-W[F[:,0]],W[F[:,2]]-W[F[:,0]])
    for a in range(3): np.add.at(wn,F[:,a],fn)
    wn=unit(wn); edge=np.exp(-(L.d/.0065)**1.5); we=np.zeros(len(W)); we[:m]=1; we[m:2*m]=.55; aux=np.vstack([np.stack([L.wet,L.hot,edge],1),np.stack([we*0,we*0,we],1)])
    return np.vstack([top,W]),np.vstack([nn,wn]),np.vstack([col,C]).clip(0,1),aux,Q,F+L.n,m
def quat(up,yaw):
    z=np.array([0,0,1.]); q=np.array([-up[1],up[0],0,1+up[2]]) if up[2]>-.9999 else np.array([1.,0,0,0]); q=q/np.linalg.norm(q); s,c=np.sin(yaw/2),np.cos(yaw/2) # q * rotZ
    x,y,zz,w=q; return np.array([x*c+y*s,y*c-x*s,zz*c+w*s,w*c-zz*s])
THIN=float(sys.argv[3]) if len(sys.argv)>3 else 1
V=[];NN=[];CC=[];AU=[];F=[];o=0;fo=0;I=[];parts=[]
def order(f): f=np.roll(f,0,1); return f[np.argsort(f.min(1),kind='stable')]
for k in range(1,41):
    L=make(k); build(L); v,n,c,a,top,side,m=finish(L); q=unit(v[:L.n]); area=.5*np.linalg.norm(np.cross(q[top[:,1]]-q[top[:,0]],q[top[:,2]]-q[top[:,0]]),axis=1).sum()
    ins=[i for i in L.inst if THIN==1 or i[0] not in(CONIFER,TREE,PALM,DEAD,FERN,ROCK) or L.rng.random()<THIN]
    hi=max([np.linalg.norm(i[1])+i[4][2] for i in ins]+[np.linalg.norm(v,axis=1).max()])
    tall=max([0]+[np.linalg.norm(i[1])+i[4][2]-L.lvl-np.median(L.h[L.r<.05]) for i in ins if unit(i[1])@L.a>.9985])
    parts.append(dict(tall=round(float(tall),3),k=k,a=L.a.round(4).tolist(),c=L.c.round(4).tolist(),area=round(float(area),4),lvl=round(float(L.lvl+np.median(L.h[L.r<.05])),4),ang=round(float(np.arccos((q@L.c).min())),3),top=round(float(hi),3),v=[o,len(v)],t=[fo,len(top)],s=[fo+len(top),len(side)],rim=[o+L.n,m]))
    V.append(v);NN.append(n);CC.append(c);AU.append(a);F+=[order(top)+o,order(side)+o];o+=len(v);fo+=len(top)+len(side); I+=[(i[7] if len(i)==8 else k,)+i[:7] for i in ins]
exec(open(HERE+'shield.py').read()); parts.append(L41)
I.sort(key=lambda i:(i[1],i[0])); inst=np.array([np.concatenate([p,quat(u,y),s,np.clip(c,0,1),[g]]) for _,t,p,u,y,s,c,g in I]); T_=np.array([i[1] for i in I]);K_=np.array([i[0] for i in I]); cnt=[[int(((T_==t)&(K_==k)).sum()) for k in range(54)] for t in range(17)]
V,NN,CC,AU,F=[np.vstack(x) for x in(V,NN,CC,AU,F)]
import gzip
fl=F.astype(np.int64).reshape(-1); dl=np.diff(fl,prepend=0); zz=((dl<<1)^(dl>>63)).astype('<u4')
vp=np.round(V/1.4*32767).astype('<i2'); dv=np.diff(vp.astype(np.int32),axis=0,prepend=0).astype('<i2')
srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,1e-9,1)**(1/2.4)-.055)
sec=[dv.T.reshape(-1).view(np.uint8).reshape(-1,2).T,np.round(NN*127).astype('i1').T,np.round(srgb(CC)*255).astype('u1').T,np.round(AU*255).astype('u1').T,zz.view(np.uint8).reshape(-1,4).T,np.concatenate([np.round(inst[:,:3]/1.6*32767),np.round(inst[:,3:7]*32767),np.round(inst[:,7:10]/.4*65535)-32768,np.round(srgb(inst[:,10:13])*32767),np.round(inst[:,13:]/4*32767)],1).astype('<i2').T.reshape(-1).view(np.uint8).reshape(-1,2).T]
assert np.abs(V).max()<1.4 and np.abs(inst[:,:3]).max()<1.6 and inst[:,7:10].max()<=.4
hd=json.dumps(dict(rise=RISE,verts=len(V),tris=len(F),inst=len(inst),types=cnt,parts=parts)).encode(); hd+=b' '*(-len(hd)%4)
raw=struct.pack('<I',len(hd))+hd+b''.join(np.ascontiguousarray(x).tobytes() for x in sec); open(OUT,'wb').write(gzip.compress(raw,9,mtime=0))
print(len(V),len(F),len(inst),round(time.time()-tm,1),'s',round(len(raw)/1e6,1),'->',round(os.path.getsize(OUT)/1e6,2),'MB')
