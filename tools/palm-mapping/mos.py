# Downloads Esri World Imagery tiles into ./tile-cache and joins them into one picture.
import os, urllib.request
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
D=os.path.join(os.getcwd(),'tile-cache'); os.makedirs(D,exist_ok=True)   # downloaded tiles, kept between runs
def tile(z,x,y):
    p=f'{D}/{z}_{x}_{y}.jpg'
    if not os.path.exists(p):
        u=f'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        open(p,'wb').write(urllib.request.urlopen(u,timeout=60).read())
    return p
def mosaic(z,x0,y0,x1,y1):
    jobs=[(z,a,b) for a in range(x0//256,x1//256+1) for b in range(y0//256,y1//256+1)]
    with ThreadPoolExecutor(8) as ex: list(ex.map(lambda j:tile(*j),jobs))
    im=Image.new('RGB',(x1-x0,y1-y0))
    for (_,a,b) in jobs: im.paste(Image.open(f'{D}/{z}_{a}_{b}.jpg'),(a*256-x0,b*256-y0))
    return im
