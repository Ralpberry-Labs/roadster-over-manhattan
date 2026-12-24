# Sculpts the Statue of Liberty as a distance field (metres, feet at y=0, facing +z) and casts it into data/marks.bin
import numpy as np,numba as nb,sys,gzip,struct,time
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter,map_coordinates
from math import *
J=nb.njit(fastmath=True,cache=False)
@J
def cl(x,a,b):return a if x<a else b if x>b else x
@J
def ss(a,b,x):
    t=cl((x-a)/(b-a),0.,1.);return t*t*(3-2*t)
@J
def mx(a,b,t):return a+(b-a)*t
@J
def smin(a,b,k):
    h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25
@J
def smax(a,b,k):return -smin(-a,-b,k)
@J
def h1(n):
    x=sin(n*127.1+311.7)*43758.5453;return x-floor(x)
@J
def vn(x,y):
    i=floor(x);j=floor(y);f=x-i;g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);a=h1(i+57*j);b=h1(i+1+57*j);c=h1(i+57*(j+1));d=h1(i+1+57*(j+1));return mx(mx(a,b,f),mx(c,d,f),g)
@J
def cap(x,y,z,ax,ay,az,bx,by,bz,r0,r1):
    ux,uy,uz=bx-ax,by-ay,bz-az;t=cl(((x-ax)*ux+(y-ay)*uy+(z-az)*uz)/(ux*ux+uy*uy+uz*uz),0.,1.);return sqrt((x-ax-ux*t)**2+(y-ay-uy*t)**2+(z-az-uz*t)**2)-mx(r0,r1,t)
@J
def ell(x,y,z,cx,cy,cz,a,b,c):
    x-=cx;y-=cy;z-=cz;k0=sqrt((x/a)**2+(y/b)**2+(z/c)**2);k1=sqrt((x/a/a)**2+(y/b/b)**2+(z/c/c)**2);return k0*(k0-1)/max(k1,1e-6)
@J
def box(x,y,z,a,b,c,r):
    qx,qy,qz=abs(x)-a+r,abs(y)-b+r,abs(z)-c+r;return sqrt(max(qx,0.)**2+max(qy,0.)**2+max(qz,0.)**2)+min(max(qx,max(qy,qz)),0.)-r
# a pleat: broad rounded ridge, narrow deep valley
@J
def pipe(s):
    u=s-floor(s);v=abs(2*u-1);q=1-v*v*v;return sqrt(q*q*.96+.022)-.02
YS=np.array([0,1.2,4,8,12,16,19,22,24.5,26.3,27.6,28.6]);RX=np.array([5.9,5.65,5.30,5.05,4.95,4.75,4.45,4.25,4.05,3.55,2.35,1.3]);RZ=np.array([5.3,5.0,4.65,4.40,4.25,3.95,3.55,3.35,3.05,2.45,1.75,1.2]);CZ=np.array([-.1,-.1,0,.15,.2,.1,0,.05,.0,-.15,-.25,-.25])
@J
def lerpT(y,A):
    n=len(YS)
    if y<=YS[0]:return A[0]
    for i in range(1,n):
        if y<=YS[i]:
            t=(y-YS[i-1])/(YS[i]-YS[i-1]);t=t*t*(3-2*t)*.55+t*.45;return A[i-1]+(A[i]-A[i-1])*t
    return A[n-1]
@J
def robe(x,y,z):
    cz=lerpT(y,CZ);rx=lerpT(y,RX);rz=lerpT(y,RZ);zz=z-cz;th=atan2(x/rx,zz/rz);rad=sqrt((x/rx)**2+(zz/rz)**2);sc=(rx+rz)*.5
    # the left knee presses forward through the cloth, the right leg trails
    knee=.95*exp(-((th-.42)/.42)**2-((y-10.2)/4.6)**2)+.30*exp(-((th-.38)/.30)**2-((y-4.5)/4.)**2)-.30*exp(-((th+.05)/.20)**2-((y-8)/6.)**2)
    down=ss(20.,12.,y)
    # long pleats that fall from the waist, wandering and merging
    w=.55*sin(y*.21+th*2.)+.35*(vn(th*2.3+9,y*.13)-.5)*2
    fr=1-.75*exp(-((th-.42)/.36)**2-((y-10.2)/4.)**2)      # stretched smooth over the knee
    p1=pipe(th*2.15+w*.55+.2);p2=pipe(th*4.9+w*1.3+.6+.25*sin(y*.4));p3=pipe(th*10.7+w*2.0+.35*sin(y*.7+th*3))
    f=((p1-.62)*.95*mx(.35,1.,ss(17.,6.,y))+(p2-.7)*.50+(p3-.75)*.20)*fr*down
    # gathered cloth above the girdle and over the breast
    up=1-down;b=pipe(th*4.4+.22*sin(y*.7+th*3)+y*.05);f+=up*(b-.6)*.30*ss(28.0,25.6,y);rn=sqrt(x*x*.62+(y-28.9)**2);f+=(pipe(rn*.78+.1)-.55)*.13*ss(5.2,3.0,rn)*ss(1.5,2.2,rn)*ss(1.5,.8,abs(th))
    bust=.55*exp(-((abs(th)-.42)/.33)**2-((y-23.6)/1.7)**2)
    r1=rad*sc-sc-f-knee-bust
    # hem kicks out and breaks over the feet
    r1-=.35*ss(1.6,.2,y)*(.5+.5*sin(th*9+1.))
    d=r1*.62
    # the cloak: from the left shoulder round the back, under the right arm and up across the front to the left forearm
    lo=13.2-4.6*sin(th+.10)*(1 if th>0 else 1.)+1.3*cos(2*th+.5)   # lower edge
    lo=mx(lo,8.2,ss(1.9,2.8,abs(th)));lo=lo if th<0 else mx(lo,10.2,ss(.5,1.5,th)*.7)
    hi=20.6+5.4*ss(-.35,1.05,th)+7.*ss(1.6,2.4,abs(th));hi=min(hi,27.3)
    tl=y-lo-.45*sin(th*7+1.)*.5;tu=hi-y+.25*sin(th*5)
    e=ss(-.05,.25,tl)*ss(-.1,.5,tu)
    sw=y*.62+1.9*cos(th-.55)+.9*sin(th*1.3+.4)+.5*(vn(th*2.1,y*.21)-.5)*2            # swags hang between shoulder and hip
    g=(pipe(sw)-.62)*.62+(pipe(sw*2.35+.3+th)-.7)*.24+(pipe(th*3.4+w)-.7)*.30*ss(17.,11.,y)
    r2=rad*sc-sc-knee*.7-bust*.8-.48-g*mx(.5,1.,ss(26.,21.,y))
    d2=max(r2,-min(tl*1.0,tu*1.0))*.62
    d=smin(d,d2,.16)
    # rolled edge of the cloak
    d=min(d,(sqrt((rad*sc-sc-knee*.7-bust*.8-.55)**2+(tl*.85)**2)-.24)*.6 if e<1 and abs(tl)<1.2 else 9.)
    d=max(d,y-28.4);return max(d,-y+.0)
@J
def body(x,y,z):
    d=robe(x,y,z)
    # shoulders
    d=smin(d,cap(x,y,z,-2.6,26.0,-.35,2.8,26.1,-.35,1.55,1.6),.9)
    # left arm bent, forearm forward under the cloak, tablet in the crook
    fa=atan2(x-4.6,z-.5);n=.24*pipe(fa*1.45+y*.10)+.09*pipe(fa*3.4+y*.23)
    d=smin(d,cap(x,y,z,3.2,25.6,-.25,5.1,20.4,.1,1.75,1.62)-n,.7);d=smin(d,cap(x,y,z,5.1,20.3,.2,4.0,18.5,3.7,1.60,1.05)-n,.6)
    # cloth cascading from the forearm
    for q in range(6):
        a=[5.55,5.25,4.75,4.2,3.7,5.75][q];c=[.6,1.7,2.7,3.5,4.0,-.5][q];b=[9.2,7.6,6.4,8.3,10.4,11.4][q];r=[.62,.60,.66,.55,.46,.60][q]
        d=smin(d,cap(x+.10*sin(y*.9+q),y,z,a,18.8,c,a-.35+.1*q,b,c+.25,r*.8,r*1.15)-.20*pipe((x*.55+z*.95)*1.35+y*.05+q*.3)-.07*pipe((x*.55+z*.95)*3.1-y*.09),.16)
    # right shoulder: the sleeve slides down the raised arm and bunches
    fb=atan2(x+3.7,z+.1);k=.30*pipe(fb*1.75+y*.13)+.10*pipe(fb*4.1-y*.21)
    d=smin(d,cap(x,y,z,-3.0,25.6,-.2,-4.15,29.3,.25,1.95,1.50)-k,.6);d=smax(d,-cap(x,y,z,-4.25,29.9,.3,-4.4,31.4,.45,1.02,1.25),.25)
    # hanging sleeve point
    d=smin(d,cap(x,y,z,-4.6,28.2,-.6,-4.9,23.6,-.9,.95,.42)-k*.7,.5)
    # feet
    d=min(d,smin(ell(x,y,z,-1.7,.25,5.25,.78,.50,1.5),ell(x,y,z,2.0,.25,5.1,.78,.50,1.5),.1))
    d=max(d,-y)
    return d
@J
def tablet(x,y,z):
    # leans outwards on the arm; keystone shape, raised letters
    x-=4.35;y-=21.2;z-=3.55;a=.36;x,y=x*cos(a)-y*sin(a),x*sin(a)+y*cos(a);b=.22;y,z=y*cos(b)+z*sin(b),-y*sin(b)+z*cos(b);c=-.40;x,z=x*cos(c)+z*sin(c),-x*sin(c)+z*cos(c)
    d=box(x,y,z,2.07,3.6,.31,.12);d=max(d,-box(x,y,z-.31,1.80,3.32,.05,.02))
    # JULY IV MDCCLXXVI as raised strokes
    if z>.1 and abs(x)<1.7:
        for r in range(3):
            yy=y-(1.55-1.25*r);n=[4,2,10][r];w=[.62,.62,.31][r];u=x/w+n*.5;i=floor(u)
            if 0<=i<n and abs(yy)<.42:
                f=(u-i-.5)*w;s=abs(f)-.05;t=abs(abs(f)-w*.24)-.045;d=min(d,max(max(min(s if (int(i)+r)%3 else t,abs(yy+.36)-.05 if (int(i)%2)==0 else 9.),abs(yy)-.40),max(abs(f)-w*.38,abs(z-.29)-.07)))
    return d
@J
def fingers(x,y,z,cx,cy,cz,dx,dz,n,s):
    d=9.
    for i in range(n):
        o=(i-(n-1)*.5)*.44*s;d=min(d,cap(x,y,z,cx+dx*o,cy+.05*i,cz+dz*o,cx+dx*o*.95-.1*dz,cy+.62*s,cz+dz*o+.35*s,.21*s,.17*s))
    return d
@J
def bodyall(x,y,z):
    d=body(x,y,z);d=min(d,tablet(x,y,z))
    # left hand round the foot of the tablet
    d=smin(d,ell(x,y,z,3.75,18.1,4.15,.85,.55,.95),.4)
    for i in range(4):
        X=3.0+i*.46;d=smin(d,cap(x,y,z,X,17.75,4.2,X-.05,18.15,5.02,.22,.20),.10);d=smin(d,cap(x,y,z,X-.05,18.15,5.02,X-.08,18.95,4.86,.20,.16),.06)
    return d
H0=28.6;HZ=.15
@J
def head(x,y,z):
    Y=y-H0;Z=z-HZ;ax=abs(x)
    d=ell(x,Y,Z,0,3.25,-.12,1.46,1.95,1.80);d=smin(d,ell(x,Y,Z,0,1.62,.36,1.15,1.60,1.31),.5)
    d=smin(d,ell(ax,Y,Z,.68,1.74,.98,.52,.62,.55),.34)                       # cheekbones
    d=smin(d,ell(x,Y,Z,0,.34,1.36,.42,.36,.40),.30)                          # chin
    d=smin(d,cap(ax,Y,Z,.42,.92,.55,1.04,1.12,-.15,.42,.50),.35)               # jaw
    d=smin(d,ell(x,Y,Z,0,1.00,1.34,.55,.36,.34),.25)                         # muzzle
    d=smax(d,-ell(ax,Y,Z,.60,2.44,2.02,.50,.27,.52),.20)                     # sockets
    d=smin(d,cap(ax,Y,Z,.16,2.76,1.62,.66,2.90,1.56,.10,.10),.20);d=smin(d,cap(ax,Y,Z,.66,2.90,1.56,1.12,2.74,1.08,.10,.08),.18)  # brow
    d=smin(d,cap(x,Y,Z,0,2.84,1.62,0,1.66,2.00,.135,.175),.15);d=smin(d,ell(x,Y,Z,0,1.60,2.02,.185,.16,.18),.10);d=smin(d,ell(ax,Y,Z,.205,1.52,1.80,.125,.14,.19),.08)
    d=smax(d,-ell(ax,Y,Z,.105,1.40,1.90,.055,.05,.12),.02)
    d=min(d,ell(ax,Y,Z,.60,2.42,1.20,.36,.31,.36))                           # eyes
    for i in range(6):                                                       # lids follow the ball
        t0=i/6.;t1=(i+1)/6.;x0=mx(.27,.96,t0);x1=mx(.27,.96,t1);u0=2.38+.205*sin(pi*t0**.85);u1=2.38+.205*sin(pi*t1**.85);w0=2.38-.135*sin(pi*t0);w1=2.38-.135*sin(pi*t1);z0=1.42+.17*sin(pi*(t0*.86+.10));z1=1.42+.17*sin(pi*(t1*.86+.10))
        d=smin(d,cap(ax,Y,Z,x0,u0,z0,x1,u1,z1,.052,.052),.030);d=smin(d,cap(ax,Y,Z,x0,w0,z0-.02,x1,w1,z1-.02,.036,.036),.030)
    d=smin(d,cap(ax,Y,Z,0,1.12,1.665,.17,1.17,1.65,.085,.085),.05);d=smin(d,cap(ax,Y,Z,.17,1.17,1.65,.46,1.02,1.40,.085,.040),.05)   # lips
    d=smin(d,cap(ax,Y,Z,0,.90,1.625,.34,.96,1.44,.115,.05),.06);d=smax(d,-cap(ax,Y,Z,0,1.02,1.79,.48,1.00,1.46,.026,.020),.03)
    d=smax(d,-cap(x,Y,Z,0,1.24,1.80,0,1.40,1.86,.05,.045),.05)
    # hair: parted, waved back over the ears into a knot
    wv=.13*pipe(ax*1.15+Y*.92-Z*.62+.20*sin(Y*2.1+ax*1.7))+.05*pipe(ax*2.9+Y*2.2-Z*1.5)
    hd=ell(x,Y,Z,0,3.25,-.25,1.70,2.04,1.98)-wv;fr=smax(Z-1.05-.95*ss(3.35,4.35,Y),-(Y-1.35-.55*ss(-.4,.9,Z)),.3);hd=smax(hd,fr,.18);d=smin(d,hd,.07)
    d=smin(d,ell(x,Y,Z,0,2.05,-2.05,.92,.80,.72)-.08*pipe(x*1.3+Y*1.2),.2);d=smin(d,cap(ax,Y,Z,.75,.9,-1.2,1.1,-1.6,-.9,.33,.18)-.05*pipe(Y*1.6),.12)
    # neck
    d=smin(d,cap(x,y,z,0,25.2,-.45,0,29.6,-.10,1.42,1.12),.28);d=smin(d,cap(ax,y,z,.95,29.6,-.1,.30,26.6,.72,.16,.16),.22)
    # diadem with its row of windows
    a=atan2(x,Z);yy=Y-(4.02+.16*Z);r=sqrt((x/1.02)**2+(Z+.12)**2);ring=max(abs(r-1.90-.10*yy)-.10,abs(yy-.42)-.44);ring=min(ring,max(abs(r-1.96)-.13,abs(yy-.05)-.08));ring=min(ring,max(abs(r-2.01)-.13,abs(yy-.84)-.085))
    if Z>-.6:
        u=a/.118;i=floor(u+.5);f=(u-i)*.118*1.95
        if abs(i)<=12:ring=max(ring,-max(max(abs(f)-.070,abs(yy-.44)-.20),1.6-r))
    d=min(d,ring);d=min(d,max(sqrt((x/1.02)**2+(Z+.12)**2)-1.80,abs(yy-.55)-.10))
    return d
# the face is cast again much finer; the coarse head steps back behind it
@J
def fbox(x,y,z,g):return max(max(abs(x)-1.36-g,abs(y-H0-1.86)-2.12-g),HZ+.55-g-z)
@J
def headc(x,y,z):
    d=head(x,y,z);return d+.10*ss(.02,-.08,fbox(x,y,z,0.))
@J
def facef(x,y,z):return max(head(x,y,z),fbox(x,y,z,0.))
@J
def torch(x,y,z):
    # bare forearm, hand, handle, gallery
    d=smin(cap(x,y,z,-4.1,28.8,.2,-4.55,32.2,.55,1.18,.98),cap(x,y,z,-4.55,32.2,.55,-4.30,35.9,1.0,.98,.60),.5)
    d=smin(d,ell(x,y,z,-4.30,36.75,1.10,.72,.95,.62),.35)
    X,Z=x+4.25,z-1.2
    for i in range(4):
        Y=36.15+i*.42;d=smin(d,cap(X,y,Z,-.62,Y,.10,-.35,Y+.05,.72,.215,.20),.08);d=smin(d,cap(X,y,Z,-.35,Y+.05,.72,.30,Y+.02,.62,.20,.17),.07)
    d=smin(d,cap(X,y,Z,.55,36.3,.0,.42,37.75,.48,.24,.19),.10)
    r=sqrt(X*X+Z*Z);a=atan2(X,Z);prof=.40+.05*sin(y*3.)
    prof=mx(prof,.62,ss(38.0,38.5,y));prof=mx(prof,.80,ss(38.55,38.9,y));prof=mx(prof,1.55,ss(38.9,39.75,y))
    h=max(r-prof-.035*abs(sin(a*8))*ss(38.6,39.,y),max(35.0-y,y-39.78))*.8;d=min(d,h)
    d=min(d,max(r-1.92,abs(y-39.88)-.13));d=min(d,max(abs(r-1.82)-.055,abs(y-40.95)-.07));d=min(d,max(abs(r-1.82)-.04,abs(y-40.45)-.035))
    u=a/(pi/10);i=floor(u+.5);f=(u-i)*(pi/10)*1.82;d=min(d,max(max(abs(f)-.05,abs(r-1.82)-.05),abs(y-40.45)-.55))
    d=min(d,max(r-.98-.12*ss(40.6,41.1,y),abs(y-40.55)-.62));return d
@J
def flame(x,y,z):
    X,Z=x+4.25,z-1.2;v=cl((y-41.0)/4.9,0.,1.);tw=v*2.4;X-=.30*sin(v*3.3)*v;Z-=.22*sin(v*2.6+1.)*v;a=atan2(X,Z)+tw;r=sqrt(X*X+Z*Z);R=1.42*sin(pi*(v**.56))**.9*(1-.25*v)+.02
    R*=.80+.30*pipe(a*5/(2*pi))+.09*pipe(a*13/(2*pi)+v*2.);return max((r-R)*.55,max(41.0-y,y-45.9))
@nb.njit(parallel=True,fastmath=True)
def grid(k,x0,y0,z0,h,nx,ny,nz):
    o=np.empty((nx,ny,nz),np.float32)
    for i in nb.prange(nx):
        for j in range(ny):
            for l in range(nz):o[i,j,l]=F(k,x0+i*h,y0+j*h,z0+l*h)
    return o
@J
def F(k,x,y,z):
    if k==0:return bodyall(x,y,z)
    if k==1:return headc(x,y,z)
    if k==4:return facef(x,y,z)
    if k==2:return torch(x,y,z)
    return flame(x,y,z)
@nb.njit(parallel=True,fastmath=True)
def nrm(k,V,e):
    o=np.empty((len(V),3),np.float32)
    for i in nb.prange(len(V)):
        x,y,z=V[i];a=F(k,x+e,y,z)-F(k,x-e,y,z);b=F(k,x,y+e,z)-F(k,x,y-e,z);c=F(k,x,y,z+e)-F(k,x,y,z-e);l=sqrt(a*a+b*b+c*c)+1e-9;o[i,0]=a/l;o[i,1]=b/l;o[i,2]=c/l
    return o
def part(k,lo,hi,h,e,rs):
    t=time.time();lo=np.array(lo,float);n=np.ceil((np.array(hi)-lo)/h).astype(int)+1;f=grid(k,*lo,h,*n);f[0]=f[-1]=np.maximum(f[0],.01);f[:,0]=np.maximum(f[:,0],.001);f[:,-1]=np.maximum(f[:,-1],.001)
    V,T,_,_=marching_cubes(f,0.);W=V*h+lo;N=nrm(k,W,e);occ=(f<0).astype(np.float32);ao=np.ones(len(V))
    for r,w in rs:
        b=gaussian_filter(occ,r/h);q=map_coordinates(b,(V+N*(r*.5/h)).T,order=1,mode='nearest');ao*=1-w*np.clip((q-.30)/.45,-.25,1)
    fn=np.cross(W[T[:,1]]-W[T[:,0]],W[T[:,2]]-W[T[:,0]]);flip=(fn*N[T].sum(1)).sum(1)<0;T[flip]=T[flip][:,::-1];fa=np.linalg.norm(fn,axis=1);T=T[fa>1e-7]
    print(k,'verts',len(V),'tris',len(T),'%.1fs'%(time.time()-t),flush=True);return W.astype(np.float32),N,np.clip(ao,0,1).astype(np.float32),T.astype(np.int64)
if __name__=='__main__':
    q=float(sys.argv[1]) if len(sys.argv)>1 else 1.
    P=[part(0,(-7.6,-.2,-7.4),(8.6,29,8.6),.155*q,.07,((.9,.5),(.35,.45))),part(1,(-5.4,25.2,-3.6),(5.4,38.2,5.),.088*q,.03,((.5,.5),(.18,.45))),part(2,(-6.9,28.4,-1.5),(-1.7,41.6,3.9),.092*q,.02,((.5,.5),(.18,.4))),part(4,(-1.55,28.2,.6),(1.55,32.75,2.6),.042*q,.018,((.35,.45),(.10,.45))),part(3,(-6.4,40.9,-1),(-2.,46.2,3.6),.12*q,.04,((.4,.4),))]
    out=[struct.pack('<I',len(P))]
    for W,N,A,T in P:
        lo=W.min(0);s=(W.max(0)-lo).max()/65535;Q=np.round((W-lo)/s).astype(np.int32)
        # neighbours in space get neighbouring numbers
        o=np.argsort((Q[:,1]>>9)*(1<<24)+(Q[:,0]>>9)*(1<<12)+(Q[:,2]>>9));inv=np.empty(len(o),int);inv[o]=np.arange(len(o));Q=Q[o];N=N[o];A=A[o];T=inv[T];T=np.stack([np.roll(t,-k) for t,k in zip(T,T.argmin(1))]);T=T[np.lexsort((T[:,1],T[:,0]))]
        d=np.diff(Q,axis=0,prepend=0).astype(np.int16).view(np.uint16);ti=T.reshape(-1);di=np.empty_like(ti);di[0::3]=np.diff(ti[0::3],prepend=0);di[1::3]=ti[1::3]-ti[0::3];di[2::3]=ti[2::3]-ti[0::3];di=((di<<1)^(di>>63)).astype(np.uint32)
        out+=[struct.pack('<II4f',len(Q),len(ti),*lo,s)]
        for c in range(3):out+=[(d[:,c]&255).astype(np.uint8).tobytes(),(d[:,c]>>8).astype(np.uint8).tobytes()]
        n8=np.round(N*127).astype(np.int8)
        for c in range(3):out.append(n8[:,c].tobytes())
        out.append(np.round(A*255).astype(np.uint8).tobytes())
        for b in range(3):
            for c in range(3):out.append(((di[c::3]>>(8*b))&255).astype(np.uint8).tobytes())
    raw=b''.join(out);open('data/marks.bin','wb').write(gzip.compress(raw,9));print('data/marks.bin',len(gzip.compress(raw,9))/1e6,'MB raw',len(raw)/1e6)
