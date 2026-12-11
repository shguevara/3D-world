# Bake two independent copperplates. Longitude wraps at +/-180.
from PIL import Image,ImageDraw,ImageFont
import numpy as np, scipy.ndimage as nd, random as r, math as m, json
from fontTools.ttLib import TTFont
f=TTFont('node_modules/@fontsource/cinzel/files/cinzel-latin-600-normal.woff')
f.flavor=None
f.save('public/type.ttf')
S=16
W,H=S*360,S*180
seams=[(26,11),(-87,-21),(133,31),(-171,-48)]
places=[
[(-36,20,28,18,'VELORIA'),(-25,32,15,15,''),(-48,-1,11,14,''),(-62,36,20,13,''),(31,-26,27,17,'ORISON'),(48,-13,16,14,''),(52,-39,20,8,''),(9,-36,8,9,''),(32,51,34,17,'ITHRA'),(9,42,13,12,''),(63,26,15,22,''),(-26,-48,20,17,'MERE'),(-47,-37,14,11,''),(-109,19,24,22,'CALYX'),(-128,5,22,12,''),(-99,47,15,18,''),(-103,-53,27,16,'LORNE'),(-125,-35,9,14,''),(95,-10,20,21,'AUREL'),(117,-16,18,12,''),(135,-6,10,11,''),(155,50,22,15,'VIRE'),(169,21,18,18,'YS'),(-175,4,13,13,''),(105,-62,37,12,'BRUMA'),(-7,76,65,8,'')],
[(-11,20,23,15,'ERIDAN'),(-36,11,19,12,''),(-29,-4,11,11,''),(50,39,21,16,'ILIA'),(75,26,23,15,''),(47,-18,14,13,'EOS'),(24,-30,22,13,'NYX'),(-32,-47,29,19,'OPHIRA'),(-51,-25,13,12,''),(-84,35,27,27,'THULE'),(-98,11,17,14,''),(-123,-16,17,19,'LYRA'),(-116,-46,19,18,''),(-162,28,16,21,'SION'),(156,1,20,15,'AMNIS'),(121,-17,27,18,'AVERN'),(99,-38,12,14,''),(6,66,34,13,'DELPH'),(102,65,27,13,''),(14,-71,45,11,'')]]
harbours=[[0,-14.7,10,-11,3,'Bellhaven'],[0,14,-13,12,-4,'Port Vesper'],[0,-37,-9,-32,-16,'Lark Quay'],[1,3,12,11,8,'Port Aurum'],[1,-17,-3,-6,-4,'Sable Mill']]
json.dump(dict(seams=seams,places=places,harbours=harbours),open('world.json','w'))
def noise(k):
 a=np.random.normal(size=(k,2*k)).astype('f')
 return nd.map_coordinates(a,[np.broadcast_to(y*k/H,(H,W)),np.broadcast_to(x*k/H,(H,W))],order=1,mode='grid-wrap')
def xy(a,b): return (int((180+a)*S),int((90-b)*S))
x=np.arange(W,dtype='f')[None,:]
y=np.arange(H,dtype='f')[:,None]
X=x/S-180
Y=90-y/S
def rose(draw,cx,cy,size):
 cx,cy=xy(cx,cy)
 def pt(i,R):
  a=i*m.pi/8
  return cx+m.sin(a)*R*size,cy-m.cos(a)*R*size
 ink=(214,168,95,205)
 for j in range(32):
  draw.line([pt(j,.86),pt(j,30)],(218,166,104,44))
 for q in [.6,.63,.73,.79,.8,.86]:
  t=size*q
  draw.ellipse((cx-t,cy-t,cx+t,cy+t),outline=ink,width=2)
 for i in range(120):
  draw.line([pt(i*16/120,.73),pt(i*16/120,.79 if i%5 else .86)],ink,2)
 for i in list(range(1,16,2))+list(range(0,16,2)):
  l=.63 if i%2 else .89 if i%4 else 1.21
  for s in [-1,1]:
   draw.polygon([pt(i,0),pt(i+s,.2),pt(i,l)],fill=ink if s==1 else (12,21,26,255),outline=ink,width=2)
 for i,c in enumerate('NESW'):
  draw.text(pt(4*i,1.44),c,font=ImageFont.truetype('public/type.ttf',int(size*.31)),fill=ink,anchor='mm')
def plate(idx):
 r.seed(70+idx)
 np.random.seed(70+idx)
 z=np.full((H,W),-50,'f')
 for a,b,w,h,n in places[idx]:
  xx=(X-a+180)%360-180
  z=np.maximum(z,(1-np.sqrt((xx/w)**2+((Y-b)/h)**2))*min(w,h))
 for k,v in [(16,3.1),(37,1.9),(85,1.05),(196,.64),(416,.31),(848,.18),(1750,.1)]:z+=noise(k)*v
 for a,b in seams[idx*0:]+([(-8,-5),(4,1),(16,6),(-4,4),(-12,-15)] if not idx else []):
  z=np.minimum(z,np.sqrt((((X-a+180)%360-180)*m.cos(m.radians(b)))**2+(Y-b)**2)-(10 if (a,b) in seams else 7))
 # Reserve a sheltered basin the width of the two piers in every port.
 for i,a,b,ra,rb,name in harbours:
  if i!=idx:continue
  c=m.cos(m.radians(b))
  dx=(ra-a)*c
  dy=rb-b
  length=m.hypot(dx,dy)
  x0=(X-a)*c
  y0=Y-b
  inside=(x0*dx+y0*dy)/length
  across=(x0*dy-y0*dx)/length
  z=np.minimum(z,np.maximum(abs(across)-3.4,abs(inside-2.5)-3.05)+np.cos(5*across)*.12)
 land=z>0
 print('coasts',flush=True)
 # Keep the coast continuous across the antimeridian. The second channel stores
 # distance in plate pixels, with subpixel precision near the shore.
 d=nd.distance_transform_edt(np.pad(~land,((0,0),(160,160)),mode='wrap'))[:,160:-160].astype('f')
 e=nd.distance_transform_edt(land).astype('f')
 grain=np.random.randn(H,W).astype('f')
 cloud=noise(7)*.6+noise(31)*.35+noise(105)*.19+noise(357)*.11
 ridge=1-np.abs(noise(55)*.6+noise(118)*.29+noise(281)*.12)
 h=land*(.28+np.clip(e/45,0,1)*(.22+.52*ridge+.11*cloud))
 h=nd.gaussian_filter(h,2)
 size=(W//2,H//2)
 reliefMap=Image.fromarray(np.uint8(np.clip(h*240,0,255))).resize(size)
 coast=Image.fromarray(np.uint8(np.clip(d*2,0,255))).resize(size,Image.Resampling.BILINEAR)
 Image.merge('RGB',(reliefMap,coast,Image.new('L',size))).save('public/h%d.png'%idx)
 relief=(np.gradient(h,axis=1)+np.gradient(h,axis=0))*550
 patina=cloud*17+grain*8+relief+noise(520)*3
 patina-=np.exp(-e/21)*57
 patina+=np.where((e>=1)&(e<=3),64,0)
 patina-=np.where((e==4)|(e==8)|(e==9),42,0)
 patina-=np.where((x-y+np.sin(x*.14)*2)%6<1.6,12,0)
 water=grain*4+cloud*6+noise(240)*2
 water+=np.exp(-d/32)*33
 water+=np.where(d<2,124,0)
 wave=(y+1.1*np.sin(x*.15+y*.32)+1.7*np.sin(x*.041+y*.08)+.5*grain)
 water+=np.where((wave%6<1.6)&(noise(700)>.04),27,0)
 landcolor=(211,168,107) if not idx else (183,178,134)
 seacolor=(12,23,30) if not idx else (13,40,46)
 pic=np.stack([np.uint8(np.clip(np.where(land,landcolor[i]+patina,seacolor[i]+water*[1,.91,.72][i]),0,255)) for i in range(3)],2)
 im=Image.fromarray(pic)
 draw=ImageDraw.Draw(im,'RGBA')
 for i in range(12600):
  a=r.randint(20,W-20); b=r.randint(20,H-20)
  if e[b,a]<16:continue
  ink=(64,35,21,171)
  if ridge[b,a]>.58:
   for j in range(r.randrange(3,16)):
    u=a+r.randint(-18,18);v=b+r.randint(-10,12)
    s=r.randrange(3,12)
    draw.line([(u-s*.42,v),(u,v-s),(u+s*.45,v),(u-s*.42,v)],ink)
    draw.line((u,v-s,u,v+2),ink)
  else:
   draw.ellipse((a-1,b-1,a+1,b+1),fill=ink)
 for j in range(320):
  a=r.randint(0,W-1);b=r.randint(0,H-1)
  if e[b,a]<65:continue
  pts=[]
  for _ in range(90):
   pts.append((a,b))
   if not (0<=a<W and 0<=b<H and land[b,a]):break
   t=min([r.random()*6.28 for _ in range(12)],key=lambda t:e[(b+int(21*m.sin(t)))%H,(a+int(21*m.cos(t)))%W])
   a+=int(8*m.cos(t));b+=int(8*m.sin(t))
  draw.line(pts,(59,38,23,164),width=4)
  draw.line(pts,(255,224,150,245),width=1)
 mountains=[]
 for i in range(520):
  a=r.randint(20,W-20);b=r.randint(20,H-20)
  t=r.random()*6
  for j in range(18):
   a+=int(m.cos(t)*16);b+=int(m.sin(t)*12);t+=r.uniform(-.59,.59)
   if not(0<a<W and 0<b<H and e[b,a]>26):break
   mountains.append((b+r.randint(-9,9),a+r.randint(-8,8),r.randint(12,38)))
 for b,a,s in sorted(mountains):
  ink=(63,36,18,225)
  draw.polygon([(a-s,b),(a-s*.45,b-s*.44),(a,b-s),(a+s,b)],fill=(*landcolor,232))
  draw.line([(a-s,b),(a-s*.45,b-s*.44),(a,b-s),(a+s,b)],ink,2)
  for l in range(0,s,3):
   draw.line((a+l,b-s+l,a+l-s*.3,b-s+l+s*.56*(1-l/s)),ink)
 for i in range(0,W,S*15):
  draw.line((i,0,i,H),(240,188,105,105),2)
  for j in range(0,H,S):draw.line((i-3,j,i+3,j),(246,192,121,103))
 for j in range(0,H,S*15):
  draw.line((0,j,W,j),(249,191,111,105),2)
  for i in range(0,W,S):draw.line((i,j-3,i,j+3),(246,192,121,134))
 for a,b,s in ([(-23,-13,101),(3,21,73),(94,34,130),(-133,-21,92),(145,-47,124)] if idx==0 else [(0,-11,99),(101,17,132),(-64,-10,117)]):rose(draw,a,b,s)
 for a,b,title in ([(-1,-16,'M A R E   N O C T I S'),(-72,5,'S E A   O F   B E L L S'),(125,17,'O C E A N U S'),(0,-62,'T h e   W i l d   S o u t h')] if not idx else [(-9,-19,'M A R E   A N T I Q U A'),(73,4,'S E A   O F   A S H')]):
  draw.text(xy(a,b),title,anchor='mm',font=ImageFont.truetype('/usr/share/fonts/opentype/urw-base35/P052-Italic.otf',23),fill=(250,213,142,230))
 im.save('public/map%d.jpg'%idx,quality=88,subsampling=0,optimize=True)
 im.resize((1440,720)).save('/tmp/map%d.jpg'%idx,quality=90)
for i in range(2):plate(i)
