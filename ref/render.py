import numpy as np
from PIL import Image, ImageDraw, ImageFilter
rng=np.random.default_rng(3)
S=2000
art=Image.open('thermal-flip-top-lighter-1.jpg').convert('RGB').crop((332,212,868,988))
art2=Image.open('thermal-flip-top-lighter-2.jpg').convert('RGB').crop((332,212,868,988))
def bg(glowA=(255,90,20),glowB=(30,80,255)):
    y,x=np.mgrid[0:S,0:S].astype(float)/S
    b=np.zeros((S,S,3))
    b+=np.array([8,8,12])
    for c,(cx,cy,r,k) in ((glowB,(0.12,0.3,.55,.35)),(glowA,(0.9,0.75,.5,.3))):
        d=np.exp(-(((x-cx)**2+(y-cy)**2)/r**2)*2.2)
        b+=d[...,None]*np.array(c)*k*0.5
    return b
def screen(base,layer): return 255-(255-base)*(255-layer)/255
def body(art,w,h,r=70):
    a=np.array(art.resize((w,h),Image.LANCZOS)).astype(float)
    m=Image.new('L',(w*2,h*2),0);ImageDraw.Draw(m).rounded_rectangle((0,0,w*2-1,h*2-1),r*2,fill=255)
    m=m.resize((w,h),Image.LANCZOS)
    mm=np.array(m).astype(float)/255
    # edge bevel from blurred mask
    bl=np.array(m.filter(ImageFilter.GaussianBlur(18))).astype(float)/255
    edge=np.clip(1-bl*1.15,0,1)  # near edge ->1
    x=np.linspace(0,1,w)[None,:]*np.ones((h,1))
    yy=np.linspace(0,1,h)[:,None]*np.ones((1,w))
    shade=0.78+0.22*np.cos((x-0.5)*np.pi*0.9)  # curvature falloff
    a*=shade[...,None]
    # glossy streaks (clear coat)
    spec=0.22*np.exp(-((x-0.18)/0.035)**2)+0.10*np.exp(-((x-0.8)/0.06)**2)+0.05*np.exp(-((x-0.45)/0.2)**2)*(1-yy)
    spec*=np.clip(1.0-yy*0.5,0.3,1)
    a=screen(a,255*spec[...,None]*np.array([1,1,1]))
    # chrome edge rim
    rim=np.clip(edge*1.4,0,1)
    chrome=(150+90*np.cos(yy*9+x*6))[...,None]*np.array([1,1,1.05])
    a=a*(1-rim[...,None]*.85)+chrome*rim[...,None]*.85
    # seam
    sy=int(h*0.395)
    pass
    return a,mm,sy
def paste(canvas,a,mm,x0,y0):
    h,w=mm.shape
    reg=canvas[y0:y0+h,x0:x0+w]
    canvas[y0:y0+h,x0:x0+w]=reg*(1-mm[...,None])+a*mm[...,None]
def hinge(canvas,x,y,h):
    for i in range(h):
        v=170+80*np.sin(i*0.9)
        canvas[y+i,x:x+26]=np.clip([v,v,v*1.04],0,255)
    canvas[y:y+h,x:x+4]*=0.5
def finish(c,name,warm=None):
    img=np.clip(c,0,255)
    y,x=np.mgrid[0:S,0:S].astype(float)/S-0.5
    vig=1-0.75*np.clip((x**2+y**2)*2.2,0,1)
    img*=vig[...,None]
    n=rng.normal(0,5,(S,S,1)); img=np.clip(img+n,0,255)
    Image.fromarray(img.astype('uint8')).save(name,quality=95)

# ---- HERO
c=bg()
w,h=860,1240; x0,y0=570,230
# floor: glossy reflection
a,mm,sy=body(art,w,h)
shadow=Image.new('L',(S,S),0);ImageDraw.Draw(shadow).ellipse((x0-60,y0+h-40,x0+w+60,y0+h+60),fill=200)
sh=np.array(shadow.filter(ImageFilter.GaussianBlur(40))).astype(float)/255
c*=(1-0.85*sh[...,None])
# reflection
refl=a[::-1]*np.linspace(0.45,0,h)[:,None,None]; rm=mm[::-1]*np.linspace(1,0,h)[:,None]
rb=np.array(Image.fromarray(refl.astype('uint8')).filter(ImageFilter.GaussianBlur(5))).astype(float)
ry=y0+h+6
hh=min(h,S-ry)
c[ry:ry+hh,x0:x0+w]=c[ry:ry+hh,x0:x0+w]*(1-rm[:hh,:,None]*0.6)+rb[:hh]*rm[:hh,:,None]
# drop glow beneath
paste(c,a,mm,x0,y0)
hinge(c,x0+w-4,int(y0+h*0.345)-85,170)
# rim light spill on floor from art colours
finish(c,'out-hero.png')

