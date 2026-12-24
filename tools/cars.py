# New York's cars, sculpted from their side, plan and section lines at real size -> data/cars.bin
import numpy as np, sys, struct, gzip, json, time, cv2
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from scipy.interpolate import CubicSpline
from skimage.measure import marching_cubes
import os;ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';sys.path.insert(0,ROOT+'tools');from slim import reduce
def ss(a,b,x):x=np.clip((x-a)/(b-a),0,1);return x*x*(3-2*x)
def smax(a,b,k):h=np.maximum(k-np.abs(a-b),0)/k;return np.maximum(a,b)+h*h*k*.25
def smin(a,b,k):return -smax(-a,-b,k)
def line(P,w=.03):  # a line through points, corners eased over w metres
    P=np.array(sorted(P),float);t=np.linspace(P[0,0]-.3,P[-1,0]+.3,1400);v=np.interp(t,P[:,0],P[:,1]);n=w/(t[1]-t[0]);v=gaussian_filter(v,n*.5,mode='nearest') if w>0 else v;return lambda x:np.interp(x,t,v)
RES=.004;Z0,Z1,Y0,Y1=-3.4,3.4,-.2,2.9
def sil(segs,round_=.010):  # closed outline from smooth runs that meet in corners; returns its signed distance
    pts=[]
    for s in segs:
        s=np.array(s,float)
        if len(s)>2:
            t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(s,axis=0),axis=1))];s=CubicSpline(t,s)(np.linspace(0,t[-1],60))
        pts.append(s)
    p=np.concatenate(pts);W=int((Z1-Z0)/RES)+1;H=int((Y1-Y0)/RES)+1;m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[np.round(np.stack([(p[:,0]-Z0)/RES,(p[:,1]-Y0)/RES],1)*16).astype(np.int32)],1,shift=4)
    d=(distance_transform_edt(m==0)-distance_transform_edt(m==1))*RES;d=gaussian_filter(d.astype(np.float32),round_/RES);return lambda z,y:map_coordinates(d,[((np.asarray(y)-Y0)/RES).ravel(),((np.asarray(z)-Z0)/RES).ravel()],order=1,mode='nearest').reshape(np.shape(z))
def poly(px,py,V):  # signed distance to a polygon
    V=np.array(V,float);d=np.full(np.shape(px),1e9);s=np.ones(np.shape(px))
    for i in range(len(V)):
        a=V[i];b=V[i-1];e=b-a;wx,wy=px-a[0],py-a[1];t=np.clip((wx*e[0]+wy*e[1])/(e@e),0,1);d=np.minimum(d,(wx-e[0]*t)**2+(wy-e[1]*t)**2);c1=py>=a[1];c2=py<b[1];c3=e[0]*wy>e[1]*wx;s=np.where((c1&c2&c3)|(~c1&~c2&~c3),-s,s)
    return s*np.sqrt(d)
C={}
C['sedan']=dict(cls=0,L=4.88,W=1.84,H=1.445,r=.338,ra=.375,zf=1.485,zr=-1.34,
 body=[[(2.33,.195),(2.435,.235),(2.462,.36),(2.455,.52),(2.43,.635),(2.385,.715)],[(2.385,.715),(2.24,.785),(1.90,.868),(1.50,.938),(1.10,.990),(.88,1.0)],[(.88,1.0),(.5,.985),(-.5,1.00),(-1.3,1.03),(-1.74,1.075)],[(-1.74,1.075),(-2.05,1.082),(-2.25,1.078),(-2.375,1.088)],[(-2.375,1.088),(-2.385,1.03),(-2.40,.86),(-2.425,.735)],[(-2.425,.735),(-2.452,.70),(-2.455,.55),(-2.42,.38),(-2.30,.29)],[(-2.30,.29),(-1.9,.215),(0,.175),(1.9,.175),(2.33,.195)]],
 green=[[(1.30,.90),(1.145,.985)],[(1.145,.985),(.95,1.095),(.62,1.262),(.30,1.388)],[(.30,1.388),(.10,1.427),(-.28,1.446),(-.68,1.436),(-1.02,1.392)],[(-1.02,1.392),(-1.20,1.335),(-1.50,1.215),(-1.86,1.075)],[(-1.86,1.075),(-2.0,.90)],[(-2.0,.90),(1.30,.90)]],
 sec=[(.15,.76),(.23,.868),(.33,.893),(.47,.897),(.62,.910),(.795,.920),(.88,.902),(.98,.862),(1.10,.80)],plan=[(-2.46,.88),(-2.2,.945),(-1.8,.978),(-1.34,1.),(-.8,.992),(0,.990),(.9,.990),(1.45,1.),(1.85,.975),(2.2,.935),(2.46,.86)],
 gsec=[(.90,.872),(.99,.842),(1.10,.795),(1.25,.722),(1.38,.640),(1.45,.57)],gplan=[(-1.9,.90),(-1.1,.985),(-.3,1.),(.5,.985),(1.15,.95)],crease=(.795,.030,.016),bow=(.05,.21,.50,.42),rbow=(.03,.15,.52,.40),wbow=.105,bbow=.09,dome=(.60,.40,.012),
 front=[[(0,.215),(.58,.215),(.655,.255),(.50,.475),(.44,.50),(0,.505)],[(0,.592),(.46,.600),(.485,.625),(.44,.650),(0,.655)],[(.735,.235),(.835,.262),(.850,.43),(.80,.455),(.765,.36)]],fdep=[.055,.028,.035],
 lamp=[(.475,.632),(.50,.668),(.80,.722),(1.02,.770),(1.235,.822),(1.215,.752),(1.05,.672),(.83,.628)],tail=[(.42,.905),(.42,.985),(.70,1.02),(1.02,1.035),(1.30,1.005),(1.22,.905),(.98,.845),(.72,.875)],
 plate=(.44,.745),K2=[1.02,-.03,-1.02,-1.36],K3=[1.145,.33,-1.03,-1.80],K5=[-.24,-1.04,2.33],sill=.30,belt=.985)
C['suv']=dict(cls=1,L=4.60,W=1.86,H=1.70,r=.360,ra=.405,zf=1.375,zr=-1.315,
 body=[[(2.14,.27),(2.255,.31),(2.305,.44),(2.31,.62),(2.295,.80),(2.265,.905)],[(2.265,.905),(2.16,.985),(1.90,1.045),(1.45,1.098),(1.05,1.135),(.85,1.14)],[(.85,1.14),(0,1.095),(-1.2,1.125),(-1.95,1.165)],[(-1.95,1.165),(-2.10,1.165),(-2.205,1.135)],[(-2.205,1.135),(-2.235,1.05),(-2.255,.90),(-2.28,.80)],[(-2.28,.80),(-2.31,.76),(-2.31,.60),(-2.26,.45),(-2.12,.37)],[(-2.12,.37),(-1.7,.27),(0,.235),(1.7,.235),(2.14,.27)]],
 green=[[(1.25,1.03),(1.09,1.125)],[(1.09,1.125),(.92,1.245),(.64,1.435),(.40,1.578)],[(.40,1.578),(.20,1.635),(-.20,1.68),(-.70,1.692),(-1.30,1.672),(-1.80,1.63),(-2.03,1.60)],[(-2.03,1.60),(-2.05,1.575)],[(-2.05,1.575),(-1.985,1.545),(-2.08,1.35),(-2.19,1.13)],[(-2.19,1.13),(-2.1,1.0)],[(-2.1,1.0),(1.25,1.03)]],
 sec=[(.20,.78),(.29,.878),(.42,.902),(.58,.905),(.74,.915),(.945,.930),(1.04,.908),(1.12,.872),(1.25,.80)],plan=[(-2.31,.90),(-2.05,.955),(-1.7,.985),(-1.31,1.),(-.7,.988),(0,.986),(.8,.988),(1.37,1.),(1.75,.982),(2.05,.945),(2.31,.87)],
 gsec=[(1.0,.892),(1.11,.862),(1.25,.822),(1.42,.758),(1.56,.695),(1.66,.625),(1.72,.55)],gplan=[(-2.2,.92),(-1.6,.985),(-.3,1.),(.5,.985),(1.1,.95)],crease=(.945,.022,.014),bow=(.045,.18,.52,.40),rbow=(.03,.10,.60,.32),wbow=.10,bbow=.07,dome=(.62,.46,.016),
 front=[[(0,.60),(.36,.60),(.47,.66),(.51,.80),(.46,.872),(0,.880)],[(0,.345),(.52,.345),(.60,.40),(.54,.50),(0,.505)],[(.70,.40),(.83,.43),(.845,.60),(.78,.62),(.72,.54)]],fdep=[.045,.05,.03],
 lamp=[(.53,.800),(.52,.880),(.75,.925),(1.00,.958),(1.21,.985),(1.19,.90),(1.02,.832),(.80,.800)],tail=[(.60,.955),(.60,1.045),(.80,1.075),(.90,1.13),(1.20,1.13),(1.32,1.06),(1.20,.955),(.92,.935)],
 plate=(.44,.88),K2=[.98,-.04,-1.02,-1.90],K3=[1.09,.42,-1.985,-2.19],K5=[-.26,-1.06,2.22],sill=.36,belt=1.11)
C['limo']=dict(cls=2,L=5.72,W=2.06,H=1.925,r=.408,ra=.455,zf=1.80,zr=-1.60,
 body=[[(2.66,.32),(2.80,.37),(2.855,.52),(2.865,.76),(2.855,.98),(2.825,1.095)],[(2.825,1.095),(2.72,1.165),(2.40,1.205),(1.90,1.248),(1.40,1.285),(1.15,1.29)],[(1.15,1.29),(0,1.215),(-1.5,1.225),(-2.55,1.24)],[(-2.55,1.24),(-2.70,1.24),(-2.785,1.215)],[(-2.785,1.215),(-2.805,1.1),(-2.815,.98),(-2.825,.86)],[(-2.825,.86),(-2.862,.83),(-2.865,.64),(-2.82,.50),(-2.68,.43)],[(-2.68,.43),(-2.2,.33),(0,.29),(2.2,.28),(2.66,.32)]],
 green=[[(1.55,1.16),(1.37,1.275)],[(1.37,1.275),(1.20,1.405),(.96,1.610),(.755,1.780)],[(.755,1.780),(.56,1.845),(.10,1.90),(-.8,1.922),(-1.8,1.91),(-2.45,1.875),(-2.66,1.85)],[(-2.66,1.85),(-2.675,1.82)],[(-2.675,1.82),(-2.635,1.79),(-2.70,1.5),(-2.775,1.21)],[(-2.775,1.21),(-2.65,1.08)],[(-2.65,1.08),(1.55,1.16)]],
 sec=[(.24,.88),(.34,.985),(.48,1.008),(.66,1.012),(.84,1.020),(1.055,1.030),(1.15,1.012),(1.23,.982),(1.34,.92)],plan=[(-2.87,.935),(-2.6,.972),(-2.1,.990),(-1.6,1.),(-.8,.992),(0,.990),(1.0,.992),(1.8,1.),(2.3,.988),(2.6,.962),(2.87,.90)],
 gsec=[(1.08,1.002),(1.215,.975),(1.40,.925),(1.60,.862),(1.76,.798),(1.87,.725),(1.94,.64)],gplan=[(-2.75,.955),(-2.0,.99),(-.3,1.),(.7,.99),(1.4,.965)],crease=(1.055,.016,.012),bow=(.03,.13,.64,.38),rbow=(.018,.07,.72,.30),wbow=.09,bbow=.04,dome=(.70,.62,.020),
 front=[[(0,.70),(.52,.70),(.585,.75),(.60,.98),(.565,1.075),(0,1.085)],[(0,.40),(.60,.40),(.70,.44),(.64,.57),(0,.575)],[(.78,.45),(.94,.47),(.95,.62),(.88,.645),(.80,.60)]],fdep=[.06,.05,.035],
 lamp=[(.635,.935),(.64,1.07),(.85,1.09),(1.06,1.105),(1.26,1.118),(1.24,1.03),(1.09,.955),(.88,.932)],tail=[(.915,.92),(.905,1.10),(.915,1.34),(.94,1.42),(1.10,1.42),(1.15,1.25),(1.13,1.0),(1.05,.92)],
 plate=(.50,.99),K2=[1.24,.12,-1.00,-2.56],K3=[1.37,.78,-2.64,-2.77],K5=[-.22,-1.10,2.78],sill=.43,belt=1.225)
C['van']=dict(cls=3,L=5.96,W=2.06,H=2.53,r=.352,ra=.400,zf=1.985,zr=-1.765,
 body=[[(2.76,.27),(2.905,.33),(2.965,.48),(2.975,.70),(2.955,.90),(2.905,1.03)],[(2.905,1.03),(2.78,1.115),(2.58,1.215),(2.38,1.305),(2.22,1.36)],[(2.22,1.36),(1.6,1.32),(-1,1.32),(-2.9,1.32)],[(-2.9,1.32),(-2.955,1.32)],[(-2.955,1.32),(-2.965,.6)],[(-2.965,.6),(-2.975,.55),(-2.96,.42),(-2.85,.38)],[(-2.85,.38),(-2.2,.33),(0,.29),(2.2,.27),(2.76,.27)]],
 green=[[(2.45,1.2),(2.285,1.335)],[(2.285,1.335),(2.08,1.545),(1.72,1.925),(1.42,2.225),(1.30,2.32)],[(1.30,2.32),(1.08,2.42),(.60,2.505),(-.5,2.53),(-2.0,2.525),(-2.80,2.50)],[(-2.80,2.50),(-2.915,2.47),(-2.95,2.40)],[(-2.95,2.40),(-2.960,1.8),(-2.965,1.15)],[(-2.965,1.15),(2.45,1.2)]],
 sec=[(.22,.90),(.31,.985),(.45,1.005),(.62,1.012),(.80,1.020),(1.02,1.028),(1.25,1.026),(1.36,1.018)],plan=[(-2.97,.975),(-2.7,.990),(-1.8,1.),(0,1.),(1.5,1.),(1.98,.995),(2.3,.972),(2.6,.935),(2.97,.86)],
 gsec=[(1.15,1.028),(1.40,1.020),(1.75,.985),(2.10,.945),(2.35,.905),(2.50,.86),(2.56,.80)],gplan=[(-2.96,.975),(-2.6,.992),(0,1.),(1.2,.99),(1.8,.955),(2.3,.92)],crease=(1.02,.0,.006),bow=(.05,.22,.55,.45),rbow=(.008,.03,.80,.20),wbow=.13,bbow=.012,dome=(.62,.50,.018),
 front=[[(0,.74),(.42,.74),(.50,.80),(.47,.905),(0,.915)],[(0,.36),(.60,.36),(.68,.42),(.60,.60),(0,.605)],[(.76,.40),(.90,.44),(.90,.56),(.82,.60),(.77,.55)]],fdep=[.04,.05,.03],
 lamp=[(.60,.80),(.585,.93),(.78,1.02),(1.00,1.09),(1.21,1.16),(1.235,1.05),(1.10,.90),(.86,.80)],tail=[(.93,.98),(.925,1.25),(.93,1.52),(.95,1.58),(1.10,1.58),(1.13,1.40),(1.13,1.12),(1.10,.98)],
 plate=(.68,.78),K2=[1.78,.62,-.60,.62],K3=[2.285,1.34,-3.2,-3.3],K5=[.50,-4,2.86],sill=.40,belt=1.33)
C['cab']=dict(cls=4,L=1.86,W=2.02,H=2.285,r=.400,ra=.475,zf=-.155,zr=-9.,z0=2.67,
 body=[[(.78,.40),(.875,.425),(.920,.53),(.928,.70)],[(.928,.70),(.915,.80),(.895,1.08),(.862,1.36)],[(.862,1.36),(-.925,1.36)],[(-.925,1.36),(-.925,.62)],[(-.925,.62),(.10,.60)],[(.10,.60),(.78,.40)]],
 green=[[(.86,1.24),(.818,1.385)],[(.818,1.385),(.722,1.70),(.605,2.04)],[(.605,2.04),(.51,2.16),(.28,2.245),(-.35,2.28),(-.78,2.255)],[(-.78,2.255),(-.90,2.20),(-.925,2.10)],[(-.925,2.10),(-.925,1.20)],[(-.925,1.20),(.86,1.24)]],
 sec=[(.38,.955),(.55,.990),(.80,1.0),(1.1,1.004),(1.30,1.002),(1.40,.99)],plan=[(-.93,1.),(.2,1.),(.6,.99),(.93,.955)],
 gsec=[(1.2,1.002),(1.45,.992),(1.75,.962),(2.0,.925),(2.18,.875),(2.30,.80)],gplan=[(-.93,1.),(.2,1.),(.6,.985),(.9,.97)],crease=(1.02,.0,.004),bow=(.03,.13,.68,.34),rbow=(0.,0.,.9,.2),wbow=.085,bbow=.0,dome=(9.,9.,.0),
 front=[[(0,1.10),(.60,1.10),(.63,1.13),(.60,1.20),(0,1.205)],[(0,.50),(.50,.50),(.54,.53),(.50,.655),(0,.66)],[(.66,.52),(.80,.52),(.82,.60),(.80,.64),(.68,.64)]],fdep=[.03,.04,.03],
 lamp=[(.60,.80),(.585,.90),(.62,.985),(.80,1.0),(1.02,1.0),(1.09,.92),(1.06,.82),(.84,.795)],tail=[(9.,9.),(9.1,9.),(9.1,9.1),(9.,9.1),(9.,9.05)],
 plate=(.58,.6),K2=[3.02,1.98,1.8,2.05],K3=[3.535,3.29,-9,-9.5],K5=[2.42,-9,9.],sill=.60,belt=1.365)
class Car:
    def __init__(s,k):
        c=s.c=C[k];s.k=k;s.B=sil(c['body'],.009);s.G=sil(c['green'],.007);s.sec=line(c['sec'],.022);s.plan=line(c['plan'],.25);s.gsec=line(c['gsec'],.05);s.gplan=line(c['gplan'],.4);s.zN=c['L']/2
    def parts(s,x,y,z):
        c=s.c;x=np.abs(x);W=c['W']/2;b=c['bow'];q=c['rbow'];n=x/W
        zb=z+ss(s.zN-1.15,s.zN-.12,z)*(b[0]*n**2+b[1]*np.clip((x-b[2])/b[3],0,1.4)**2.5)-ss(-(s.zN-1.0),-(s.zN-.12),z)*(q[0]*n**2+q[1]*np.clip((x-q[2])/q[3],0,1.4)**2.5)
        dm=c['dome'];bz=c['belt'];hood=ss(c['K3'][0]-.05,c['K3'][0]+.12,z)*ss(bz-.42,bz-.22,y);xc=dm[0]+(dm[1]-dm[0])*ss(c['K3'][0],s.zN,z);yb=y+.034*n**2*ss(bz-.4,bz-.1,y)+hood*dm[2]*ss(-.022,.022,x-xc)
        ds=s.B(zb,yb);cy,cs,ca=c['crease'];yc=cy+cs*(-z/s.zN);w=s.sec(y-(yc-cy))*s.plan(z)
        for zw in(c['zf'],c['zr']):r=np.hypot(z-zw,y-c['r']);w=w+.013*np.exp(-((r-c['ra']-.022)/.034)**2)*ss(c['ra']*2.4,c['ra']*1.9,y)
        w=w-(.012 if c['cls']<3 else .008)*np.exp(-((y-c['sill']-.16)/.075)**2)*ss(c['zr']+c['ra']+.10,c['zr']+c['ra']+.32,z)*ss(c['zf']-c['ra']-.06,c['zf']-c['ra']-.30,z)
        dw=x-w;zg=z+ss(-.4,.5,z)*c['wbow']*(x/.75)**2-ss(-.6,-1.4,z)*c['bbow']*(x/.75)**2;gs=s.G(zg,y+.028*(x/.62)**2);gw=x-s.gsec(y)*s.gplan(z)
        return ds,dw,gs,gw
    def whole(s,x,y,z):
        ds,dw,gs,gw=s.parts(x,y,z);kb=.030+.035*ss(s.c['belt']-.35,s.c['belt']-.05,y)*ss(.9,1.6,np.abs(z));return smax(ds,dw,kb),smax(gs,gw,.045 if s.c['cls']<3 else .09)
    def field(s,x,y,z):
        c=s.c;b,g=s.whole(x,y,z);d=smin(b,g,.016);ax=np.abs(x);u=d
        f=s.zN-z;near=f<.6
        if near.any():
            for V,dep in zip(c['front'],c['fdep']):
                V=[(a if a else -.05,h) for a,h in V];p=np.full(np.shape(x),1e3);p[near]=poly(ax[near],y[near],V)-.006;d=smax(d,smin(-p,b+dep,.010),.014)
        # lamps stand a little proud with a gap round them
        for V,q in((c['lamp'],f),(c['tail'],s.zN+z)):
            m=(q<.75)&(np.abs(d)<.05)
            if m.any():p=poly(ax[m]+1.2*q[m],y[m],V);d[m]=d[m]-.007*ss(.004,-.030,p)
        for zw in(c['zf'],c['zr']):r=np.hypot(z-zw,y-c['r']);d=smax(d,-np.maximum(r-c['ra'],c['W']/2-.36-ax),.010)
        return d,u
def build(k,prev=False):
    t0=time.time();K=Car(k);c=K.c;h=.0105;xs=np.arange(h/2,c['W']/2+.07,h);ys=np.arange(.05,c['H']+.08,h);zs=np.arange(-K.zN-.08,K.zN+.08,h);F=np.empty((len(xs),len(ys),len(zs)),np.float32)
    for i in range(0,len(zs),40):X,Y,Z=np.meshgrid(xs,ys,zs[i:i+40],indexing='ij');F[:,:,i:i+40]=K.field(X,Y,Z)[0]
    F=np.concatenate([F[::-1],F],0)
    P,T,_,_=marching_cubes(F,0,spacing=(h,)*3);P=P+[-xs[-1],ys[0],zs[0]];T=T.astype(np.int64)
    if np.einsum('ij,ij->i',np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),P[T].mean(1)-[0,.7,0]).sum()<0:T=T[:,::-1]
    ev=lambda p:K.field(p[:,0].copy(),p[:,1].copy(),p[:,2].copy())[0]
    def grad(p,e=.004):g=np.stack([ev(p+np.eye(3)[i]*e)-ev(p-np.eye(3)[i]*e) for i in range(3)],1)/(2*e);return g/np.maximum(1e-6,np.linalg.norm(g,axis=1))[:,None]
    P=P-grad(P)*np.clip(ev(P),-.01,.01)[:,None];out=[]
    # carry more triangles where the eye looks: lamps, grille, arches
    for tg in(24000,5600,700):
        p,t=reduce(P,T,tg)
        for _ in range(4):
            if len(t)>tg*1.12:p,t=reduce(p*1.,t,tg)
        n=grad(p,.004 if tg>9000 else .006 if tg>2000 else .012);p=p-n*np.clip(ev(p),-.006,.006)[:,None]
        ds,dw,gs,gw=K.parts(*p.T);b,g=K.whole(*p.T);s=b-g  # >0 on the cabin, <0 on the body
        # cut every triangle that crosses the waistline, so glass meets paint in one clean line
        Pn=[p];Nn=[n];V=len(p);Tn=[];cut={}
        def mid(a,b_):
            nonlocal V
            q=(min(a,b_),max(a,b_))
            if q not in cut:
                u=s[q[0]]/(s[q[0]]-s[q[1]]);m=p[q[0]]*(1-u)+p[q[1]]*u;nn=n[q[0]]*(1-u)+n[q[1]]*u;Pn.append(m[None]);Nn.append((nn/np.linalg.norm(nn))[None]);cut[q]=V;V+=1
            return cut[q]
        sg=s>0;up=[];
        for tri in t:
            q=sg[tri];m=q.sum()
            if m in(0,3) or not(p[tri,1].min()>c['belt']-.25):Tn.append(tri);up.append(m>=2);continue
            i=int(np.argmax(q)) if m==1 else int(np.argmin(q));a,b_,c_=tri[i],tri[(i+1)%3],tri[(i+2)%3];x1,x2=mid(a,b_),mid(a,c_);Tn+=[[a,x1,x2],[x1,b_,c_],[x1,c_,x2]];up+=[m==1,m!=1,m!=1]
        p=np.concatenate(Pn);n=np.concatenate(Nn);t=np.array(Tn);up=np.array(up)
        # what each patch is: 0 body 1 cabin 3 underside 4 wheel house 12 grille and air intakes
        ce=p[t].mean(1);nn=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]);nn/=np.maximum(1e-12,np.linalg.norm(nn,axis=1))[:,None];b,g=K.whole(*ce.T);rg=np.where(up,1,0);wh=np.zeros(len(t),bool)
        for zw in(c['zf'],c['zr']):r=np.hypot(ce[:,2]-zw,ce[:,1]-c['r']);wh|=(r<c['ra']+.012)&(np.abs(ce[:,0])<c['W']/2-.012)&(np.minimum(b,g)<-.012)
        cav=(b<-.011)&(ce[:,2]>K.zN-.62)&~wh;rg=np.where(cav,12,rg);rg=np.where((nn[:,1]<-.62)&(ce[:,1]<c['sill']+.10)&~wh,3,rg);rg=np.where(wh,4,rg)
        # own corners for each patch, with its own measure: height over the waist and distance to the roof rail
        V_=[];T_=[];o=0
        for r in np.unique(rg):
            u,inv=np.unique(t[rg==r],return_inverse=True);q=p[u];ds,dw,gs,gw=K.parts(*q.T);b,g=K.whole(*q.T);a=np.where(r==1,b,-g) if False else (b if r==1 else -np.minimum(g,.5));e=(gs-gw) if r==1 else (ds-dw)
            V_.append((q,n[u],np.full(len(u),r),a,e));T_.append(inv.reshape(-1,3)+o);o+=len(u)
        out.append([np.concatenate([v[i] for v in V_]) for i in range(5)]+[np.concatenate(T_)])
    # where the door handles sit, and how wide the body is at the mirrors
    def wide(y,z):
        x=np.linspace(.4,1.2,1601);b,_=K.whole(x,np.full_like(x,y),np.full_like(x,z));return float(x[np.argmin(np.abs(b))])
    zs_=[c['K2'][1]+.20,c['K2'][2]+.19] if c['cls']<3 else [c['K2'][1]+.22,-.40];hy=c['belt']-.125 if c['cls']<3 else 1.17;ex=[[wide(hy,z),hy,z] for z in zs_]
    def zat(y,x=0.,e=1):z=np.linspace(0,K.zN+.05,1601)*e;b,_=K.whole(np.full_like(z,x),np.full_like(z,y),z);return float(z[np.where(b<0)[0].max()])
    def yat(x,z):y=np.linspace(.6,c['H']+.1,1601);b,g=K.whole(np.full_like(y,x),y,np.full_like(y,z));return float(y[np.where(np.minimum(b,g)<0)[0].max()])
    ex=dict(handles=ex,pf=[c['plate'][0],zat(c['plate'][0])],pr=[c['plate'][1],zat(c['plate'][1],0.,-1)],roof=yat(0.,-.05),fin=yat(0.,c['K3'][2]+.16) if c['cls']<3 else 0,rails=[[x,yat(x,z),z] for x,z in ((.60 if c['cls']==1 else .70 if c['cls']==2 else .5,z) for z in np.linspace(c['K3'][2]+.10,c['K3'][1]-.10,9))] if c['cls'] in(1,2) else [],badge=[(c['front'][0 if c['cls'] else 1][0][1]+c['front'][0 if c['cls'] else 1][-1][1])/2])
    ex['badge'].append(zat(ex['badge'][0]))
    print(k,[len(o[5]) for o in out],[len(o[0]) for o in out],round(time.time()-t0,1),'s',flush=True);return k,out,ex
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    ks=sys.argv[1].split(',') if len(sys.argv)>1 and sys.argv[1]!='all' else list(C)
    with ProcessPoolExecutor(3) as x:R=list(x.map(build,ks))
    J=[];b=bytearray()
    for k,out,ex in R:
        c=C[k];j=dict(name=k,cls=c['cls'],L=c['L'],W=c['W'],H=c['H'],r=c['r'],ra=c['ra'],zf=c['zf'],zr=c['zr'],sill=c['sill'],belt=c['belt'],K2=c['K2'],K3=c['K3'],K5=c['K5'],bow=c['wbow'],lamp=c['lamp'],tail=c['tail'],front=c['front'],tail_=0,z0=c.get('z0',0),lods=[],**ex)
        for p,n,rg,a,e,t in out:
            N=len(p);q=np.zeros((N,20),np.uint8);q[:,0:6]=np.round(p/3.2*32767).astype('<i2').view(np.uint8).reshape(N,6);q[:,6]=rg;q[:,8:14]=np.round(n*32767).astype('<i2').view(np.uint8).reshape(N,6);q[:,14:16]=np.round(np.clip(a,-1,1)*32767).astype('<i2').view(np.uint8).reshape(N,2);q[:,16:18]=np.round(np.clip(e,-1,1)*32767).astype('<i2').view(np.uint8).reshape(N,2);j['lods'].append([len(b),N,len(t)]);b+=q.tobytes()+t.astype('<u2').tobytes()
            while len(b)%4:b+=b'\0'
        J.append(j)
    h=json.dumps(J).encode();h+=b' '*(-len(h)%4);z=gzip.compress(struct.pack('<4sI',b'CARS',len(h))+h+bytes(b),9);open(ROOT+'data/cars.bin','wb').write(z);print('data/cars.bin',round(len(z)/1e6,2),'MB')
    if '--view' in sys.argv:
        from numba import njit
        @njit(cache=True)
        def ras(P,T,A,W,H):
            Zb=np.full((H,W),1e9);I=np.full((H,W),-1,np.int64);BC=np.zeros((H,W,3))
            for i in range(len(T)):
                a,b,c=P[T[i,0]],P[T[i,1]],P[T[i,2]];x0=max(0,int(min(a[0],b[0],c[0])));x1=min(W-1,int(max(a[0],b[0],c[0]))+1);y0=max(0,int(min(a[1],b[1],c[1])));y1=min(H-1,int(max(a[1],b[1],c[1]))+1);D=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
                if abs(D)<1e-9:continue
                for y in range(y0,y1+1):
                    for x in range(x0,x1+1):
                        u=((b[0]-x)*(c[1]-y)-(c[0]-x)*(b[1]-y))/D;v=((c[0]-x)*(a[1]-y)-(a[0]-x)*(c[1]-y))/D;w=1-u-v
                        if u<-1e-4 or v<-1e-4 or w<-1e-4:continue
                        z=u*a[2]+v*b[2]+w*c[2]
                        if z<Zb[y,x]:Zb[y,x]=z;I[y,x]=i;BC[y,x,0]=u;BC[y,x,1]=v;BC[y,x,2]=w
            return I,BC
        rows=[]
        for k,out,ex in R:
            p,n,rg,a,e,t=out[0];row=[]
            for yaw,pit,sc in((90,4,1),(35,12,1),(0,4,1.15),(200,14,1)):
                y,q=np.radians(yaw),np.radians(pit);R1=np.array([[np.cos(y),0,-np.sin(y)],[0,1,0],[np.sin(y),0,np.cos(y)]]);R2=np.array([[1,0,0],[0,np.cos(q),-np.sin(q)],[0,np.sin(q),np.cos(q)]]);M=R2@R1;v=(p-[0,.75,0])@M.T;W,H=720,360;f=1500*sc;zc=11-v[:,2];S=np.stack([W/2+v[:,0]*f/zc,H/2-v[:,1]*f/zc,zc],1);I,BC=ras(S,t,rg,W,H);im=np.full((H,W,3),205.);m=I>=0;tt=t[I[m]];w=BC[m];N=np.einsum('ij,ijk->ik',w,n[tt]);N/=np.linalg.norm(N,axis=1)[:,None];vp=np.einsum('ij,ijk->ik',w,v[tt]);D=vp-[0,0,11];D/=np.linalg.norm(D,axis=1)[:,None];Nv=N@M.T;Rf=D-2*(D*Nv).sum(1)[:,None]*Nv;up=(Rf@M)[:,1];st=.5+.5*np.sign(np.sin(up*14+.3));L=.16+.62*ss(-.05,.12,up)*(.55+.45*st)+.12*np.maximum(0,(N*[.4,.8,.45]).sum(1));r=rg[tt[:,0]];col=np.array([[.55,.62,.72]])*L[:,None]*1.25;aa=(w*a[tt]).sum(1);ee=(w*e[tt]).sum(1)
                gl_=(r==1);col[gl_]=np.where((np.abs(ee[gl_])>.045)[:,None],[.10,.12,.15],[.35,.35,.35])*(.6+.9*L[gl_])[:,None];col[r==12]=[.05,.05,.05];col[r==4]=[.03,.03,.03];col[r==3]=[.10,.09,.08];po=(w[...,None]*p[tt]).sum(1);c=C[k];zN=c['L']/2;fr=zN-po[:,2];rr=zN+po[:,2]
                q1=poly(np.abs(po[:,0])+1.2*fr,po[:,1],c['lamp']);q2=poly(np.abs(po[:,0])+1.2*rr,po[:,1],c['tail']);col[(q1<0)&(fr<.75)&(r==0)]=[.75,.8,.85];col[(q2<0)&(rr<.75)&(r<2)]=[.6,.05,.05];im[m]=np.clip(col,0,1)*255;row.append(im)
            rows.append(np.hstack(row))
        cv2.imwrite(ROOT+'shots/carview.jpg',np.vstack(rows)[:,:,::-1].astype(np.uint8))
