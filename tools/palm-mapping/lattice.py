# Step 3 (check only): prints the spacing and angles between neighbouring palms, used to choose the grid in fit.py.
import numpy as np
from matplotlib.path import Path
from scipy.spatial import cKDTree
pk=np.load('peaks.npy')[:,::-1].astype(float)  # x,y
dark=np.load('dark.npy')
polys={'F1':[(455,1662),(610,1937),(273,2157),(113,1852)],'F2':[(597,108),(777,388),(417,608),(252,303)]}
for k,p in polys.items():
    pts=pk[Path(p).contains_points(pk)]
    t=cKDTree(pts); d,i=t.query(pts,k=7)
    vecs=[]
    for a in range(len(pts)):
        for b in range(1,7):
            v=pts[i[a,b]]-pts[a]
            if 8<np.hypot(*v)<22: vecs.append(v if (v[1]>0 or (v[1]==0 and v[0]>0)) else -v)
    vecs=np.array(vecs)
    ang=np.degrees(np.arctan2(vecs[:,1],vecs[:,0])); ln=np.hypot(vecs[:,0],vecs[:,1])
    h,e=np.histogram(ang,bins=36,range=(0,180))
    print(k,len(pts),'angle hist peaks:',[(int(e[j]),int(h[j])) for j in np.argsort(h)[::-1][:6]])
    for a0 in np.argsort(h)[::-1][:3]:
        m=(ang>=e[a0])&(ang<e[a0+1]); print('   ang',int(e[a0]),'median len',np.median(ln[m]).round(2), 'mean vec',vecs[m].mean(0).round(2))
