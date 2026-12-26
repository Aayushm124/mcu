# how each land looks: ground, colours, plants, buildings, and one thing to remember it by
def prep(L,lvl,h,pal,rock,soil=None,sea=None,flatr=0,flath=None,edge=.03,hot=None,wetcol='#1c5a6e',snow=None):
    L.lvl=1+lvl; h=h*(.25+.75*step(0,edge,L.d)); L.wet=np.zeros(L.n); L.hot=np.zeros(L.n) if hot is None else hot.astype(float); L.keep=np.zeros(L.n)
    if flatr:
        w=1-step(flatr,flatr*1.5,L.r); f=np.percentile(h[L.r<flatr],60) if flath is None else flath; h=h*(1-w)+f*w; L.keep[L.r<flatr]=1; L.fl=f
    if sea is not None: L.wet=(h<sea).astype(float); dep=(sea-h).clip(0); h=np.maximum(h,sea)
    L.h=h; nb=L.tree.query(L.p,13)[1]; gr=(h[nb].max(1)-h[nb].min(1))/(2*np.linalg.norm(L.p[nb]-L.p[:,None],axis=2).max(1)); L.sl=gr; cav=h[nb].mean(1)-h; big=L.tree.query(L.p[:: max(1,L.n//L.n)],60)[1]; cav2=h[big].mean(1)-h
    lo,hi=np.percentile(h,4),np.percentile(h,97); t=((h-lo)/max(hi-lo,1e-4)).clip(0,1)+fbm(L.p+9,16,4)*.35; c=[hexc(x) for x in pal]; m=len(c)-1; t=(t.clip(0,1)*m); i=np.minimum(t.astype(int),m-1); f=(t-i)[:,None]; c=np.array(c); col=c[i]*(1-f)+c[i+1]*f
    r=step(.55,1.05,gr)[:,None]; col=col*(1-r)+hexc(rock)*r*(.85+.5*fbm(L.p,40,2))[:,None]
    if snow is not None: s=(step(snow,snow+.02,h+fbm(L.p,20,3)*.02)*(1-step(.9,1.6,gr)))[:,None]; col=col*(1-s)+.82*s
    col*=(1+.5*fbm(L.p+3,48,3))[:,None]; col*=np.clip(1-cav*55-cav2*14,.45,1.25)[:,None]
    if sea is not None: w=L.wet[:,None]; k=step(0,.02,dep)[:,None]; col=col*(1-w)+w*(hexc(wetcol)*(1-.55*k)+.10*(1-k)*np.array([.3,.8,.8])); sh=((L.wet<.5)&(h<sea+.004))[:,None]; col=np.where(sh,hexc('#c9b27e')*.8,col)
    if L.hot.any(): g=L.hot[:,None]; col=col*(1-g)+g*hexc('#ff5a12')
    L.col=col; L.rock=rock; L.soil=soil or rock
def paint(L,m,c,k=.8): m=m.astype(float)[:,None]*k; L.col=L.col*(1-m)+hexc(c)*m
GRN=['#3f6b2c','#4d7a31','#5b8538','#2f5a2a']; PINE=['#1f4a2c','#29563a','#1a3f2a']
def build(L):
    k=L.k; R=L.rng; fl=lambda:L.lvl+L.fl
    if k==1: # Greenland: wild green badlands, a timber arena
        prep(L,.03,mounts(L,.12,5),['#2f5a22','#4a7d2b','#7da33f','#8d8a5a'],'#5b5a44','#4b3a24',flatr=.06,flath=.03)
        for r,h in((.05,.018),(.042,.012)): wall(L,r,h,.005,'#7a5a34',n=34)
        paint(L,L.r<.04,'#b99a62'); scatter(L,TREE,.018,.026,GRN,.8,clump=-.05); scatter(L,CONIFER,.024,.034,PINE,.5,clump=.0); scatter(L,ROCK,.05,.02,['#6b6a55'],1.3)
        for a,b,g in ring(8,.056): put(L,BOX,a,b,-.004,(.007,.007,.05),'#5d4226',g)
    elif k==2: # Dystopia: a burnt-out city, some of it still on fire
        prep(L,-.01,hills(L,.035,7),['#46403a','#5f564c','#7a6d5e'],'#4d443c','#3a3029',flatr=.05); n0=len(L.inst); city(L,.0225,.014,.075,['#5d564e','#6f665b','#4a443e','#7a6a58'],r0=.052,fill=.72,win=-.05,core=.2,jit=.12,street=4,kinds=(BOX,BOX,TAPER))
        for i in range(n0,len(L.inst)):
            t,p,u,yw,sc,c,g=L.inst[i]
            if R.random()<.3: L.inst[i]=(t,p,unit(u+R.normal(0,.16,3)),yw,(sc[0],sc[1],sc[2]*.75),c*.8,g) # leaning
        scatter(L,BOX,.024,.005,['#5a5148','#49423b'],1.7); scatter(L,BALL,.05,.006,['#ff7a2a'],1,glow=1.2,sink=0); scatter(L,DEAD,.05,.022,['#2f2822'],.7)
        put(L,TAPER,0,0,0,(.085,.085,.035),'#5b534b',.3); put(L,TAPER,0,0,.03,(.055,.055,.05),'#6a6056',.3,-.15); put(L,TAPER,.012,0,.07,(.02,.02,.06),'#5f4a3c',.3,-.3)
    elif k==3: # Domain of Apocalypse: slate ridges, three stepped monoliths
        prep(L,.02,mounts(L,.15,5),['#23262f','#343947','#4b5263','#6b7386'],'#2b2e38',flatr=.085,flath=.04)
        for x,y,s in((0,0,.1),(-.055,-.03,.07),(.055,-.03,.07)):
            for q in range(5): put(L,TAPER,x,y,s*.27*q-.004,(s*(.62-.1*q),s*(.62-.1*q),s*.3),'#3a4152',.4,0); 
            put(L,BOX,x,y,s*1.3,(s*.09,s*.09,s*.55),'#7fa6ff',.4,1.6)
        scatter(L,SPIKE,.03,.05,['#2b303c','#3b4252'],.26,slope=2); city(L,.022,.01,.03,['#363c4a','#2a2e39'],r0=.09,r1=.2,win=-.25,fill=.5,kinds=(TAPER,))
    elif k==4: # Egyptia
        riv=np.abs(L.y*.9+.05*np.sin(L.x*13)+.045); prep(L,-.005,dunes(L,.05),['#b98a4c','#d6ab68','#ecd092'],'#a87c48',flatr=.09); w=(riv<.012)&(L.d>.0); L.h[w]-=.004; L.wet[w]=1; paint(L,riv<.012,'#1f7f86',1); g=(riv<.032)&(riv>=.012); paint(L,g,'#5c8a35',.85)
        for x,y,s in((0,.012,.115),(.085,-.004,.08),(-.075,.02,.066),(.045,.065,.045),(-.04,.068,.04)): put(L,PYR,x,y,-.004,(s,s,s*.66),'#e0bb78',.35)
        for i in range(7): put(L,TAPER,-.06+i*.02,-.028,0,(.005,.005,.03),'#d9b26c',0); put(L,PYR,-.06+i*.02,-.028,.03,(.004,.004,.005),'#ffd37a',0,.6)
        scatter(L,PALM,.011,.02,GRN,.7,edge=.004,mask=lambda i:(riv[i]<.036)&(riv[i]>.014)); city(L,.017,.006,.014,['#d9b47c','#c79d62','#e6c998'],r0=.1,r1=.24,fill=.45,win=-.12,mask=lambda i:riv[i]>.03)
    elif k==5: # Technopolis
        prep(L,.0,flat(L,.012),['#3d4a55','#526472','#6b808f'],'#39444d',flatr=.05); city(L,.02,.012,.14,['#8fb0c4','#6f93ab','#a9c4d2','#4d6c82'],r0=.045,rot=.5,win=-.95,core=.13,kinds=(BOX,TAPER,CYL,TAPER))
        put(L,TCYL,0,0,0,(.05,.05,.15),'#86b7d0',0,-1); put(L,CONE,0,0,.15,(.02,.02,.09),'#d6f3ff',0,.3)
        for z,s in((.06,.085),(.1,.068),(.135,.05)): put(L,RING,0,0,z,(s,s,s),'#4fe0ff',0,1.8)
    elif k==6: # Valley of Doom: red mesas, frontier town
        prep(L,.0,mesas(L,.10,6),['#8a4526','#b1603a','#cf8552','#a8512f'],'#9c4f2e','#7a3a20',flatr=.05,flath=.012); houses(L,.0135,.0085,['#8a6440','#a47b50','#6e4e33'],['#4c3524','#5d4230'],r1=.047,rot=0); L.keep[:]=np.minimum(L.keep,1)
        for i in range(9): put(L,BOX,-.03+i*.0075,.0,0,(.007,.009,.011 if i%2 else .014),['#9a7044','#7d5836','#b08a5c'][i%3],0,-.2); put(L,BOX,-.03+i*.0075,-.019,0,(.007,.009,.012 if i%2 else .009),['#7d5836','#b08a5c','#9a7044'][i%3],0,-.2)
        put(L,CYL,.045,.01,0,(.009,.009,.026),'#6e4e33'); put(L,CONE,.045,.01,.026,(.012,.012,.007),'#4c3524'); scatter(L,ROCK,.03,.013,['#a8512f','#8a4526'],1.4); scatter(L,DEAD,.045,.014,['#6a5a3a','#5d7040'],.8)
    elif k==7: # Spider-Island
        prep(L,-.01,step(.012,.03,L.d)*.02+flat(L,.004),['#4c545c','#5f6870','#707a82'],'#39424a',sea=.008,flatr=0); L.keep[:]=0; city(L,.0165,.012,.11,['#8a929a','#a2988a','#6d7680','#b0aba2','#7b6a60'],rot=.15,win=-.55,core=.1,edge=.03,street=5)
        for _ in range(26):
            a,b=R.uniform(-.09,.09,2); put(L,RING,a,b,R.uniform(.035,.075),(R.uniform(.02,.045),R.uniform(.02,.045),.02),'#eef2f4',R.uniform(0,3),.15)
    elif k==8: # The Regency
        prep(L,.0,mesas(L,.035,6),['#5e7d44','#7b9455','#a7a06d'],'#77594f',flatr=.05); city(L,.021,.01,.05,['#b88a90','#d2b3a6','#a56a74','#e0cbb6'],r0=.05,win=-.45,roof=['#7a3040','#8d4650']); scatter(L,TREE,.03,.016,GRN,.9)
        for q,(w,h) in enumerate(((.05,.05),(.036,.045),(.024,.04),(.012,.03))): put(L,BOX,0,0,[0,.05,.095,.135][q],(w,w,h),'#d9c3a2',.2,-.7)
        put(L,CONE,0,0,.165,(.006,.006,.04),'#ffd98a',0,.7); paint(L,(L.r<.048),'#cfc0a4',.7)
    elif k==9: # King James' England
        f=hills(L,.04,5); prep(L,.01,f,['#4f7a34','#6d9343','#8fa955'],'#7c7663','#5b4a30',sea=.002,flatr=.045,flath=.02); a=np.floor(L.x/.032+fbm(L.p,4,2)).astype(int)*7+np.floor(L.y/.026+fbm(L.p+3,4,2)).astype(int)*13; paint(L,((a%5)==0)&(L.wet<.5)&(L.sl<.4),'#b7a552',.5); paint(L,((a%5)==2)&(L.wet<.5)&(L.sl<.4),'#7d6a3e',.45)
        castle(L,.04,'#a9a18c','#5c5148'); wall(L,.04,.011,.004,'#9c947f',towers=6,roof='#5c5148'); houses(L,.016,.0095,['#e6d9bd','#d8c39c','#f0e6d0'],['#7a4a30','#8f5b38','#5e4030'],r0=.05,r1=.15,fill=.65); scatter(L,TREE,.022,.017,GRN,.95,clump=.03)
    elif k==10: # Weirdworld: one broken island, high above its neighbours
        h=mounts(L,.13,6)+.02; prep(L,.05,h,['#3b2458','#2f8f86','#58c9a5','#b27be0','#e6b4ff'],'#4b3166','#2a1a40',sea=.03,flatr=0,wetcol='#0f8f8a')
        scatter(L,TREE,.017,.028,['#b04fd0','#4fd0a8','#e07ad0','#6a50d8'],.95,clump=-.1); scatter(L,SPIKE,.03,.05,['#7fffe0','#c59bff'],.22,glow=.35,clump=.05,slope=3); scatter(L,FERN,.022,.02,['#2fae8a','#d865c0'],1.4)
        for _ in range(16):
            a,b=R.uniform(-.13,.13,2); z=R.uniform(.10,.2); s=R.uniform(.016,.042); q=unit(L.a+a*L.e1+b*L.e2)
            if L.tree.query(q)[0]>.02: continue
            c=1.0+z+.05; put(L,ROCK,a,b,-s*.5,(s,s,s*1.0),'#5a3a78',R.uniform(0,6),base=c); put(L,DOME,a,b,s*.12,(s*.93,s*.93,s*.22),'#49b58f',base=c)
            for _ in range(3): put(L,TREE,a+R.uniform(-.3,.3)*s,b+R.uniform(-.3,.3)*s,s*.28,(s*.35,s*.35,s*.5),'#c763d8',base=c)
    elif k==11: # K'un-Lun
        h=mounts(L,.17,4); prep(L,.03,h,['#2f6a4c','#4f8f62','#8fae7a','#aaa694'],'#6c7468','#3b4a38',flatr=.05,flath=.085,snow=.13); red,gold,st='#a8322a','#e8b04a','#e6dcc6'
        for q,(w,hh) in enumerate(((.075,.016),(.056,.015),(.04,.014),(.024,.014))): z=q*.0225; put(L,BOX,0,0,z,(w,w*.8,hh),red if q else st,.1,-2.7); put(L,PYR,0,0,z+hh-.001,(w*1.45,w*1.2,.013),gold,.1)
        for a,b,g in ring(4,.047,.785): put(L,CYL,a,b,0,(.018,.018,.008),st); put(L,PYR,a,b,.02,(.02,.02,.01),gold); put(L,CYL,a,b,.008,(.008,.008,.012),red)
        scatter(L,CONIFER,.017,.028,PINE+['#3e7a52'],.5,slope=1.4,clump=-.12); scatter(L,TREE,.03,.02,['#d98aa0','#e0a0b0'],1)
    elif k==12: # Utopolis
        prep(L,.01,flat(L,.012),['#8a9a78','#b9b7a2','#d6d0be'],'#8f8a7c',flatr=.06); paint(L,(np.abs(np.sin(np.arctan2(L.y,L.x)*4))<.07)&(L.r>.05),'#efe9dc',.8); city(L,.022,.012,.09,['#e9e6dc','#d6dbe0','#f4f1e8','#c4ced8'],r0=.062,win=-.7,core=.14,kinds=(BOX,CYL,TCYL)); scatter(L,TREE,.026,.013,GRN,1)
        put(L,CYL,0,0,0,(.085,.085,.012),'#f2eee2'); put(L,DOME,0,0,.012,(.066,.066,.036),'#9fc4e6',0,.15); [ (put(L,TCYL,a,b,0,(.012,.012,.085),'#f4f1e8',0,-.6),put(L,CONE,a,b,.085,(.007,.007,.02),'#8fb8e0')) for a,b,_ in ring(10,.052)]
    elif k==13: # New Mars
        prep(L,-.015,craters(L,.05),['#7e2f1c','#a8432a','#c86440','#d98a5c'],'#7a3220',flatr=.055); [(put(L,DOME,x,y,0,(s,s,s*.55),'#a9d8e6',0,.25),put(L,CYL,x,y,-.004,(s*1.12,s*1.12,.008),'#c9b8a8')) for x,y,s in((0,0,.055),(.047,.018,.032),(-.03,.036,.028),(-.036,-.026,.03))]
        for i in range(9): x=-.1+i*.024; put(L,CYL,x,-.07,-.003,(.003,.003,.03),'#d8cfc4'); put(L,RING,x,-.07,.03,(.014,.014,.014),'#e8e0d4')
        scatter(L,ROCK,.036,.010,['#8c3822','#6e2a1a'],1.4)
    elif k==14: # Doomgard
        prep(L,.05,mounts(L,.13,4)+mesas(L,.04,7),['#4a5c44','#5f6e6c','#8290a0','#a9b4c0'],'#566272','#3c4450',flatr=.055,flath=.075,snow=.13); st,rf='#8896a6','#c79a3e'
        put(L,BOX,0,0,-.004,(.045,.09,.026),st,.5,-2.5); put(L,GABLE,0,0,.022,(.058,.1,.034),rf,.5); [ (put(L,TAPER,a,b,-.004,(.014,.014,.06),st,g,-2.4),put(L,PYR,a,b,.056,(.018,.018,.022),rf,g)) for a,b,g in ring(6,.047)]; put(L,CONE,0,0,.05,(.006,.006,.075),'#ffe08a',0,.8)
        scatter(L,CONIFER,.018,.03,PINE,.5,slope=1.1,clump=-.02); houses(L,.022,.012,['#7d6a52','#94805f'],['#5a4a3a','#8a7040'],r0=.06,r1=.14,fill=.5)
    elif k==15: # Higher Avalon
        prep(L,.02,hills(L,.075,5),['#3f7a34','#5a9640','#7fae54','#97a070'],'#7a8076','#4a3a24',sea=.012,flatr=.05,flath=.045); castle(L,.062,'#e8e6de','#3f69a8'); wall(L,.046,.014,.005,'#dcd9cf',towers=8,roof='#3f69a8')
        for a,b,g in ring(10,.02): put(L,BOX,a+.1,b-.05,-.003,(.004,.007,.018),'#8f9088',g)
        scatter(L,TREE,.016,.022,GRN+['#6f9a3a'],.95,clump=.0); houses(L,.018,.0095,['#e9dfc8','#d9cbaa'],['#8a5236','#a06a42'],r0=.055,r1=.12,fill=.5)
    elif k==16: # Arachnia
        prep(L,-.01,flat(L,.012),['#262b30','#363d42','#454e4e'],'#2d3338'); city(L,.0185,.015,.12,['#4d565c','#5f6a66','#3b4448','#6d6a5c'],win=-.6,core=.14,rot=.6); L.keep[:]=0
        for _ in range(40): a,b=R.uniform(-.14,.14,2); put(L,BOX,a,b,R.uniform(.03,.08),(R.uniform(.03,.07),.0012,.0012),'#9fe070',R.uniform(0,6.3),.5)
    elif k==17: # Marville
        prep(L,.02,hills(L,.025,5),['#5fa03c','#7bbb4a','#9acb5c'],'#8a7a5a','#6b4d2c'); houses(L,.021,.012,['#ffe08a','#f7a08a','#a8d8f0','#fff2d8'],['#d8483a','#3a78c0','#e08a2a'],fill=.7); scatter(L,TREE,.018,.019,['#4d9a34','#6fb544'],1)
        put(L,CYL,0,0,0,(.008,.008,.04),'#7a5230'); put(L,TREE,0,0,.0,(.07,.07,.085),'#4d9a34'); put(L,BOX,.0,-.02,.028,(.02,.016,.014),'#d8483a',0,-.6); put(L,GABLE,0,-.02,.042,(.024,.02,.01),'#3a78c0')
    elif k==18: # Isle of Agamotto
        h=.05*np.exp(-(L.r/(L.R*.75))**4)*(1+fbm(L.p,9,4)*.9); prep(L,-.02,h,['#5a7a44','#4b7a3c','#7f9a5a'],'#6b6a5a','#3e3a2c',sea=.02,flatr=.04,flath=.05,wetcol='#1a6f80')
        put(L,CYL,0,0,0,(.05,.05,.022),'#c9bfa6',0,-.3); put(L,CYL,0,0,.022,(.036,.036,.016),'#d8ceb4',0,-.6); put(L,DOME,0,0,.038,(.036,.036,.022),'#e0a048'); put(L,BALL,0,0,.07,.013,'#ffc860',0,1.4); [put(L,BOX,a,b,-.003,(.006,.009,.026),'#98968a',g) for a,b,g in ring(12,.036)]
        scatter(L,TREE,.015,.022,GRN,.95); scatter(L,CONIFER,.02,.028,PINE,.5)
    elif k==19: # Doomstadt
        doomstadt(L)
    elif k==20: # Kingdom of Manhattan
        riv=np.minimum(np.abs(L.x+.03*np.sin(L.y*12)),np.abs(L.y+.02+.03*np.sin(L.x*10))); prep(L,.0,flat(L,.01)+.01,['#4a4f55','#5a6067','#6b7178'],'#3d4349',sea=None); w=riv<.0085; L.h[w]-=.012; L.wet[w]=1; paint(L,w,'#1d4d63',1); park=(np.abs(L.x-.075)<.032)&(np.abs(L.y-.09)<.05); paint(L,park,'#4f7f38',.9)
        q=lambda s:(lambda i:(riv[i]>.014)&~park[i]&s(i)); X,Y=L.x,L.y
        city(L,.0172,.015,.15,['#9fb8cc','#7f9cb4','#c2d2de'],win=-.9,core=.17,mask=q(lambda i:(X[i]>0)&(Y[i]>-.02))); city(L,.0172,.012,.075,['#a4583c','#8c4a34','#b87a55'],win=-.5,core=.2,mask=q(lambda i:(X[i]<=0)&(Y[i]>-.02))); city(L,.0172,.015,.13,['#6b747e','#8a949e','#535c66'],win=-.65,core=.17,mask=q(lambda i:(X[i]>0)&(Y[i]<=-.02))); city(L,.0172,.012,.06,['#c0a888','#9c8468','#77675a'],win=-.45,core=.2,mask=q(lambda i:(X[i]<=0)&(Y[i]<=-.02)))
        scatter(L,TREE,.012,.014,GRN,1,mask=lambda i:park[i]); [ (put(L,BOX,x,y,-.004,(.045,.006,.004),'#a89a88',r)) for x,y,r in((.0,.07,0),(.0,-.1,0),(.09,-.02,1.57),(-.09,-.02,1.57))]
    elif k==21: # The City
        g=np.minimum(np.abs(L.x),np.abs(L.y)); prep(L,.0,flat(L,.012),['#5c5458','#6f6468','#857a78'],'#5a4a50'); X,Y=L.x,L.y; a=lambda s:(lambda i:(g[i]>.014)&s(i)); L.keep[:]=0
        city(L,.02,.012,.12,['#c79ab0','#a97a94','#e0c4cc'],win=-.7,mask=a(lambda i:(X[i]>0)&(Y[i]>0))); houses(L,.02,.011,['#f0e2c8','#e6c8b0'],['#a84a4a','#7a5a7a'],mask=a(lambda i:(X[i]<=0)&(Y[i]>0))); city(L,.019,.01,.05,['#e0c080','#caa060'],win=-.5,kinds=(BOX,CYL),mask=a(lambda i:(X[i]<=0)&(Y[i]<=0))); city(L,.026,.03,.13,['#6d6480','#574e6a'],win=-.8,street=3,mask=a(lambda i:(X[i]>0)&(Y[i]<=0)))
        for i in range(-12,13):
            for x,y,r in((i*.02,0,1.571),(0,i*.02,0)):
                if L.tree.query(unit(L.a+x*L.e1+y*L.e2))[0]<.006: put(L,BOX,x,y,-.004,(.005,.021,.018),'#b8a8a0',r)
    elif k==22: # The Warzone
        s=L.x*.8+L.y*.6+.02*np.sin(L.y*22)+.02*fbm(L.p,9,3); h=craters(L,.04,34)+.02; h=h-.09*(1-step(.012,.03,np.abs(s))); prep(L,.0,h,['#4d4338','#6b5c4c','#87745e'],'#4a4038'); paint(L,np.abs(s)<.014,'#0e120f',.9); far=lambda i:np.abs(s[i])>.035
        scatter(L,BOX,.03,.012,['#6d6458','#575046'],1.6,mask=far,sink=.001); scatter(L,DEAD,.03,.022,['#3a3028'],.7,mask=far); q,i,X,Y=pts(L,.062,.7,.02,0,far)
        for a in range(len(q)): c='#ff4a30' if s[i[a]]>0 else '#4aa0ff'; put(L,TAPER,X[a],Y[a],-.003,(.02,.028,.012),'#5d564c',R.uniform(0,3)); put(L,BOX,X[a],Y[a],.009,(.005,.005,.006),c,0,1.3)
        for x in(-.02,-.012,.012,.02): put(L,BOX,x*.8,x*.6,-.006,(.014,.012,.006),'#8a8478',.64)
    elif k==23: # New Quack City
        can=np.abs(((L.x*.9+L.y*.4+.015*np.sin(L.y*14))/.085)%1-.5)*.085; can=.0425-can; prep(L,-.01,flat(L,.012)+.006,['#5b4c3c','#735f49','#8a7355'],'#57412c'); w=can<.006; L.h[w]-=.009; L.wet[w]=1; paint(L,w,'#24606a',1); m=lambda i:can[i]>.012
        city(L,.0165,.01,.045,['#b5683c','#9a5232','#c98a4c','#7e4a34'],win=-.55,core=.2,mask=m,roof=['#4a4a5c','#5c4436'],kinds=(BOX,)); scatter(L,TCYL,.03,.035,['#7a4a38','#5c3a30'],.16,mask=m,slope=1); scatter(L,BALL,.034,.006,['#ffcf70'],1,mask=lambda i:(can[i]<.014)&(can[i]>.008),glow=1.5)
    elif k==24: # The Far East
        prep(L,.02,mesas(L,.085,5),['#4d8a44','#6da04a','#97b45a','#5f8a4a'],'#6a6a54','#4a3a26',sea=.01,flatr=.045,flath=.03); red,rf='#b83a2c','#2f4a44'
        for q in range(5): w=.034-.005*q; put(L,BOX,0,0,q*.019,(w,w,.015),red,.2,-2.7); put(L,PYR,0,0,q*.019+.013,(w*1.75,w*1.75,.009),rf,.2)
        put(L,CONE,0,0,.105,(.004,.004,.025),'#e8c060',0,.4); houses(L,.018,.0105,['#d9c8a4','#b8553c'],['#2f4a44','#3c3a36'],r0=.045,r1=.13,fill=.5); scatter(L,TREE,.015,.022,['#2f7a3c','#3f8f46','#246a38'],.9,clump=.0); scatter(L,PALM,.03,.03,GRN,.7)
        for i in range(8):
            for s in(-1,1): put(L,SPIKE,.09+s*.013,-.05+i*.011,-.003,(.006,.006,.03+.012*np.sin(i*.45)),'#e6dcc4',0 if s<0 else 3.14)
    elif k==25: # Valley of Flame
        h=hills(L,.06,5); h,v1=volcano(h,L,0,0,.13,.17); h,v2=volcano(h,L,.17,-.1,.08,.10); s=np.abs(L.y*.8-L.x*.35+.04*np.sin(L.x*15+1)+.03*fbm(L.p,8,3)); lv=(s<.0095)&(L.r>.03); h=h-.012*(1-step(.008,.024,s)); prep(L,.01,h,['#1f5a22','#2f7a2a','#4f9434','#6a7a3a','#4a3a30'],'#3b302a','#2c2018',hot=v1|v2|lv); paint(L,(s<.016)&(s>.0095),'#1d1613',.9)
        vv=np.minimum(L.r/.062,at(L,.17,-.1)/.04); paint(L,(vv<1)&~(v1|v2|lv),'#2b211d',.85); far=lambda i:(s[i]>.018)&(vv[i]>1.05); scatter(L,FERN,.0125,.021,['#2f9a3a','#3fae44','#1f7a34'],1.5,mask=far,slope=1.1,clump=-.2); scatter(L,PALM,.017,.036,['#2a8a34','#3f9a3c'],.75,mask=far,clump=-.1); scatter(L,TREE,.019,.03,['#1f6a2a','#2f7a30'],.9,mask=far,clump=-.02); scatter(L,ROCK,.04,.014,['#3a302a'],1.4)
    elif k==26: # Hydra Empire
        prep(L,.0,flat(L,.012),['#33402f','#46533c','#59644a'],'#363c33',flatr=.045); city(L,.02,.012,.035,['#5f6a5a','#4c5648','#727c68'],r0=.05,win=-.3,core=.2,rot=0,jit=.02,asp=.85,street=3)
        for q,(w,h) in enumerate(((.056,.04),(.04,.05),(.024,.05))): put(L,TAPER,0,0,[0,.038,.085][q],(w,w,h),'#4a5246',0,-.35)
        put(L,BOX,0,0,.13,(.006,.006,.03),'#ff4030',0,1.2); [(put(L,TAPER,a,b,0,(.012,.012,.034),'#4c5648',g),put(L,BOX,a,b,.034,(.007,.007,.005),'#fff0c0',g,1.6)) for a,b,g in ring(8,.075)]
    elif k==27: # 2099
        prep(L,.02,flat(L,.012),['#14161f','#1d202c','#282c3c'],'#1c1f2b'); city(L,.0175,.025,.16,['#2f3650','#3d3a5c','#262c44','#4a4a70'],win=-1.2,core=.13,kinds=(BOX,TAPER,TAPER,CYL)); L.keep[:]=0
        for _ in range(26): a,b=R.uniform(-.09,.09,2); put(L,BOX,a,b,R.uniform(.03,.11),(R.uniform(.02,.06),.0015,.0015),['#ff4fb0','#4fd8ff','#ffb04f'][R.integers(3)],R.choice([.2,1.77]),2)
        put(L,TAPER,0,0,0,(.03,.03,.19),'#3c4468',.2,-1.4); put(L,RING,0,0,.15,(.045,.045,.045),'#ff4fb0',0,2)
    elif k==28: # Hala Field
        prep(L,.0,flat(L,.016),['#8f8a4c','#aaa25e','#c4b878'],'#7c6c4c','#5e4a2e'); rw=lambda a:(np.abs(L.x*np.sin(a)-L.y*np.cos(a))<.0085)&(L.r<.15); m=rw(.5)|rw(1.9); L.keep[m|(L.r<.06)]=1; L.h[m]=np.median(L.h[m]) ; paint(L,m,'#54544f',.95); cl=(np.abs(L.x*np.sin(.5)-L.y*np.cos(.5))<.0016)&(L.r<.15); paint(L,cl,'#efe9d8',.9)
        for i in range(5): x,y=.055+.0*i,-.055+i*.021; put(L,BOX,x+.02,y,-.002,(.028,.016,.009),'#8c8f86',.0); put(L,CYL,x+.02,y,-.0015,(.028,.016,.016),'#a83c2c')
        put(L,TCYL,-.06,.05,0,(.012,.012,.045),'#d8d2c0'); put(L,CYL,-.06,.05,.045,(.019,.019,.01),'#8fc0d0',0,-1); [(put(L,BOX,x,y,.002,(.018,.003,.002),c),put(L,BOX,x,y,.002,(.003,.016,.003),c),put(L,BOX,x,y-.007,.003,(.007,.002,.002),c)) for x,y,c in((.03,-.04,'#d0402c'),(.034,-.018,'#e0a030'),(.03,.004,'#3a70b0'),(.034,.026,'#d0402c'),(0,.0,'#e8e4d8'))]
        scatter(L,TREE,.026,.016,['#7a8a3a','#8f963f'],1,clump=.05); houses(L,.03,.012,['#c9b890'],['#8a4a34'],r0=.09,fill=.3)
    elif k==29: # Monarchy of M
        prep(L,.01,hills(L,.03,5),['#48703a','#5f8646','#839a58'],'#76505a','#4e3438',sea=.001,flatr=.06,flath=.022); w,c='#d8a0a4','#8f2c44'; city(L,.02,.01,.05,['#c98a92','#b0707e','#e6c8c4'],r0=.065,win=-.5,roof=['#7a2c40'],mask=lambda i:L.d[i]>.02); castle(L,.06,w,c); [ (put(L,TCYL,a,b,0,(.012,.012,.05),w,0,-2.4),put(L,BALL,a,b,.048,.016,c)) for a,b,_ in ring(6,.05)]; scatter(L,TREE,.02,.014,['#7a2c44','#3f6b2c'],1)
    elif k==30: # Sentinel Territories
        prep(L,.0,craters(L,.035,30),['#4a4556','#625c70','#7d768a'],'#4a4454'); scatter(L,BOX,.044,.016,['#77708a','#5c566c'],1.1); scatter(L,ROCK,.05,.011,['#5c566c'],1.5)
        for x,y,s in((0,0,.15),(.09,.03,.12),(-.085,-.02,.125),(.03,-.09,.11),(-.05,.085,.115)): put(L,TAPER,x,y,-.006,(s*.2,s*.2,s),'#80789a',.3); put(L,BOX,x,y,s*.9-.006,(s*.13,s*.15,s*.05),'#ff7ae0',.3,1.5)
    elif k==31: # The Wastelands
        prep(L,-.015,mesas(L,.055,8),['#b98a58','#cfa470','#e6cda0'],'#9c6a42','#7a4e2e'); rd=np.abs(L.y+.035*np.sin(L.x*14))<.0055; paint(L,rd,'#4a443e',.9); scatter(L,ROCK,.046,.014,['#a8744a','#8c5c3a'],1.2); scatter(L,DEAD,.026,.02,['#5d4a34'],.8); scatter(L,BOX,.034,.005,['#7a3a24','#8a8274','#4c5a60'],2.2)
        put(L,BOX,.03,.04,0,(.014,.018,.011),'#a89070',0,-.4); put(L,GABLE,.03,.04,.011,(.017,.021,.009),'#6a4a34')
    elif k==32: # Mutopia
        prep(L,.02,hills(L,.035,5),['#4f9a58','#74b468','#a4c87a'],'#5d8a80','#39584a',sea=.004,flatr=.05,flath=.024); p=['#f2b8c6','#8fd8cc','#f4e0b0','#b8a4e0']; [put(L,BALL,a,b,-.012,(.036,.036,.06),p[i%4],0,-.35) for i,(a,b,g) in enumerate(ring(7,.036))]; put(L,TCYL,0,0,0,(.02,.02,.08),'#f6f2ea',0,-.7); put(L,BALL,0,0,.07,.034,'#f2b8c6',0,.2)
        q,i,X,Y=pts(L,.026,.8,.015); [put(L,DOME,X[a],Y[a],-.002,(s:=R.uniform(.012,.02),s,s*R.uniform(.8,1.8)),p[R.integers(4)],0,-.4) for a in range(len(q)) if L.r[i[a]]>.06 and R.random()<.55]; scatter(L,TREE,.02,.019,['#4fa060','#f0a0b8','#6fbf80'],1)
    elif k==33: # Westchester
        prep(L,.01,hills(L,.05,5),['#3f6f30','#55883a','#7a9c4a'],'#6e6a54','#4a3822',sea=.006,flatr=.04,flath=.028); b,r='#9c5238','#4a4a50'
        for x,y,s,t in((0,0,(.03,.06,.022),0),(-.018,.03,(.03,.022,.022),0),(-.018,-.03,(.03,.022,.022),0)): put(L,BOX,x,y,0,s,b,t,-.6); put(L,GABLE,x,y,.022,(s[0]*1.12,s[1]*1.06,.015),r,t)
        paint(L,L.r<.038,'#6faa48',.7); scatter(L,TREE,.0135,.022,GRN+['#8a8a34','#b0692c'],.95,clump=-.08); scatter(L,CONIFER,.024,.03,PINE,.5); houses(L,.03,.011,['#e6dcc8','#c9b090'],['#6a4a3a'],r0=.06,fill=.4)
    elif k==34: # Killville: rows of factories with saw-tooth roofs, chimneys, furnace light
        prep(L,-.01,hills(L,.018,5),['#5a4e30','#6f6238','#8a7a48'],'#5a4a34',flatr=.04); q,i,X,Y=pts(L,.034,.06,.022,.35)
        for a in range(len(q)):
            z=L.lvl+L.h[i[a]]-.003; w=.0265; d=.022*R.uniform(.8,1.1); h=.008+.009*R.random(); e=unit(np.cross(q[a],L.e2)); c=var(L,['#a5823f','#8d6b3b','#76503f','#b3955a'])
            if R.random()<.14: put(L,CYL,X[a],Y[a],-.002,(.017,.017,.018),'#8a8a80',0); put(L,CYL,X[a],Y[a],.016,(.019,.019,.002),'#6c6c62',0); continue
            L.inst.append((BOX,q[a]*z,q[a],.35,(w,d,h+.003),c,-.35))
            c_,s_=np.cos(.35),np.sin(.35); rf=var(L,['#4d463c','#5c4a3a'])
            for o in(-1,0,1): u=o*w/3; qq=unit(q[a]+(c_*L.e1+s_*L.e2)*u); L.inst.append((GABLE,qq*(z+h+.002),q[a],.35,(w/3,d*1.03,.0055),rf,0))
            if R.random()<.38: put(L,TCYL,X[a]+.012,Y[a]+.011,-.002,(.0065,.0065,.045+.03*R.random()),'#8a5a48' if R.random()<.6 else '#8c8478')
            if R.random()<.16: put(L,BALL,X[a]-.004,Y[a]-.013,.001,(.006,.004,.006),'#ff8a30',0,1.3)
    elif k==35: # Arcadia
        an=np.arctan2(L.y,L.x); cr=np.exp(-((L.r-.1)/.036)**2)*step(-.35,.25,np.cos(an-2.2)+.45)*.07+.03*np.exp(-(at(L,.14,-.11)/.03)**2)+.03*np.exp(-(at(L,-.02,-.17)/.026)**2); prep(L,-.015,cr*(1+.8*fbm(L.p,9,4))-.004+.006*fbm(L.p,7,3),['#7aa04a','#5f9440','#8fae5c'],'#b0a07c','#6a5a3c',sea=.008,wetcol='#1c8ca4'); city(L,.0145,.008,.026,['#fbf6ea','#f2e6cc','#ffffff'],win=-.35,core=.4,edge=.02,mask=lambda i:L.h[i]>.02,roof=['#d8704a','#3f8fc0']); scatter(L,PALM,.014,.02,GRN,.75,mask=lambda i:L.h[i]<.03)
        i=np.argmax(L.h*(L.x>.03)); x,y=L.x[i],L.y[i]; put(L,TCYL,x,y,0,(.014,.014,.06),'#ffffff'); put(L,CYL,x,y,.06,(.009,.009,.01),'#ffe9a0',0,1.6); put(L,CONE,x,y,.07,(.013,.013,.01),'#d8483a')
    elif k==36: # Bar Sinister
        prep(L,.01,flat(L,.008),['#a8a0a4','#c4bcc0','#dcd6d8'],'#8f868c'); g=.052
        for i in range(-6,7):
            for j in range(-6,7):
                x,y=i*g,j*g; dd,n=L.tree.query(unit(L.a+x*L.e1+y*L.e2))
                if dd>.01 or L.d[n]<.03: continue
                s=1.5 if i==j==0 else 1; put(L,BOX,x,y,-.003,(.034,.034,.012*s),'#eee8ea',0,-.2); put(L,BOX,x,y,.006,(.018,.018,.006*s+.004),'#d02848',0,1.1); [ (put(L,CYL,x+a*.015,y+b*.015,0,(.007,.007,.028*s),'#f8f4f4'),put(L,CONE,x+a*.015,y+b*.015,.028*s,(.01,.01,.016*s),'#b0243c')) for a in(-1,1) for b in(-1,1)]
        paint(L,np.minimum(np.abs((L.x/g+.5)%1),1-np.abs((L.x/g+.5)%1))<.07,'#7c2838',.6); scatter(L,CONE,.017,.013,['#7a1f34'],.45,mask=lambda i:np.minimum(((L.x[i]/g+.5)%1),1-((L.x[i]/g+.5)%1))<.2)
    elif k==37: # Limbo
        h=mounts(L,.14,5); cr=np.abs(fbm(L.p+5,7,4)); hot=(cr<.017)&(h<.07); h=np.where(hot,h-.006,h); prep(L,.02,h,['#1f1210','#3a1c18','#5c2a20','#7a3a2a'],'#2c1714',hot=hot); scatter(L,SPIKE,.03,.06,['#3a1f1c','#241414','#522a22'],.24,slope=3,clump=-.1); scatter(L,TAPER,.062,.05,['#4a2a26','#33201f'],.34,glow=-.3); 
        for a,b,g in ring(9,.05): put(L,SPIKE,a,b,-.004,(.018,.018,.10),'#1a0f0f',g+3.14)
        put(L,BALL,0,0,.03,.03,'#ff7a2e',0,1.5)
    elif k==38: # The Deadlands
        prep(L,-.015,hills(L,.03,6),['#3a4030','#505840','#6a6e4c'],'#46443a',sea=.002,wetcol='#4a5a30'); city(L,.022,.01,.06,['#6c6a5c','#58564a','#7c7866'],win=-.03,fill=.42,core=.2,jit=.35); scatter(L,DEAD,.0155,.028,['#3a332a','#4c4234','#2f2a24'],.8); scatter(L,BOX,.02,.006,['#8c8a7c'],.6); scatter(L,ROCK,.03,.012,['#5c5a4e'],1.6)
    elif k==39: # Perfection
        pl=((np.floor(L.x/.03)+np.floor(L.y/.03))%2)*.004; prep(L,.0,pl+.004,['#8a939c','#a9b2ba','#bcc4ca'],'#6d757d'); ln=np.minimum((L.x/.03)%1,(L.y/.03)%1)<.12; paint(L,ln,'#3c444c',.7); city(L,.03,.012,.07,['#c9d0d6','#b4bcc4'],r0=.045,rot=0,win=-.2,jit=0,core=.22,street=0,asp=.62,fill=.9); L.keep[:]=0
        put(L,CONE,0,0,0,(.05,.05,.26),'#dfe5ea'); [put(L,RING,0,0,z,(s,s,s),'#ff4030',0,1.8) for z,s in((.03,.075),(.075,.058),(.12,.042))]
        q,i,X,Y=pts(L,.03,0,.02,0); [put(L,BOX,X[a]+.015,Y[a],0,(.0014,.02,.0016),'#ff4030',0,1.6) for a in range(0,len(q),2)]
    elif k==40: # New Xandar: hives with glowing mouths
        h=hills(L,.06,6)-.04*step(.1,.35,fbm(L.p+2,10,3)); prep(L,.0,h+.03,['#3f3418','#6b5826','#927a38','#b59c56'],'#5a4722',flatr=.05); q,i,X,Y=pts(L,.04,.9,.02)
        for a in range(len(q)):
            if L.sl[i[a]]>.9 or R.random()<.2: continue
            s=R.uniform(.016,.034); c=var(L,['#a08a48','#86703a','#b09a5c']); g=R.uniform(0,6.3)
            for t in range(3): put(L,DOME,X[a],Y[a],s*(.42*t)-.004,(s*(1-.23*t),s*(1-.23*t),s*(.62-.04*t)),c*(1-.08*t))
            put(L,BALL,X[a]+s*.40*np.cos(g),Y[a]+s*.40*np.sin(g),s*.10,(s*.22,s*.22,s*.26),'#5fe0b8',0,.8)
        scatter(L,SPIKE,.03,.03,['#5f4e26','#7a6632'],.3,slope=3,clump=.02); scatter(L,ROCK,.04,.012,['#7a6632'],1.4)
        for t in range(6): put(L,DOME,0,0,.021*t-.008,(.092-.013*t,.092-.013*t,.042),'#ab9350' if t%2 else '#97803f')
        for a,b,g in ring(7,.041): put(L,BALL,a,b,.008,(.013,.013,.017),'#5fe0b8',g,.9)

exec(open(HERE+'doomstadt.py').read())
