import numpy as np, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
N=1024
rs=np.random.RandomState(7)
def sm(a,b,v):
    t=np.clip((v-a)/(b-a),0,1); return t*t*(3-2*t)
def band(v,a,b,w=.08): return sm(a,a+w,v)*(1-sm(b,b+w,v))
def field(n=N, scale=.37, cy=.52, cx=.5):
    ys,xs=np.mgrid[0:n,0:n].astype(np.float64)
    x=(xs/n-cx)/scale; y=(ys/n-cy)/scale
    x=x-.07*math.cos(2.35); y=y+.07*math.sin(2.35)
    th=np.arctan2(y,x); L=np.hypot(x,y)
    R=.74*(1+.045*np.sin(2*th+.6)+.03*np.sin(3*th+2.1)+.018*np.sin(5*th+1.3))
    r=.27*(1+.3*np.cos(th+2.35)+.12*np.sin(3*th+.8)+.07*np.sin(6*th+2))
    d=np.abs(L-R); h=np.sqrt(np.maximum(0,r*r-d*d))
    k=np.arange(-6,7); kk=np.exp(-k*k/8.0); kk/=kk.sum()
    hf=np.apply_along_axis(lambda m:np.convolve(m,kk,'same'),0,h); hf=np.apply_along_axis(lambda m:np.convolve(m,kk,'same'),1,hf)
    gy,gx=np.gradient(hf,1/(n*scale))
    nz=1/np.sqrt(1+gx*gx+gy*gy); nx=-gx*nz; ny=-gy*nz
    rx=2*nz*nx; ry=2*nz*ny; rz=2*nz*nz-1
    I=.02+1.15*band(-ry+.25*rx,.3,.8)+.9*band(rx*.85+ry*.25,.62,.8,.04)+.55*band(-rx*.9+ry*.2,.7,.86,.04)+.45*band(ry,.55,.92)
    a=np.arctan2(ry,rx); I+=.45*np.clip(np.sin(9*a+3*rz),0,1)**14*(1-sm(.1,.7,rz)); I+=.35*(1-nz)**3
    mask=sm(0,.012,hf); I=np.clip(I,0,1)**.85*mask
    return I,mask,hf,th
I,M,H,TH=field()
def rgb(arr): return Image.fromarray((np.clip(arr,0,1)*255).astype(np.uint8),'RGB')
def col(hexs): return np.array([int(hexs[i:i+2],16)/255 for i in (1,3,5)])
def lerp(a,b,t): return a+(b-a)*t[...,None]
BAY=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16+1/32
fm=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf',22)
def ticks(im,c=(138,142,154)):
    d=ImageDraw.Draw(im)
    for fx,t in ((.2,'S993'),(.8,'G963')): d.line([N*fx,40,N*fx,76],fill=c,width=2); d.text((N*fx+8,46),t,font=fm,fill=c)
    for fx,t in ((.2,'I465'),(.8,'X603')): d.line([N*fx,N-76,N*fx,N-40],fill=c,width=2); d.text((N*fx+8,N-70),t,font=fm,fill=c)
    return im
out={}
# 1. Синий полутон
ys,xs=np.mgrid[0:N,0:N]
bg=lerp(col('#1A16B0'),col('#6B2BE6'),ys/N)
cell=14; cxm=(xs//cell)*cell+cell/2; cym=(ys//cell)*cell+cell/2
Ic=I[np.clip(cym.astype(int),0,N-1),np.clip(cxm.astype(int),0,N-1)]; Mc=M[np.clip(cym.astype(int),0,N-1),np.clip(cxm.astype(int),0,N-1)]
dist=np.hypot(xs-cxm,ys-cym); rad=cell*.56*np.sqrt(np.clip(Ic*.9+.12*Mc,0,1))
dot=sm(0,1.2,rad-dist)
bgd=sm(0,1,1.6-dist)*.16
a=lerp(bg+bgd[...,None]*.6,np.broadcast_to(col('#F2F4FF'),bg.shape),dot)
im=rgb(a); d=ImageDraw.Draw(im); d.rectangle([64,N-150,64+150,N-150+54],fill=(228,242,58)); d.text((78,N-138),'КУЗНЯ',font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',30),fill=(18,16,122))
out['01-siniy-poluton']=im
# 2. Пиксельный хром с оранжевыми искрами
n=128; Is,Ms,_,_=field(n)
thr=np.tile(BAY,(n//4,n//4)); on=(Is>thr*.9)&(Ms>.3)
p=np.zeros((n,n,3)); p[:]=col('#0B0B0D'); p[on]=col('#F0F1FA'); mid=(Is>thr*.45)&(Ms>.3)&~on; p[mid]=col('#55565E')
sp=on&(rs.rand(n,n)<.035); p[sp]=col('#FF6028')
out['02-pikselnyy-hrom']=ticks(rgb(p).resize((N,N),Image.NEAREST))
# 3. Крупинки
p=np.zeros((N,N,3)); p[:]=col('#0B0B0D')
pts=rs.rand(420000,2); px=(pts[:,0]*N).astype(int); py=(pts[:,1]*N).astype(int)
pr=M[py,px]*(.1+.9*I[py,px])+.004; keep=rs.rand(len(px))<pr; px,py=px[keep],py[keep]
br=.45+.55*rs.rand(len(px)); org=rs.rand(len(px))<.03
for dx in (0,1):
    for dy in (0,1):
        xx=np.clip(px+dx,0,N-1); yy=np.clip(py+dy,0,N-1)
        p[yy,xx]=np.where(org[:,None],col('#FF6A2E'),br[:,None]*col('#F4F4FA'))
out['03-krupinki']=ticks(rgb(p))
# 4. Изолинии
f=(H*26+2.2*np.sin(TH*2)+I*1.5); fr=f-np.floor(f); line=sm(.0,.06,fr)*(1-sm(.14,.22,fr))
g=(.06+.94*line*(.25+.75*I))*M
p=np.stack([g*.97,g*.98,g],-1)+col('#0A0A0C')*(1-M[...,None])
out['04-izolinii']=ticks(rgb(p))
# 5. Оранжевое литьё
t=np.clip(I*1.15,0,1); c=np.where(t[...,None]<.5,lerp(col('#4A0E02'),col('#F2440F'),t*2),lerp(col('#F2440F'),col('#FFD2B0'),(t-.5)*2))
p=c*M[...,None]+col('#0A0A0C')*(1-M[...,None])
im=rgb(p); d=ImageDraw.Draw(im)
for i in range(4):
    for j in range(2): d.rounded_rectangle([70+i*46,70+j*46,70+i*46+30,70+j*46+30],4,fill=(44,45,50))
for i in range(3): d.ellipse([N-230+i*62,N-150,N-230+i*62+46,N-104],outline=(52,53,58),width=12)
d.text((N//2,N-70),'K7533U-141-77',font=fm,fill=(244,244,242),anchor='mm')
out['05-oranzhevoe-litye']=im
# 6. Помехи
t=np.clip(I,0,1); c=np.where(t[...,None]<.5,lerp(col('#08124A'),col('#2E6CFF'),t*2),lerp(col('#2E6CFF'),col('#C8FFF4'),(t-.5)*2))
bg=lerp(col('#0A1040'),col('#16306A'),ys/N); p=c*M[...,None]+bg*(1-M[...,None])
r2=np.roll(p[...,0],10,1); b2=np.roll(p[...,2],-10,1); p=np.stack([np.maximum(r2*.9,p[...,0]*.6)+.25*np.roll(M*I,14,1),p[...,1],b2],-1)
for (y0,hh,sh) in ((300,46,60),(520,28,-90),(700,70,36),(180,20,-40)): p[y0:y0+hh]=np.roll(p[y0:y0+hh],sh,1)
st=((xs%10)<4)
for (x0,y0,w,hh) in ((40,360,260,150),(760,560,220,120),(120,760,180,110)): reg=p[y0:y0+hh,x0:x0+w]; reg[st[y0:y0+hh,x0:x0+w]]=np.clip(reg[st[y0:y0+hh,x0:x0+w]]+.35,0,1)
im=rgb(p); d=ImageDraw.Draw(im)
for gx in range(96,N,184):
    for gy in range(96,N,184): d.line([gx-12,gy,gx+12,gy],fill=(201,167,255),width=2); d.line([gx,gy-12,gx,gy+12],fill=(201,167,255),width=2)
d.ellipse([760,200,830,270],outline=(240,244,255),width=2); d.line([785,235,805,235],fill=(240,244,255),width=2); d.line([795,225,795,245],fill=(240,244,255),width=2); d.text((842,204),'01 Set',font=fm,fill=(240,244,255))
out['06-pomehi']=im
# 7. Зелёный ЭЛТ
g=np.clip(I*1.1,0,1); scan=.72+.28*((ys%6)<3)
p=np.stack([g*.25,g,g*.45],-1)*scan[...,None]*M[...,None]+col('#03140A')*(1-M[...,None])*scan[...,None]
im=rgb(p); glow=im.filter(ImageFilter.GaussianBlur(14)); im=Image.fromarray(np.clip(np.asarray(im).astype(int)+np.asarray(glow).astype(int)*.7,0,255).astype(np.uint8))
d=ImageDraw.Draw(im); d.text((N//2,N-80),'ЗАГРУЗКА',font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf',44),fill=(120,255,160),anchor='mm')
out['07-zelenyy-elt']=im
# 8. Кислотный: жёлтое кольцо с тёмной сеткой на фиолетовом
mesh=(np.abs(((TH*42/(2*math.pi))%1)-.5)>.42)|(np.abs(((H*9)%1)-.5)>.4)
c=np.where(mesh[...,None],col('#15128A'),lerp(col('#B9C81E'),col('#F3FF6A'),np.clip(I*1.3,0,1)))
dots=(np.hypot(xs%16-8,ys%16-8)<1.6)
bg=np.where(dots[...,None],col('#2A26B8'),col('#15128A'))
p=c*M[...,None]+bg*(1-M[...,None])
im=rgb(p); d=ImageDraw.Draw(im); d.rectangle([N-300,N-140,N-64,N-80],fill=(255,79,195)); d.text((N-182,N-110),'//КУЗНЯ',font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',34),fill=(21,18,138),anchor='mm')
out['08-kislotnyy']=im
for k,v in out.items(): v.save('/home/user/fitnesssmtn/design/logos/'+k+'.png')
# общий лист
T=420; sheet=Image.new('RGB',(T*4+50,T*2+110),(18,18,20)); d=ImageDraw.Draw(sheet); fl=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
names=['1 · Синий полутон','2 · Пиксельный хром','3 · Крупинки','4 · Изолинии','5 · Оранжевое литьё','6 · Помехи','7 · Зелёный экран','8 · Кислотный']
for i,(k,v) in enumerate(out.items()):
    x=10+(i%4)*(T+10); y=10+(i//4)*(T+50); sheet.paste(v.resize((T,T),Image.LANCZOS),(x,y)); d.text((x+6,y+T+8),names[i],font=fl,fill=(240,240,240))
sheet.save('/home/user/fitnesssmtn/design/logos/00-vse-varianty.png')
