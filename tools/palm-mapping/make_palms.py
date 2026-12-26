# Step 6: turns the fitted grid (fit.json) into the palm list palms.json: one record per grid spot,
# with its ID (farm-row-position), block, coordinates, and gap:1 where no palm was seen.
import numpy as np, json, math
from scipy import ndimage as ndi
from PIL import Image
fit=json.load(open('fit.json'))
im=np.asarray(Image.open('both_z18.png')).astype(float); gray=im.mean(2)
water=ndi.binary_dilation(ndi.gaussian_filter(gray,3)<80, iterations=6)
OX,OY=40180700,27243750; W=256*2**18
def ll(x,y):
    X,Y=OX+x,OY+y
    return round(math.degrees(math.atan(math.sinh(math.pi*(1-2*Y/W)))),7), round(X/W*360-180,7)
split={'F1':(0.5,0.5),'F2':(2.5,0.5)}
palms=[];farms={}
for k,f in fit.items():
    o,u,v=map(np.array,(f['o'],f['u'],f['v']))
    keep=[]
    for (i,j,x,y),oc in zip(f['nodes'],f['occ']):
        i,j=int(i),int(j)
        if k=='F2' and i==-11: continue
        if water[int(round(y)),int(round(x))]: continue
        keep.append((i,j,x,y,oc))
    imin=min(a[0] for a in keep if a[4]); jmin=min(a[1] for a in keep if a[4])
    imax=max(a[0] for a in keep if a[4]); jmax=max(a[1] for a in keep if a[4])
    si,sj=split[k]
    for i,j,x,y,oc in keep:
        r=j-jmin+1; p=i-imin+1
        blk=('A' if i<si else 'B') if j<sj else ('C' if i<si else 'D')
        lat,lng=ll(x,y)
        palms.append(dict(id=f"{k}-{r:02d}-{p:02d}",f=k,b=blk,r=r,p=p,lat=lat,lng=lng,**({'gap':1} if not oc else {})))
    # outline: lattice-aligned rectangle with half-spacing margin
    cs=[(imin-.5,jmin-.5),(imax+.5,jmin-.5),(imax+.5,jmax+.5),(imin-.5,jmax+.5)]
    farms[k]=dict(outline=[ll(*(o+a*u+b*v)) for a,b in cs],
        rowAxis=[ll(*(o+(imin-1.2)*u+(jj)*v)) for jj in range(jmin,jmax+1)],
        posAxis=[ll(*(o+(ii)*u+(jmin-1.2)*v)) for ii in range(imin,imax+1)])
    n=[q for q in palms if q['f']==k]
    print(k,'palms',sum(1 for q in n if 'gap' not in q),'gaps',sum(1 for q in n if 'gap' in q),'rows',jmax-jmin+1,'positions',imax-imin+1,
          'blocks',{b:sum(1 for q in n if q['b']==b and 'gap' not in q) for b in 'ABCD'})
palms.sort(key=lambda q:q['id'])
with open('palms.json','w') as fh:
    fh.write('[\n'+',\n'.join(json.dumps(q,separators=(',',':')) for q in palms)+'\n]\n')
json.dump(farms,open('farms_geo.json','w'))
print(len(palms),'records'); import os; print(os.path.getsize('palms.json'),'bytes')
