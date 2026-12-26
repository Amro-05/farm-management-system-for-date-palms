# Step 1: one zoom-18 satellite picture covering both farms -> both_z18.png (900 x 2250 pixels).
# The numbers are global pixel coordinates at zoom 18; the other steps use this picture's pixels.
from mos import mosaic
im=mosaic(18,40180700,27243750,40181600,27246000); im.save('both_z18.png'); print(im.size)
