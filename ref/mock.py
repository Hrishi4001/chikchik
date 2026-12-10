import numpy as np
from PIL import Image, ImageFilter
def printed_mask(im,box,thr=0.28):
    hsv=np.array(im.convert('HSV')).astype(float)
    m=((hsv[...,1]/255>thr)|(hsv[...,2]/255<0.35))
    x0,y0,x1,y1=box
    z=np.zeros(m.shape,bool); z[y0:y1,x0:x1]=m[y0:y1,x0:x1]
    M=Image.fromarray((z*255).astype('uint8'))
    M=M.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MinFilter(5))
    return M
def apply(mock,art,box,seam_m,seam_a=0.345,gloss=1.0):
    W,H=mock.size
    M=printed_mask(mock,box)
    ys,xs=np.where(np.array(M)>0)
    x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max()
    w,h=x1-x0+1,y1-y0+1
    A=art.resize((w,h))
    a=np.array(art).astype(float)
    ah,aw=a.shape[:2]
    sm=int(h*seam_m); sa=int(ah*seam_a)
    top=art.crop((0,0,aw,sa)).resize((w,sm),Image.LANCZOS)
    bot=art.crop((0,sa,aw,ah)).resize((w,h-sm),Image.LANCZOS)
    layer=Image.new('RGB',(W,H),(0,0,0))
    layer.paste(top,(x0,y0)); layer.paste(bot,(x0,y0+sm))
    L=np.array(layer).astype(float)
    g=np.array(mock.convert('L')).astype(float)
    lo=np.array(mock.convert('L').filter(ImageFilter.GaussianBlur(40))).astype(float)
    # gloss: specular highlights brighter than local mean; shade from edge falloff
    spec=np.clip((g-lo-45)/255*3.0,0,1)*gloss
    xx=np.arange(W)[None,:]
    fall=1-0.25*np.clip(np.abs((xx-(x0+x1)/2)/(w/2)),0,1)**2
    L=L*fall[...,None]
    L=255-(255-L)*(1-spec[...,None]*0.7)
    # seam line darkening
    L[y0+sm-2:y0+sm+1,x0:x1]*=0.25
    Mf=np.array(M.filter(ImageFilter.GaussianBlur(1.2))).astype(float)/255
    out=np.array(mock).astype(float)*(1-Mf[...,None])+np.clip(L,0,255)*Mf[...,None]
    return Image.fromarray(out.astype('uint8')),(x0,x1,y0,y1)
if __name__=='__main__':
    mock=Image.open('m5.jpg').convert('RGB')
    a1=Image.open('thermal-flip-top-lighter-1.jpg').convert('RGB').crop((332,212,868,988))
    a2=Image.open('thermal-flip-top-lighter-2.jpg').convert('RGB').crop((332,212,868,988))
    o,b1=apply(mock,a1,(90,300,420,730),0.405)
    o,b2=apply(o,a2,(440,300,780,730),0.405)
    print(b1,b2)
    o.save('out-mockup-multi.png')
