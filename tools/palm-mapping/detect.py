# Step 2: finds the dark spots (palm crowns) in both_z18.png -> peaks.npy, dark.npy, det_f1.png, det_f2.png.
# polys are the two farm outlines in the picture's pixels.
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage.feature import peak_local_max
im=np.asarray(Image.open('both_z18.png')).astype(float)
R,G,B=im[...,0],im[...,1],im[...,2]
gray=0.3*R+0.59*G+0.11*B
bg=ndi.gaussian_filter(gray,6)
dark=ndi.gaussian_filter(bg-gray,1.0)
pk=peak_local_max(dark,min_distance=5,threshold_abs=6)
print('peaks',len(pk))
np.save('peaks.npy',pk); np.save('dark.npy',dark)
polys={'F1':[(455,1662),(610,1937),(273,2157),(113,1852)],'F2':[(597,108),(777,388),(417,608),(252,303)]}
vis=Image.open('both_z18.png').convert('RGB'); d=ImageDraw.Draw(vis)
for k,p in polys.items(): d.polygon(p,outline=(255,0,0))
for y,x in pk: d.point((x,y),fill=(255,255,0))
vis.crop((80,1620,650,2190)).resize((1140,1140),Image.NEAREST).save('det_f1.png')
vis.crop((230,80,800,650)).resize((1140,1140),Image.NEAREST).save('det_f2.png')
