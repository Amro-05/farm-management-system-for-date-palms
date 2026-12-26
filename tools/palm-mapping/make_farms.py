# Step 7: writes farms.json (farm names, map pins, outlines, grid, block and row label positions) from fit.json and palms.json.
import json, math, numpy as np
fit=json.load(open('fit.json')); palms=json.load(open('palms.json'))
OX,OY=40180700,27243750; W=256*2**18
def ll(X,Y): return [round(math.degrees(math.atan(math.sinh(math.pi*(1-2*Y/W)))),7), round(X/W*360-180,7)]
split={'F1':(0.5,0.5),'F2':(2.5,0.5)}
names={'F1':'Makhlouf Dates 1','F2':'Makhlouf Dates 2'}
pins={'F1':[32.0312492,35.5490889],'F2':[32.0384402,35.5498351]}
out={}
for k,f in fit.items():
    o=np.array(f['o'])+[OX,OY]; u=np.array(f['u']); v=np.array(f['v'])
    mine=[q for q in palms if q['f']==k]
    rmax=max(q['r'] for q in mine); pmax=max(q['p'] for q in mine)
    # recover imin/jmin: r = j-jmin+1 ; p = i-imin+1 ; use first palm
    # compute lattice coords of a palm from lat/lng
    def px(lat,lng):
        x=(lng+180)/360*W; y=(1-math.log(math.tan(math.radians(lat))+1/math.cos(math.radians(lat)))/math.pi)/2*W; return np.array([x,y])
    M=np.stack([u,v],1); q=mine[0]; ij=np.linalg.solve(M,px(q['lat'],q['lng'])-o)
    i,j=round(ij[0]),round(ij[1]); imin=i-q['p']+1; jmin=j-q['r']+1
    # sanity: check all
    bad=0
    for q in mine:
        ij=np.linalg.solve(M,px(q['lat'],q['lng'])-o)
        if round(ij[0])-imin+1!=q['p'] or round(ij[1])-jmin+1!=q['r']: bad+=1
    imax=imin+pmax-1; jmax=jmin+rmax-1
    node=lambda a,b: ll(*(o+a*u+b*v))
    si,sj=split[k]
    blocks={}
    for blk,(a0,a1,b0,b1) in {'A':(imin,si,jmin,sj),'B':(si,imax,jmin,sj),'C':(imin,si,sj,jmax),'D':(si,imax,sj,jmax)}.items():
        blocks[blk]=node((a0+a1)/2,(b0+b1)/2)
    out[k]=dict(name=names[k],pin=pins[k],o=o.round(3).tolist(),u=u.round(4).tolist(),v=v.round(4).tolist(),
        imin=int(imin),jmin=int(jmin),rows=int(rmax),pos=int(pmax),si=si,sj=sj,
        outline=[node(imin-.6,jmin-.6),node(imax+.6,jmin-.6),node(imax+.6,jmax+.6),node(imin-.6,jmax+.6)],
        label=node(imin-1.6,jmin-0.6), blocks=blocks,
        rowLab=[node(imin-1.3,jmin+r) for r in range(rmax)], posLab=[node(imin+p,jmin-1.3) for p in range(pmax)])
    print(k,'bad',bad,'imin',imin,'jmin',jmin,'rows',rmax,'pos',pmax)
json.dump(out,open('farms.json','w'),separators=(',',':'))
