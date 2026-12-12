import numpy as np, sys
from PIL import Image
def render(N=1024, SS=2, pad=1.0, bg=True):
    n=N*SS
    ys,xs=np.mgrid[0:n,0:n].astype(np.float64)
    x=(xs/n*2-1)*1.12*pad; y=(ys/n*2-1)*1.12*pad
    # жидкая деформация
    wx=x+.022*np.sin(3.1*y+.7)+.01*np.sin(7.3*x*y+1.9); wy=y+.022*np.sin(2.7*x+2.1)+.01*np.sin(6.1*x-4.2*y)
    def ring(cx,cy,R,r,amp,ph):
        dx=wx-cx; dy=wy-cy; th=np.arctan2(dy,dx); L=np.hypot(dx,dy)
        rr=r*(1+amp*(.4*np.sin(2*th+ph)+.4*np.sin(5*th+2.3*ph)+.2*np.sin(7*th-ph)))
        RR=R*(1+.022*np.sin(2*th+ph*1.7)+.012*np.sin(4*th-ph))
        d=np.abs(L-RR); return np.sqrt(np.maximum(0,rr*rr-d*d))
    h1=ring(0,.24,.46,.2,.13,1.0)        # тело гири
    h2=ring(0,-.5,.27,.105,.14,2.4)     # ручка
    k=22.0; h=np.log(np.exp(k*h1)+np.exp(k*h2))/k - np.log(2)/k
    h=np.where((h1<=0)&(h2<=0),0,h)
    # сглаживание высоты для мягких бликов
    def blur(v,rad):
        kx=np.arange(-3*rad,3*rad+1); kk=np.exp(-kx*kx/(2.0*rad*rad)); kk/=kk.sum()
        v=np.apply_along_axis(lambda m:np.convolve(m,kk,'same'),0,v); return np.apply_along_axis(lambda m:np.convolve(m,kk,'same'),1,v)
    hf=blur(h,max(1,int(SS*2.5)))
    gy,gx=np.gradient(hf, 2*1.12*pad/n)
    nz=1/np.sqrt(1+gx*gx+gy*gy); nx=-gx*nz; ny=-gy*nz
    rx=2*nz*nx; ry=2*nz*ny; rz=2*nz*nz-1
    sm=lambda a,b,v: np.clip((v-a)/(b-a),0,1)**2*(3-2*np.clip((v-a)/(b-a),0,1))
    band=lambda v,a,b,w=.07: sm(a,a+w,v)*(1-sm(b,b+w,v))
    I=np.full_like(h,.015)
    I+=1.15*band(-ry+.25*rx,.30,.80)                 # верхний софтбокс
    I+=.9*band(rx*.85+ry*.25,.62,.80,.04)            # боковая полоса
    I+=.55*band(-rx*.9+ry*.2,.70,.86,.04)            # левая полоса
    I+=.45*band(ry,.55,.92)*sm(.0,.5,np.abs(rx)+.3)  # нижняя подсветка
    a=np.arctan2(ry,rx)
    I+=.45*np.clip(np.sin(9*a+3*rz),0,1)**14*(1-sm(.1,.7,rz))  # струи у краёв
    I+=.35*(1-nz)**3
    I*=.7+.3*sm(-.2,.6,rz*-1+.5)
    I+=.22*sm(.75,.98,rz)*band(-ny*3+nx,.0,.5,.2)  # центр трубы темнее (отражает камеру)
    mask=sm(0,.012,hf)
    I=np.clip(I,0,1)**.85*mask
    rgb=np.stack([I*.98,I*.99,I*1.0],-1)
    if bg: out=(np.clip(rgb,0,1)*255).astype(np.uint8); im=Image.fromarray(out,'RGB')
    else:
        al=(mask*255).astype(np.uint8); out=(np.clip(rgb,0,1)*255).astype(np.uint8); im=Image.fromarray(np.dstack([out,al]),'RGBA')
    return im.resize((N,N),Image.LANCZOS)
if __name__=='__main__':
    render(1024).save('logo-1024.png'); render(512,2,1.18).save('icon-512.png'); render(180,4,1.18).save('icon-180.png'); render(512,2,1.0,False).save('logo-alpha.png')
