# Step 4: fits a straight planting grid to the spots of each farm -> fit.json (grid nodes and a first guess of which have a palm).
import numpy as np, json
from matplotlib.path import Path
from scipy.spatial import cKDTree
from PIL import Image, ImageDraw
pk=np.load('peaks.npy')[:,::-1].astype(float)
dark=np.load('dark.npy')
polys={'F1':[(455,1662),(610,1937),(273,2157),(113,1852)],'F2':[(597,108),(777,388),(417,608),(252,303)]}
out={}
for k,poly in polys.items():
    P=Path(poly); pts=pk[P.contains_points(pk)]
    c=np.mean(poly,0)
    o=pts[np.argmin(np.hypot(*(pts-c).T))]
    u=np.array([8.0,13.7]); v=np.array([-13.7,8.0])
    for it in range(8):
        M=np.stack([u,v],1); ij=np.linalg.solve(M,(pts-o).T).T; r=np.round(ij)
        res=np.hypot(*((pts-(o+r@M.T)).T)); inl=res<(4 if it>2 else 6)
        A=np.column_stack([np.ones(inl.sum()),r[inl]])
        sx=np.linalg.lstsq(A,pts[inl,0],rcond=None)[0]; sy=np.linalg.lstsq(A,pts[inl,1],rcond=None)[0]
        o=np.array([sx[0],sy[0]]); u=np.array([sx[1],sy[1]]); v=np.array([sx[2],sy[2]])
    print(k,'u',u.round(3),'v',v.round(3),'|u|',np.hypot(*u).round(3),'|v|',np.hypot(*v).round(3),'inliers',inl.sum(),'/',len(pts),'rms',np.sqrt((res[inl]**2).mean()).round(2))
    M=np.stack([u,v],1)
    # enumerate nodes inside polygon
    cij=np.linalg.solve(M,(np.array(poly)-o).T).T
    i0,j0=np.floor(cij.min(0)).astype(int)-1; i1,j1=np.ceil(cij.max(0)).astype(int)+1
    nodes=[(i,j,*(o+i*u+j*v)) for i in range(i0,i1+1) for j in range(j0,j1+1)]
    nodes=np.array(nodes); inside=P.contains_points(nodes[:,2:4]); nodes=nodes[inside]
    t=cKDTree(pts); dd,_=t.query(nodes[:,2:4])
    # darkness at node (max in 2px window)
    dv=np.array([dark[int(round(y))-2:int(round(y))+3,int(round(x))-2:int(round(x))+3].max() for x,y in nodes[:,2:4]])
    occ=(dd<4.5)|(dv>5)
    print('   nodes inside',len(nodes),'occupied',occ.sum())
    out[k]=dict(o=o.tolist(),u=u.tolist(),v=v.tolist(),nodes=nodes.tolist(),occ=occ.tolist(),dv=dv.tolist())
json.dump(out,open('fit.json','w'))
vis=Image.open('both_z18.png').convert('RGB'); d=ImageDraw.Draw(vis)
for k in out:
    for (i,j,x,y),oc in zip(out[k]['nodes'],out[k]['occ']):
        d.rectangle([x-1,y-1,x+1,y+1],outline=(0,255,0) if oc else (255,0,0))
vis.crop((80,1620,650,2190)).resize((1140,1140),Image.NEAREST).save('fit_f1.png')
vis.crop((230,80,800,650)).resize((1140,1140),Image.NEAREST).save('fit_f2.png')
