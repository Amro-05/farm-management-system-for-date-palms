# Step 5: decides which grid spots really have a palm (dark enough, not in the water pond) -> updates fit.json, draws fit_f1.png, fit_f2.png.
import numpy as np, json
from scipy import ndimage as ndi
from PIL import Image, ImageDraw
fit=json.load(open('fit.json')); dark=np.load('dark.npy')
im=np.asarray(Image.open('both_z18.png')).astype(float); gray=im.mean(2)
water=ndi.binary_dilation(ndi.gaussian_filter(gray,3)<80, iterations=6)
def val(x,y):
    x,y=int(round(x)),int(round(y)); return dark[y-1:y+2,x-1:x+2].max()
vis=Image.open('both_z18.png').convert('RGB'); d=ImageDraw.Draw(vis)
for k,f in fit.items():
    N=np.array(f['nodes'])
    occ=[]
    for i,j,x,y in N:
        w=water[int(round(y)),int(round(x))]; s=val(x,y)
        oc=(s>=8) and not w; occ.append(bool(oc))
        d.rectangle([x-1,y-1,x+1,y+1],outline=(0,255,0) if oc else ((0,120,255) if w else (255,0,0)))
    f['occ']=occ; print(k,'occupied',sum(occ),'of',len(occ),'water',sum(water[int(round(y)),int(round(x))] for _,_,x,y in N))
json.dump(fit,open('fit.json','w'))
vis.crop((80,1620,650,2190)).resize((1140,1140),Image.NEAREST).save('fit_f1.png')
vis.crop((230,80,800,650)).resize((1140,1140),Image.NEAREST).save('fit_f2.png')
