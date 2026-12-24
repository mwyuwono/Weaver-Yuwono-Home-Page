# Prepares the room behind Quick Text's race: takes the drawn light out of Matt's drawing, so room.js can light it, and evens out the greens.
# python3 room-picture.py <drawing.jpeg> <out.png>   (needs numpy and pillow; the drawing is in the task's Data folder, quick-text-room-original.jpeg)
# Then: magick out.png -resize 2200x -quality 84 -strip projects/assets/images/quick-text-room-<new name>.webp
import sys, numpy as np
from PIL import Image, ImageFilter
im=Image.open(sys.argv[1]).convert('RGB'); a=np.asarray(im).astype(float)
g=a@[.3,.59,.11]
G=Image.fromarray(g.clip(0,255).astype('uint8'))
I=G.filter(ImageFilter.MaxFilter(17)).filter(ImageFilter.MinFilter(17)).filter(ImageFilter.MedianFilter(5))   # tone of each plane without its lines
I=np.asarray(I).astype(float)
base=76.
k=np.where(I>base, base/I, 1.)
out=a*k[...,None]
# where a plane was lit its color was grayer: bring the hue back to the shade's
t=np.clip((I-base)/50,0,1)[...,None]; lum=(out@[.3,.59,.11])[...,None]; tint=lum*np.array([51,86,66])/76.5
out=out*(1-t)+tint*t
l=out@[.3,.59,.11]; d=l-base; l=base+d*np.clip((abs(d)-10)/7,.08,1)          # one green for every plane, ink to shade
st=[(0,(8,24,16)),(30.5,(14,38,25)),(50,(29,62,45)),(76,(51,86,66)),(140,(110,138,115))]
out=np.stack([np.interp(l,[q[0] for q in st],[q[1][c] for q in st]) for c in range(3)],-1)
# the lit doorway on the left stays as it was drawn
k_=im.size[0]/2000; r=[int(v*k_) for v in (740,1228,568,631)]; out[r[0]:r[1],r[2]:r[3]]=a[r[0]:r[1],r[2]:r[3]] 
Image.fromarray(out.clip(0,255).astype('uint8')).save(sys.argv[2])
