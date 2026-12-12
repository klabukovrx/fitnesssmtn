import numpy as np, math
from PIL import Image, ImageDraw, ImageFont
def render(N=1024, SS=3, full=True, bg=(8,8,10,255)):
    n=N*SS; im=Image.new('RGBA',(n,n),bg); d=ImageDraw.Draw(im,'RGBA')
    S=n*(.36 if full else .4); cx=n*(.5 if full else .51); cy=n*(.44 if full else .54)
    sm=lambda a,b,v: (lambda t:t*t*(3-2*t))(min(1,max(0,(v-a)/(b-a))))
    band=lambda v,a,b,w=.1: sm(a,a+w,v)*(1-sm(b,b+w,v))
    def geo(th):
        R=1*(1+.045*math.sin(2*th+.6)+.03*math.sin(3*th+2.1)+.018*math.sin(5*th+1.3))
        r=.27*(1+.3*math.cos(th+2.35)+.12*math.sin(3*th+.8)+.07*math.sin(6*th+2))   # толще слева сверху, как на образце
        ox=.07*math.cos(2.35); oy=-.07*math.sin(2.35)
        return R*.74, r, ox, oy
    def P(th,ph):
        R,r,ox,oy=geo(th); tw=th+.55*math.cos(ph)*(.6+.4*math.sin(2*th))   # закрутка: линии текут по диагонали
        Rt,rt,_,_=geo(tw)
        rad=Rt+rt*math.cos(ph)*-1; z=rt*math.sin(ph)
        x=rad*math.cos(tw)+ox; y=rad*math.sin(tw)+oy-.06*z
        nx=-math.cos(ph)*math.cos(tw); ny=-math.cos(ph)*math.sin(tw); nz=math.sin(ph)
        return x,y,nx,ny,nz
    def shade(nx,ny,nz,th):
        rx=2*nz*nx; ry=2*nz*ny; rz=2*nz*nz-1
        I=.10+1.1*band(-ry+.3*rx,.25,.8)+.8*band(rx*.85+ry*.25,.6,.82,.05)+.5*band(-rx*.9+ry*.2,.68,.88,.05)+.4*band(ry,.55,.95)
        I+=.5*(1-nz)**3
        return min(1,I)
    def seg(a,b,I,acc,wd):
        if I<.03: return
        col=(255,96,40) if acc else (240,241,252)
        d.line([cx+a[0]*S,cy+a[1]*S,cx+b[0]*S,cy+b[1]*S],fill=col+(int(255*I),),width=wd)
    NT=260 if full else 110; NP=30 if full else 16; wd=max(1,int(SS*N/1024*(1.3 if full else 4.2)))
    accent=lambda th: 5.05<th%(2*math.pi)<5.42
    for i in range(NT):                       # меридианы — поперёк трубы
        th=2*math.pi*i/NT; prev=None
        for j in range(NP+1):
            ph=math.pi*j/NP; x,y,nx,ny,nz=P(th,ph)
            if prev: seg(prev,(x,y),shade(nx,ny,nz,th),accent(th),wd)
            prev=(x,y)
    for j in range(1,NP,2):                   # параллели — вдоль трубы
        ph=math.pi*j/NP; prev=None
        for i in range(NT*2+1):
            th=2*math.pi*i/(NT*2); x,y,nx,ny,nz=P(th,ph)
            if prev: seg(prev,(x,y),shade(nx,ny,nz,th)*.8,False,wd)
            prev=(x,y)
    if full:
        g=(138,142,154,255); u=n/1024
        for fx in (.2,.8):
            d.line([n*fx,n*.05,n*fx,n*.085],fill=g,width=int(2*u)); d.line([n*fx,n*.915,n*fx,n*.95],fill=g,width=int(2*u))
        for k in range(7):
            yy=n*(.14+k*.12); d.line([n*.035,yy,n*.06,yy],fill=g,width=int(2*u)); d.line([n*.94,yy,n*.965,yy],fill=g,width=int(2*u))
        f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf',int(15*u)); fb=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',int(58*u))
        d.text((n*.208,n*.058),'S993',font=f,fill=g); d.text((n*.808,n*.058),'G963',font=f,fill=g); d.text((n*.208,n*.925),'I465',font=f,fill=g); d.text((n*.808,n*.925),'X603',font=f,fill=g)
        d.text((n*.5,n*.875),'КУЗНЯ',font=fb,fill=(244,244,242,255),anchor='mm')
        d.text((n*.5,n*.925),'[ КОЛЬЦО-01 · СВЯЗЬ УСТАНОВЛЕНА ]',font=f,fill=g,anchor='mm')
        d.rectangle([n*.5-150*u,n*.842-2*u,n*.5-128*u,n*.842+20*u],fill=(255,96,40,255))
    return im.resize((N,N),Image.LANCZOS)
if __name__=='__main__':
    render(1024,3,True).convert('RGB').save('ring-1024.png')
    render(512,4,False).convert('RGB').save('ring-icon-512.png')
    render(180,8,False).convert('RGB').save('ring-icon-180.png')
    render(512,4,False,(0,0,0,0)).save('ring-mark.png')
