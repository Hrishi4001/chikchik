import numpy as np
from PIL import Image, ImageFilter
from mock import printed_mask
mock=Image.open('m3.jpg').convert('RGB')
W,H=mock.size
M=printed_mask(mock,(300,140,880,1030))
Ma=np.array(M)>0
art=Image.open('thermal-flip-top-lighter-1.jpg').convert('RGB').crop((332,212,868,988))
A=np.array(art).astype(float); ah,aw=A.shape[:2]
XF0,XF1,XS1=333,746,868
out=np.array(mock).astype(float)
g=np.array(mock.convert('L')).astype(float)
lo=np.array(mock.convert('L').filter(ImageFilter.GaussianBlur(40))).astype(float)
spec=np.clip((g-lo-45)/255*3.0,0,1)
Lyr=np.zeros((H,W,3)); keep=np.zeros((H,W),bool)
SEAM=0.345
ref0,ref1=235,1010
for x in range(XF0,XS1):
    ytop_line=190+(x-335)*0.095 if x<=XF1 else 232-(x-XF1)*0.02
    col=Ma[:,x].copy(); col[:int(ytop_line)]=False
    ys=np.where(col)[0]
    if len(ys)<20: continue
    y0,y1=ys.min(),ys.max()
    if x>XF1:
        y0=int(ref0+(x-XF1)*-0.12); y1=int(ref1+(x-XF1)*-0.55)
    elif x>XF1-3: ref0,ref1=y0,y1
    if x<=XF1:
        u=(x-XF0)/(XF1-XF0)*0.88
        ysm=483+(x-335)*0.2
    else:
        u=0.88+(x-XF1)/(XS1-XF1)*0.12
        ysm=y0+(y1-y0)*0.41
    ysm=min(max(ysm,y0+5),y1-5)
    yy=np.arange(y0,y1+1)
    v=np.where(yy<ysm,(yy-y0)/(ysm-y0)*SEAM,SEAM+(yy-ysm)/(y1-ysm)*(1-SEAM))
    ax=min(int(u*aw),aw-1)
    ay=np.clip((v*ah).astype(int),0,ah-1)
    Lyr[yy,x]=A[ay,ax]; keep[yy,x]=True
    k=int(ysm); Lyr[k-1:k+1,x]*=0.25
Lyr=Lyr*(1-0.18*np.clip((np.arange(W)[None,:]-XF0)/(XS1-XF0),0,1)**1.5)[...,None]
Lyr=255-(255-Lyr)*(1-spec[...,None]*0.7)
keep[525:600,755:880]=False
Mf=np.array(Image.fromarray((keep*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2))).astype(float)/255
o=out*(1-Mf[...,None])+np.clip(Lyr,0,255)*Mf[...,None]
top=np.zeros((H,W),bool); top[140:260,330:870]=True
tm=top&(Mf<0.5)&(np.abs(o[...,1]-o[...,0])>20)
o[tm]=o[tm][:,[2,0,1]]*np.array([.5,.9,1.3])
Image.fromarray(np.clip(o,0,255).astype('uint8')).save('out-mockup-3q.png')
