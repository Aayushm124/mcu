# land 41: the golden wall, along the line of the wall on the first globe (map.npz)
pts_=np.load(HERE+'map.npz')['wall'].astype(float)
for _ in range(6): t2=cKDTree(pts_); pts_=unit(np.array([pts_[t2.query_ball_point(x,.03)].mean(0) for x in pts_]))
keep=[]; 
for x in pts_:
    if all(np.linalg.norm(x-y)>.0125 for y in keep): keep.append(x)
keep=np.array(keep)
from scipy.sparse.csgraph import minimum_spanning_tree
from scipy.spatial.distance import cdist
D_=cdist(keep,keep); D_[D_>.17]=0; m_=minimum_spanning_tree(D_).tocoo(); new=[]
for i_,j_,w_ in zip(m_.row,m_.col,m_.data):
    c_=max(1,int(round(w_/.024))); new+=[unit(keep[i_]*(1-u)+keep[j_]*u) for u in np.arange(c_)/c_]
keep=np.array(new+[]); g_=[]
for x in keep:
    if all(np.linalg.norm(x-y)>.014 for y in g_): g_.append(x)
keep=np.array(g_); t2=cKDTree(keep); SH=[]; r=np.random.default_rng(5)
def yaw_of(up,d):
    q=quat(up,0); x,y,z,w=q; ex=np.array([1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w)]); ey=np.array([2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w)]); return np.arctan2(d@ey,d@ex)
for n_,x in enumerate(keep):
    g=keep[t2.query_ball_point(x,.045)]-x; u,s,vt=np.linalg.svd(g); d=vt[0]-x*(vt[0]@x); yw=yaw_of(x,unit(d)); c='#b5924f' if n_%2 else '#a88545'; side=np.cross(x,unit(d))
    a=lambda t,off,z,s_,c_,g_=0: SH.append((41,t,unit(x+off)*z,x,yw,s_,hexc(c_),g_))
    a(BOX,0,.86,(.034,.015,.205),c); a(BOX,0,1.06,(.034,.020,.006),'#8f7038'); [a(BOX,side*o_+unit(d)*u_,1.066,(.005,.003,.006),'#c9a660') for o_ in(.0085,-.0085) for u_ in(-.011,0,.011)]
    if n_%9==0: a(BOX,0,.86,(.026,.030,.25),'#bf9a55',-2.4); a(BOX,0,1.11,(.03,.034,.006),'#8f7038'); a(BALL,0,1.114,(.011,.011,.013),'#ffb54a',2)
I+=SH; L41=dict(k=41,a=keep[np.argmax(keep@unit(np.array([.1,-.5,.86])))].round(4).tolist(),c=unit(keep.mean(0)).round(4).tolist(),area=.18,lvl=1.06,ang=round(float(np.arccos((keep@unit(keep.mean(0))).min())),3),top=1.12,v=[0,0],t=[0,0],s=[0,0],rim=[0,0])
