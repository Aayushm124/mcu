# The capital: a dark city on a stepped hill, and the castle on top, in 12 pieces that rise one by one in the opening
STONE,DARK,PALE,GREEN='#59625f','#39413f','#78827e','#2fe07c'
def city_on_steps(L,lamps=True):
    q=L.r/(L.R*.98); u=(q*7-1).clip(0); st=.115*(1-np.floor(u)/6-step(.0,.16,u%1)/6+1/6).clip(0,1); st=np.where(q>1,0,st); mt=mounts(L,.07,5)*step(.75,1.1,q)
    prep(L,.035,st+mt,['#2c3f2e','#3d5239','#54634a','#666f63'],'#4a534f','#2c342b',edge=.02); L.keep[:]=(q<.29); paint(L,q<.285,'#454d4a',.85); H=lambda n:1.035+.115*(1-(n-2)/6)
    for n in range(2,7):
        r=n/7*L.R*.98; b=H(n)
        for a,c,g in ring(int(r*6.283/.0125),r-.003):
            if L.tree.query(unit(L.a+a*L.e1+c*L.e2))[0]<.012: put(L,BOX,a,c,-.012,(.0045,.0135,.023),PALE,g,base=b)
        for a,c,g in ring(4+n*2,r-.003,.3*n): put(L,TAPER,a,c,-.012,(.014,.014,.040),STONE,g,-2.35,base=b); put(L,BOX,a,c,.0275,(.0085,.0085,.002),DARK,g,base=b)
        if lamps:
            for a,c,g in ring(int(r*6.283/.03),r+.004,.1): put(L,BALL,a,c,-.002,.0021,'#ffc27a',0,1.5)
    houses(L,.0125,.0082,['#7b8480','#8a918c','#6a726e'],['#2f4a3f','#2b3634','#3b3a36'],r0=.066,r1=L.R*.86,fill=.9,edge=.02,mask=lambda i:np.abs((q[i]*7)%1-.5)<.33); scatter(L,CONIFER,.016,.026,PINE,.5,mask=lambda i:q[i]>.98,slope=1.4)
    return 1.035+.115
RISE=[] # height of every piece of the castle, shortest first. The last one is the keep
def mountain_fort(L,b):
    # a mountain of square black towers around one great keep, green light burning between them
    r=np.random.default_rng(12); sp=.0165; put(L,CYL,0,0,-.02,(.122,.122,.026),DARK,base=b); T=[]
    for i in range(-3,4):
        for j in range(-3,4):
            x,y=i*sp,j*sp; d=np.hypot(x,y)
            if d>.0575 or max(abs(i),abs(j))<2: continue
            T.append((.034+.145*np.exp(-((d-.03)/.017).clip(0)**1.2)*r.uniform(.55,1.08),x,y))
    for i,j in((-1,-1),(1,-1),(-1,1),(1,1)): T.append((.138+.03*r.random()+(.02 if j>0 else 0),i*sp*1.12,j*sp*1.12))
    T.sort(); PIECES=12
    def tower(x,y,h,w,g,strips):
        n0=len(L.inst); c=[STONE,DARK,'#4b5451'][r.integers(3)]
        put(L,BOX,x,y,-.004,(w,w,h),c,0,-2.42,base=b); put(L,BOX,x,y,h-.004,(w*1.07,w*1.07,.0028),PALE,0,base=b); put(L,TAPER,x,y,h-.002,(w*.84,w*.84,h*.17),c,0,-2.3,base=b)
        if h>.075: put(L,PYR,x,y,h*1.165-.003,(w*.55,w*.55,h*.2),DARK,0,base=b)
        for a,e in strips:
            put(L,BOX,x+a*w*.5,y+e*w*.5,.004,(.0014 if a else .0026,.0014 if e else .0026,h*r.uniform(.5,.85)),GREEN,0,.7,base=b)
        for q in range(n0,len(L.inst)): L.inst[q]=L.inst[q]+(g,)
    for n,(h,x,y) in enumerate(T):
        g=min(PIECES-2,n*(PIECES-1)//len(T)); tower(x,y,h,sp*r.uniform(.9,1.0),42+g,[s for s in((1,0),(-1,0),(0,1),(0,-1)) if r.random()<.42])
    n0=len(L.inst); k=lambda t,z,s,c,gl=0,x=0,y=0: put(L,t,x,y,z,s,c,0,gl,base=b)
    k(BOX,-.004,(.033,.033,.205),STONE,-2.4); k(BOX,.20,(.0355,.0355,.0032),PALE); k(BOX,.203,(.026,.026,.06),STONE,-2.4); k(BOX,.262,(.0278,.0278,.0028),PALE); k(TAPER,.264,(.020,.020,.038),DARK,-2.5); k(PYR,.301,(.0128,.0128,.066),DARK)
    for a in(-1,1):
        for e in(-1,1): k(BOX,.20,(.0066,.0066,.034),DARK,0,a*.0144,e*.0144); k(PYR,.233,(.0066,.0066,.026),DARK,0,a*.0144,e*.0144); k(BOX,.11,(.0026,.0026,.092),GREEN,.75,a*.0162,e*.0162)
    for q in range(n0,len(L.inst)): L.inst[q]=L.inst[q]+(42+PIECES-1,)
    for g in range(42,42+PIECES): RISE.append(round(float(max(np.linalg.norm(i[1])+i[4][2] for i in L.inst if len(i)==8 and i[7]==g)-b),3))
def doomstadt(L): mountain_fort(L,city_on_steps(L))
