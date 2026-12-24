# New Yorkers: ten bodies, dressed by draping cloth as distance fields, then slimmed to three levels of detail -> data/folk.bin
import numpy as np, json, struct, gzip, sys, time
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, map_coordinates
from skimage.measure import marching_cubes
import os;ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';D=ROOT+'data/mh/makehuman/data/'
V=[];F=[];FG=[];g=''
for l in open(D+'3dobjs/base.obj'):
    s=l.split()
    if not s: continue
    if s[0]=='v': V.append([float(x) for x in s[1:4]])
    elif s[0]=='g': g=s[1]
    elif s[0]=='f': F.append([int(x.split('/')[0])-1 for x in s[1:5]]);FG.append(g)
V=np.array(V)/10.;FG=np.array(FG);NV=len(V);Fa=np.array(F);body=np.array([x=='body' for x in FG])
rig=json.load(open(D+'rigs/default.mhskel'));W=json.load(open(D+'rigs/default_weights.mhw'))['weights'];names=list(rig['bones'])
def tgt(n):
    o=np.zeros((NV,3))
    for l in open(D+'targets/'+n+'.target'):
        if l[0]=='#': continue
        s=l.split()
        if len(s)==4:o[int(s[0])]=[float(x) for x in s[1:]]
    return o/10.
WT=np.zeros((NV,len(names)))
for b,l in W.items():
    bi=names.index(b)
    for i,w in l:WT[i,bi]=w
WT/=np.maximum(1e-9,WT.sum(1))[:,None]
RB=['root','spine','chest','neck','head','uarmL','farmL','handL','uarmR','farmR','handR','thighL','shinL','footL','thighR','shinR','footR']
def rb(b):
    L=b.endswith('.L')
    if b in('spine05','spine04','spine03'):return 1
    if b in('spine02','spine01') or b.startswith(('breast','clavicle','shoulder')):return 2
    if b.startswith('neck'):return 3
    if b.startswith('upperarm'):return 5 if L else 8
    if b.startswith('lowerarm'):return 6 if L else 9
    if b.startswith(('wrist','finger','metacarpal')):return 7 if L else 10
    if b.startswith('upperleg'):return 11 if L else 14
    if b.startswith('lowerleg'):return 12 if L else 15
    if b.startswith(('foot','toe')):return 13 if L else 16
    if b.startswith(('root','pelvis')):return 0
    return 4
RW=np.zeros((NV,17))
for bi,b in enumerate(names):RW[:,rb(b)]+=WT[:,bi]
def rotax(a,t):
    a=np.array(a,float);a/=np.linalg.norm(a);K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]);return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def normals(v,f):
    n=np.zeros_like(v);c=np.cross(v[f[:,2]]-v[f[:,0]],v[f[:,3]]-v[f[:,1]]) if f.shape[1]==4 else np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    for k in range(f.shape[1]):np.add.at(n,f[:,k],c)
    return n/np.maximum(1e-12,np.linalg.norm(n,axis=1))[:,None]
sys.path.insert(0,ROOT+'tools');from slim import reduce
# ---- smooth distance to a body part
class Part:
    def __init__(s,v,f,n,sel):
        q=f[sel];u=np.unique(q);c=v[q].mean(1);cn=n[q].sum(1);cn/=np.maximum(1e-9,np.linalg.norm(cn,axis=1))[:,None];e=(v[q]+v[np.roll(q,1,1)]).reshape(-1,3)/2;en=(n[q]+n[np.roll(q,1,1)]).reshape(-1,3);en/=np.maximum(1e-9,np.linalg.norm(en,axis=1))[:,None]
        s.p=np.concatenate([v[u],c,e]);s.n=np.concatenate([n[u],cn,en]);s.t=cKDTree(s.p)
    def d(s,q,h=.018,k=12):
        sh=q.shape[:-1];q=q.reshape(-1,3);d,i=s.t.query(q,k=k,workers=6);w=np.exp(-(d**2-d[:,:1]**2)/(h*h));return ((np.einsum('ijk,ijk->ij',q[:,None]-s.p[i],s.n[i])*w).sum(1)/w.sum(1)).reshape(sh)
def smin(a,b,k):h=np.maximum(k-np.abs(a-b),0)/k;return np.minimum(a,b)-h*h*k*.25
def smax(a,b,k):return -smin(-a,-b,k)
def ss(a,b,x):x=np.clip((x-a)/(b-a),0,1);return x*x*(3-2*x)
def rbox(p,c,s,r):q=np.abs(p-np.array(c))-(np.array(s)-r);return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def capsule(p,a,b,ra,rb_):
    a=np.array(a,float);b=np.array(b,float);ab=b-a;t=np.clip(((p-a)@ab)/(ab@ab),0,1);return np.linalg.norm(p-a-t[...,None]*ab,axis=-1)-(ra+(rb_-ra)*t)
RNG=np.random.default_rng(7);NOI=gaussian_filter(RNG.standard_normal((64,64,64)),1.1,mode='wrap');NOI/=NOI.std()
def noise(p,s):return map_coordinates(NOI,(p.reshape(-1,3)/s%64).T,order=1,mode='grid-wrap').reshape(p.shape[:-1])
PART=dict(skin=0,hair=1,top=2,bottom=3,shoes=4,bag=5,hat=6,skirt=7,sole=8)
def person(cfg):
    t0=time.time();g_,age=cfg['g'],cfg.get('age','young');mu,we=cfg.get('mu','averagemuscle'),cfg.get('we','averageweight');v=V.copy()
    eth=cfg['eth'];ne=len(eth)
    for e in eth:v=v+tgt(f'macrodetails/{e}-{g_}-{age}')/ne
    v=v+tgt(f'macrodetails/universal-{g_}-{age}-{mu}-{we}')
    # curl the fingers a little and relax the thumbs
    J={k:v[np.array(i)].mean(0) for k,i in rig['joints'].items()};hd=lambda b:J[rig['bones'][b]['head']]
    par={b:rig['bones'][b]['parent'] for b in names};G={};O={}
    def fk(b):
        if b in G:return
        p=par[b];L=np.eye(3)
        if b.startswith('finger') and not b.startswith('finger1'):
            S=b[-2:];k3=hd('finger3-1'+S);fd=k3-hd('wrist'+S);sd=hd('finger2-1'+S)-hd('finger5-1'+S);ax=sd/np.linalg.norm(sd)*(1 if S=='.L' else 1);pn=np.cross(fd,sd)*(1 if S=='.L' else -1);j=int(b[8]);cu=np.radians([16,26,20][j-1]);L=rotax(ax,cu if (rotax(ax,.3)@fd)@pn>0 else -cu)
            if j==1 and b[6]!='3':fi=int(b[6]);q=hd(f'finger{fi}-2{S}')-hd(b);t0=hd('finger3-2'+S)-hd('finger3-1'+S);am=np.radians({2:7,4:5,5:12}[fi]);un=pn/np.linalg.norm(pn);f=lambda a:np.dot(rotax(un,a)@q/np.linalg.norm(q),t0/np.linalg.norm(t0));L=rotax(un,am if f(am)>f(-am) else -am)@L
        if p is None:G[b]=L;O[b]=hd(b)
        else:fk(p);G[b]=G[p]@L;O[b]=O[p]+G[p]@(hd(b)-hd(p))
    for b in names:fk(b)
    o=np.zeros_like(v)
    for bi,b in enumerate(names):
        w=WT[:,bi];i=w>0
        if i.any():o[i]+=w[i,None]*((v[i]-hd(b))@G[b].T+O[b])
    v=np.where(WT.sum(1)[:,None]>0,o,v)
    bv=v[Fa[body].ravel()];H=bv[:,1].max()-bv[:,1].min();v[:,1]-=bv[:,1].min();v*=cfg['h']/H;v[:,2]-=0
    J={k:v[np.array(i)].mean(0) for k,i in rig['joints'].items()};fb=Fa[body];n=normals(v,fb);dom=RW.argmax(1);fd_=dom[fb]
    hip=(hd('upperleg01.L')+hd('upperleg01.R'))/2;piv=[hip,hd('spine05'),hd('spine02'),hd('neck01'),hd('head')]+[hd(x+s) for s in('.L','.R') for x in('upperarm01','lowerarm01','wrist')]+[hd(x+s) for s in('.L','.R') for x in('upperleg01','lowerleg01','foot')]
    toe=[(hd('toe1-1'+s)+hd('toe4-1'+s))/2 for s in('.L','.R')];piv=np.array(piv+toe)
    e0=v[Fa[FG=='helper-l-eye'].ravel()].mean(0);e1=v[Fa[FG=='helper-r-eye'].ravel()].mean(0);lipw=np.linalg.norm(tgt('mouth/mouth-lowerlip-volume-incr'),axis=1)+np.linalg.norm(tgt('mouth/mouth-upperlip-volume-incr'),axis=1);mouth=v[lipw>.5*lipw.max()].mean(0)
    fbv=v[np.unique(fb)];nose=fbv[(np.abs(fbv[:,0])<.02)&(fbv[:,1]<e0[1]-.01)&(fbv[:,1]>mouth[1]+.01)][:,2].max()
    sel=lambda ks,m=3:np.isin(fd_,ks).sum(1)>=m
    T_=Part(v,fb,n,sel([0,1,2,3],2));H_=Part(v,fb,n,sel([3,4],2));AL=Part(v,fb,n,sel([5,6],2));AR=Part(v,fb,n,sel([8,9],2));LL=Part(v,fb,n,sel([11,12],2)&(v[fb].mean(1)[:,0]>-.02));LR=Part(v,fb,n,sel([14,15],2)&(v[fb].mean(1)[:,0]<.02));FT=Part(v,fb,n,sel([13,16],1))
    S=cfg['h']/1.75;yhip=hip[1]-.005*S;ykn=(piv[12][1]+piv[15][1])/2;yank=(piv[13][1]+piv[16][1])/2;yneck=piv[3][1];ych=piv[2][1];ear=H_.p[np.abs(H_.p[:,0]).argmax()];crown=fbv[:,1].max();back=T_.p[(np.abs(T_.p[:,1]-(ych+.10*S))<.03)&(np.abs(T_.p[:,0])<.05)][:,2].min()
    vox=.0125
    bodyl=np.concatenate([LL.p,LR.p,T_.p]);yl=np.arange(.16*S,yhip+.16*S,.03);wide=[]
    for q in yl:
        k=bodyl[(np.abs(bodyl[:,1]-q)<.022)&(np.abs(bodyl[:,0])<.30*S)];wide.append((np.abs(k[:,0]).max(),k[:,2].min(),k[:,2].max()))
    wide=gaussian_filter(np.array(wide),(1.2,0))
    def around(x,y,z,grow,fl=0.):
        bx,z0,z1=(np.interp(y.ravel(),yl,wide[:,i]).reshape(y.shape) for i in range(3));k=1+fl*np.maximum(yhip+.02-y,0)/.5;bx=bx*k+grow;bz=(z1-z0)*.5*k+grow;return (np.sqrt((x/bx)**2+((z-(z0+z1)*.5)/bz)**2)-1)*np.minimum(bx,bz)
    def grid(lo,hi,vx=vox):
        ax=[np.arange(a,b+vx,vx) for a,b in zip(lo,hi)];P=np.stack(np.meshgrid(*ax,indexing='ij'),-1);return P,np.array(lo),vx
    meshes=[]
    def cast(fld,lo,vx,part,tg,wf=None,smooth_=0):
        if smooth_:fld=gaussian_filter(fld,smooth_)
        fld=np.pad(fld,1,constant_values=.05);p,t,_,_=marching_cubes(fld,0,spacing=(vx,)*3);p=p+lo-vx;t=t[:,::-1] if np.einsum('ij,ij->i',np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]),p[t].mean(1)).sum()<0 else t
        meshes.append((part,p,t.astype(np.int64),tg,wf))
    # ---- trousers
    if cfg.get('bottom','trousers')!='none':
        P,lo,vx=grid((-.36*S,.03,-.24*S),(.36*S,yhip+.16*S,.26*S));x,y,z=P[...,0],P[...,1],P[...,2];cut=cfg.get('cut',.5);d=None
        for L_,K,A in((LL,piv[12],piv[13]),(LR,piv[15],piv[16])):
            a=L_.d(np.stack([x,np.minimum(y,yhip-.03),z],-1),.022);tt=np.clip((K[1]-y)/(K[1]-A[1]),0,1.15);q=np.stack([x-(A[0]-K[0])*tt,np.maximum(y,K[1]-.02),z-(A[2]-K[2])*tt],-1);b=L_.d(q,.03);low=ss(K[1]+.10,K[1]-.16,y);e=a-cfg.get('slack',.014)-.004*low;e=e*(1-cut*low)+(b-.006-.012*cut)*cut*low;e=np.where(y>yhip-.03,np.maximum(e,(y-yhip+.03)*.6+e),e);d=e if d is None else smin(d,e,.018)
        tr=np.maximum(T_.d(np.stack([x,np.maximum(y,yhip-.035),z],-1),.03)-.012,np.abs(x)-.235*S);d=smin(d,np.maximum(tr,yhip-.045-y),.03)
        fo=.0045*np.sin(y*140+3*noise(P,.05))*ss(yank+.17,yank+.05,y)*(cut+.3)+.0035*np.sin(y*95+x*30+2.5*noise(P,.06))*np.exp(-((y-ykn)/.07)**2)+.0025*noise(P,.028)+.0035*np.sin(y*75+np.abs(x)*60)*np.exp(-((y-yhip+.07)/.06)**2)
        d=np.maximum(d,around(x,y,z,.030+.03*cut));d=d-fo;hem=cfg.get('hem',.205*S if cfg.get('boots') else yank-.035*S);d=smax(d,hem-y,.01)
        d=np.maximum(d,y-((cfg['skirt'][1] if cfg.get('skirt') else cfg['hemtop'])*cfg['h']+.04))
        cast(d,lo,vx,'bottom',620)
    # ---- jacket, coat, shirt or dress with sleeves
    tk=cfg.get('thick',.022);yh=cfg['hemtop']*cfg['h'];fl=cfg.get('flare',.10);P,lo,vx=grid((-.74*S,min(yh,yhip)-.03,-.30*S),(.74*S,yneck+.15*S,.32*S));x,y,z=P[...,0],P[...,1],P[...,2]
    dn=np.maximum(yhip+.02-y,0);k=1+fl*dn/.5;belly=cfg.get('drape',.5);yb=np.maximum(y,yhip+.02);d=T_.d(np.stack([x/k,yb,z/k],-1),.028,16)-tk
    # cloth hangs straight from the chest instead of following the waist
    wa=np.exp(-((y-(yhip+.17*S))/(.11*S))**2)*belly;d2=T_.d(np.stack([x,np.full_like(y,ych+.05*S),z],-1),.04,16)-tk*.5;d=d*(1-wa)+np.minimum(d,d2)*wa
    d=np.maximum(d,y-(yneck+cfg.get('collar',.035)*S-(z>0)*0.0-.25*np.maximum(z-.02,0)))
    d=np.where(y<yhip+.14*S,np.maximum(d,around(x,y,z,tk+.045,fl)),d)
    if yh<yhip-.08:d=smin(d,np.maximum(around(x,y,z,tk+.014,fl),(y-yhip+.02)*.8),.05)
    shx=abs(piv[5][0]);d=smax(d,np.abs(x)-(.42*S+(shx+.035*S-.42*S)*ss(piv[5][1]-.25*S,piv[5][1]-.10*S,y)),.03)
    for A_,sh,el,wr in((AL,piv[5],piv[6],piv[7]),(AR,piv[8],piv[9],piv[10])):
        a=A_.d(P,.022)-tk*.78;u=(wr-el)/np.linalg.norm(wr-el);tw=(P-wr)@u;ex=cfg.get('sleeve',0.);a=np.maximum(a-.004*ss(-.16,-.02,tw),tw-ex);tu=(P-sh)@((el-sh)/np.linalg.norm(el-sh));a=np.maximum(a,-.10-tu);rr=.072*S+tk;a=np.maximum(a,np.minimum(capsule(P,sh,el,rr,rr),capsule(P,el,wr,rr,rr)))
        te=(P-el)@u;a=a-.0045*np.sin(te*120+2.5*noise(P,.05))*np.exp(-(te/.07)**2)-.003*np.sin(tw*130+2*noise(P,.04))*np.exp(-((tw+.06)/.05)**2);d=smin(d,a,.045*S)
    d=smax(d,yh-y+.004*np.sin(x*40+z*30),.012)
    st=cfg.get('style','')
    if st=='puffer':q=np.abs(((y-.013*np.abs(np.sin(x*9)))/.082)%1-.5)*2;d=d-.016*(1-q**3)*ss(yh,yh+.05,y)
    d=d-.0035*noise(P,.045)-.0016*noise(P,.02)-.006*np.sin(np.arctan2(x,z)*9+2*noise(P,.08))*ss(yhip+.05,yh,y)*(1 if yh<yhip-.15 else .3)
    if cfg.get('hood'):d=smin(d,np.maximum(np.linalg.norm((P-np.array([0,yneck+.035*S,back+.055*S]))/np.array([1.25,.62,.85]),axis=-1)*.8-.082*S,-(np.linalg.norm((P-np.array([0,yneck+.085*S,back+.115*S]))/np.array([1.05,.9,1.]),axis=-1)-.075*S)),.03)
    if cfg.get('scarf'):pass
    cast(d,lo,vx,'top',1050);Dtop=(d,lo,vx)
    if cfg.get('skirt'):
        a0,b0,w0=cfg['skirt'];a0*=1.75;b0*=1.75;P,lo,vx=grid((-.42*S,b0*S-.02,-.34*S),(.42*S,a0*S+.03,.36*S));x,y,z=P[...,0],P[...,1],P[...,2];dn=np.maximum(yhip+.03-y,0);k=1+w0*dn/.5;an=np.arctan2(x,z);d=T_.d(np.stack([x/k,np.maximum(y,yhip+.03),z/k],-1),.03,16)-.012-.011*np.sin(an*11+1.5*noise(P,.1))*ss(yhip+.05,b0*S,y);d=np.maximum(d,around(x,y,z,.075,w0));d=smin(d,np.maximum(around(x,y,z,.022,w0*.6)-.008*np.sin(an*11+1.5*noise(P,.1)),(y-yhip+.02)*.8),.05);d=smax(smax(d,b0*S-y,.008),y-a0*S,.01);cast(d,lo,vx,'skirt',420)
    if cfg.get('scarf'):
        c=np.array([0,yneck+.012*S,piv[3][2]+.022]);P,lo,vx=grid(c-np.array([.17,.10,.19])*S,c+np.array([.17,.10,.17])*S,.009);q=P-c;r=np.sqrt((q[...,0]/1.05)**2+q[...,2]**2);d=np.sqrt((r-.083*S)**2+(q[...,1]*.86-.20*q[...,2])**2)-.028*S-.004*noise(P,.03)-.004*np.sin(np.arctan2(q[...,0],q[...,2])*5+q[...,1]*70);cast(d,lo,vx,'hat',200)
    # ---- shoes
    for s_,A in((1,piv[13]),(-1,piv[16])):
        P,lo,vx=grid((A[0]-.09*S,-.028,A[2]-.10*S),(A[0]+.09*S,(.30 if cfg.get('boots') else .115)*S,A[2]+.23*S),.008);x,y,z=P[...,0],P[...,1],P[...,2]
        b=cfg.get('boots',0);d=FT.d(P,.014)-.0085
        if b:
            q=(LL if s_>0 else LR).d(P,.02)-.021;d=smin(d,np.maximum(q,y-b*S),.03)
        else:d=np.maximum(d,y-(.088 if cfg.get('sneaker',1) else .072)*S-.10*np.maximum(A[2]-z,0))
        so=np.maximum(FT.d(np.stack([x,np.full_like(y,.016),z],-1),.02)-(.013 if cfg.get('sneaker',1) else .008),np.maximum(y-.022,-.022-y));d=smin(d,so,.006);cast(d,lo,vx,'shoes',150)
    # ---- hair and hats
    hz=cfg.get('hair','short');P,lo,vx=grid((-.17*S,yneck-.30*S,-.25*S),(.17*S,crown+.10*S,.20*S),.009);x,y,z=P[...,0],P[...,1],P[...,2];hc=np.array([0,(ear[1]+crown)/2,piv[4][2]+.02]);dh=H_.d(P,.014);yb=e0[1]+.052*S;browz=e0[2]
    line=(y-yb)*.80-(z-browz+.035*S)*.62-.011*S*np.exp(-((np.abs(x)-.047*S)/(.017*S))**2)*(z>ear[2]+.02);sideburn=np.where(z<ear[2]+.012,1,0);rng=noise(P,.022)
    if hz!='bald':
        th=dict(short=.012,crop=.006,long=.020,bob=.022,pony=.012,afro=.060,bun=.012,curly=.026,messy=.026).get(hz,.014);reg=-smax(line,np.where(z<ear[2]+.016,ear[1]-.022*S-y,1.) *-1.,.012)*1.
        tp=ss(-.004,.050,line);tuft=noise(np.stack([(x*.75-z*.66)*4.2,y*1.6,(x*.66+z*.75)*1.1],-1),.022) if hz in('short','crop','messy') else np.sin(np.arctan2(x,z+.05)*24+rng)*.5
        top_=smax(dh-th*(.10+.90*tp)-(.0035*rng+(.0050 if hz!='crop' else .0015)*tuft)*tp,-line,.004);side=np.maximum(dh-th*.85-.002*rng,np.maximum(z-(ear[2]+.014),np.maximum((yneck+.052*S)-y,-(y-ear[1]+.055*S)*1.+np.where(z<ear[2]-.03,-.05,0))));d=smin(top_,side,.012)
        if hz in('long','bob'):
            yl=(yneck-.115*S) if hz=='long' else yneck+.045*S;q=np.stack([x/(1.0+.18*ss(ear[1],yl,y)),np.maximum(y,ear[1]-.005),z],-1);dd=H_.d(q,.02)-.021-.004*np.sin(x*150+rng*2)-.003*rng;dd=np.maximum(dd,np.maximum(z-(ear[2]+.030*S+.018*ss(ear[1],yl,y)),yl-y+.01*rng));dd=np.maximum(dd,y-ear[1]-.05);inn=np.maximum(H_.d(q,.02)+.006,0);d=smin(d,dd,.015)
        if hz=='pony':d=smin(d,np.minimum(capsule(P,(0,ear[1]+.055*S,ear[2]-.115*S),(0,ear[1]+.03*S,ear[2]-.15*S),.022,.030),capsule(P,(0,ear[1]+.03*S,ear[2]-.15*S),(0,yneck+.0*S,ear[2]-.135*S),.030,.012)-.003*np.sin(x*200+rng)),.012)
        if hz=='bun':d=smin(d,np.linalg.norm(P-np.array([0,ear[1]+.075*S,ear[2]-.10*S]),axis=-1)-.040*S-.003*rng,.012)
        if hz in('afro','curly'):d=d-.006*noise(P,.013)
        if cfg.get('hat'):d=np.maximum(d,(y-yb+.004)*.95-(browz-z)*.28) if hz!='long' else np.maximum(d,(y-yb-.01))
        cast(d,lo,vx,'hair',380)
    ht=cfg.get('hat')
    if ht:
        pl=(y-yb+.006)*.96+(z-browz)*.10
        if ht=='beanie':d=np.maximum(dh-.020-.0012*np.sin(np.arctan2(x,z)*60),-pl);rim=np.maximum(dh-.030,np.maximum(-pl,pl-.052*S));d=smin(d,rim,.006);d=smin(d,np.linalg.norm(P-np.array([0,crown+.035*S,hc[2]-.025]),axis=-1)-.026,.01) if cfg.get('pom') else d
        elif ht=='cap':
            d=np.maximum(dh-.017,-pl);c=np.array([0,yb+.006,browz+.020]);q=P-c;vis=np.maximum(np.sqrt((q[...,0]/.082)**2+(q[...,2]/.088)**2)*.082-.082,np.abs(q[...,1]+q[...,2]*.16+3.2*q[...,0]**2-.012)-.0055);d=smin(d,vis,.012)
        else:d=np.maximum(dh-.019,-pl);r=np.sqrt((x/1.0)**2+(z-hc[2]+.01)**2);d=smin(d,np.maximum(r-.158*S,np.abs(y-yb-.012-.05*(r/.158)**2*0-.10*np.maximum(r-.10,0))-.006),.012)
        cast(d,lo,vx,'hat',300)
    # ---- bags
    bg=cfg.get('bag')
    if bg=='pack':
        c=np.array([0,ych+.055*S,back-tk-.075]);P,lo,vx=grid(c-np.array([.20,.28,.13]),c+np.array([.20,.28,.22]),.0125);d=smin(rbox(P,c,(.145,.215,.080),.055),rbox(P,c+np.array([0,-.07,-.075]),(.115,.105,.045),.03),.02)-.003*noise(P,.03);cast(d,lo,vx,'bag',260)
        for s_ in(1,-1):meshes.append(('bag',*strap([(s_*.085,ych+.215*S,back-.035),(s_*.088,yneck+.012*S,back+.075),(s_*.092,yneck-.005*S,back+.135),(s_*.100,ych+.16*S,back+.215+tk),(s_*.118,ych+.02*S,back+.215+tk),(s_*.150,ych-.09*S,back+.12)],.019,.006),60,None))
    if bg in('tote','purse'):
        s_=-1;c=np.array([s_*(.245+tk*.6)*S,yhip+(.03 if bg=='tote' else .08)*S,.0]);sz=(.045,.165,.150) if bg=='tote' else (.045,.105,.135);P,lo,vx=grid(c-np.array(sz)-.03,c+np.array(sz)+.03,.0125);d=rbox(P,c,sz,.035 if bg=='tote' else .03)-.004*noise(P,.05);cast(d,lo,vx,'bag',160);sh=piv[8]
        for dz in(.035,-.035):meshes.append(('bag',*strap([tuple(c+np.array([.02,sz[1]*.96,dz*2])),(c[0]+.045,ych-.02*S,dz*1.3),(sh[0]+.012,sh[1]+.045*S+tk,sh[2]+dz*.5)],.009,.005),40,None))
    if bg=='case':
        w=piv[10];u=(piv[10]-piv[9]);u/=np.linalg.norm(u);c=w+u*.30;P,lo,vx=grid(c-.26,c+.26,.0125);R=rotax(np.cross([0,-1,0],u),np.arccos(-u[1]));d=rbox((P-c)@R,(0,0,0),(.045,.135,.19),.02);cast(d,lo,vx,'bag',120)
    # ---- face, neck and hands are the body itself
    c=v[fb].mean(1);isH=np.isin(fd_,[3,4]).sum(1)>=2;isH|=(c[:,1]>yneck-.06*S)&(np.abs(c[:,0])<.10)&np.isin(fd_,[2,3,4]).all(1);wrist=RW[:,7]+RW[:,10];isHa=wrist[fb].max(1)>.02
    # the inside of the mouth and the eye sockets are never seen
    P0=v[fb];inner=np.zeros(len(fb),bool)
    ey=[Fa[FG==f'helper-{q}-eye'] for q in'lr'];eq=[]
    for q in ey:eq.append(q)
    fc=np.concatenate([fb[isH]]+eq);tri=np.concatenate([fc[:,[0,1,2]],fc[:,[0,2,3]]]);u,inv=np.unique(tri,return_inverse=True);wgt=1+6*np.exp(-((v[u,2]-nose)/.06)**2)*(v[u,1]>mouth[1]-.03);meshes.append(('skin',v[u],inv.reshape(-1,3).astype(np.int64),900,('w',wgt)))
    for s_ in(1,-1):fc=fb[isHa&(c[:,0]*s_>0)];tri=np.concatenate([fc[:,[0,1,2]],fc[:,[0,2,3]]]);u,inv=np.unique(tri,return_inverse=True);meshes.append(('skin',v[u],inv.reshape(-1,3).astype(np.int64),190,None))
    # ---- bones for every new surface point: from the nearest body points, smoothed
    bu=np.unique(fb);tree=cKDTree(v[bu]);
    def weigh(p,part):
        d,i=tree.query(p,k=10,workers=4);w=1/(d+.012)**2;ww=(RW[bu][i]*w[...,None]).sum(1)
        if part=='hair':ww[:]=0;b=ss(yneck+.03*S,yneck-.02*S,p[:,1]);ww[:,4]=1-b*.75;ww[:,2]=b*.75
        elif part=='hat' and not (cfg.get('scarf') and p[:,1].mean()<yneck+.09*S):ww[:]=0;ww[:,4]=1
        elif part=='hat':ww[:]=0;ww[:,2]=.55;ww[:,3]=.45
        elif part=='shoes':
            L_=p[:,0]>0;ww[:]=0;b=ss(yank+.015*S,yank+.07*S,p[:,1]);ww[L_,13]=1-b[L_];ww[L_,12]=b[L_];ww[~L_,16]=1-b[~L_];ww[~L_,15]=b[~L_]
        elif part=='bag':
            ww[:]=0
            if bg=='case':ww[:,10]=1
            elif bg=='pack':ww[:,2]=1
            else:b=ss(yhip+.15*S,ych+.12*S,p[:,1]);ww[:,2]=.35+.65*b;ww[:,0]=.65-.65*b
        elif part in('top','skirt'):
            low=ss(yhip+.05*S,yhip-.12*S,p[:,1]);side=ss(-.10*S,.10*S,p[:,0]);far=(np.abs(p[:,0])<.36*S);low=low*far;q=np.zeros_like(ww);dp=ss(yhip-.02*S,yhip-.42*S,p[:,1]);q[:,0]=.55-.35*dp;q[:,11]=(.45+.35*dp)*side;q[:,14]=(.45+.35*dp)*(1-side);arm=ww[:,[5,6,7,8,9,10]].sum(1);kn=ss(ykn+.02,ykn-.12,p[:,1])*.5;q[:,12]=q[:,11]*kn;q[:,11]*=1-kn;q[:,15]=q[:,14]*kn;q[:,14]*=1-kn;fz=ss(-.02,.10,p[:,2])*dp*.18;q[:,0]=np.maximum(q[:,0]-fz,0);q[:,11]+=fz*side;q[:,14]+=fz*(1-side);keep=np.clip(arm/ww.sum(1)*1.4,0,1)*(p[:,1]>yhip-.05*S);low=low*(1-keep*(np.abs(p[:,0])>.24*S));ww=ww/ww.sum(1)[:,None]*(1-low[:,None])+q*low[:,None]
        elif part=='bottom':
            L_=p[:,0]>0;ank=ww[:,13]+ww[:,16];ww[:,12]+=ww[:,13];ww[:,15]+=ww[:,16];ww[:,13]=0;ww[:,16]=0
        return ww/ww.sum(1)[:,None]
    # ---- shade in folds: how much room the neighbouring surfaces leave
    allp=np.concatenate([p for _,p,_,_,_ in meshes]);alln=np.concatenate([normals(p,t) for _,p,t,_,_ in meshes]);st_=RNG.permutation(len(allp))[:60000];at=cKDTree(allp[st_]);an_=alln[st_]
    def shade(p,nn):
        q=p+nn*.035;d,i=at.query(q,k=1,workers=4);a=np.clip(d/.034,0,1);q=p+nn*.10;d,i=at.query(q,k=1,workers=4);b=np.clip(d/.095,0,1);return np.clip(.30+.45*a+.30*b,0,1)
    out=[]
    for lod,k in enumerate((1.,.24,.060)):
        VV=[];II=[];base=0
        for part,p,t,tg,wf in meshes:
            if lod==2 and part=='shoes':tg=tg*1.6
            q,tt=reduce(p,t,max(10,int(tg*k)),wf[1] if wf else None);nn=normals(q,tt)
            # normals from the full shape keep the folds visible on the slim one
            nf=normals(p,t);kt=cKDTree(p);d,i=kt.query(q,k=6 if lod<2 else 14);n2=nf[i].sum(1);n2/=np.maximum(1e-9,np.linalg.norm(n2,axis=1))[:,None];nn=np.where((n2*nn).sum(1)[:,None]>.2,n2,nn);ww=weigh(q,part);tp=np.argsort(-ww,1)[:,:4];tw=np.take_along_axis(ww,tp,1);tw/=tw.sum(1)[:,None]
            VV.append((q,nn,shade(q,nn),np.full(len(q),PART[part]),tp,tw));II.append(tt+base);base+=len(q)
        out.append([np.concatenate([a[j] for a in VV]) for j in range(6)]+[np.concatenate(II)])
    print(cfg['n'],[len(o[6]) for o in out],[len(o[0]) for o in out],round(time.time()-t0,1),'s',flush=True)
    return dict(piv=piv,eye=e0,mouth=mouth,nose=nose,ear=ear,yhip=yhip,ych=ych,yneck=yneck,hem=yh,h=cfg['h'],lods=out,open=cfg.get('open',0.),kind=cfg.get('kind',0))
def strap(pts,w,t):
    from scipy.interpolate import CubicSpline
    P=np.array(pts,float);s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];c=CubicSpline(s,P);u=np.linspace(0,s[-1],10);q=c(u);d=c(u,1);d/=np.linalg.norm(d,axis=1)[:,None];sd=np.cross(d,np.array([0,.2,1.]));sd=np.where(np.abs(d[:,1:2])>.6,np.array([[1,0,0.]]),np.array([[1,0,0.]]));sd=sd-d*(sd*d).sum(1)[:,None];sd/=np.linalg.norm(sd,axis=1)[:,None];up=np.cross(d,sd);V_=[];T_=[]
    for i in range(10):V_+=[q[i]+sd[i]*w+up[i]*t,q[i]-sd[i]*w+up[i]*t,q[i]-sd[i]*w-up[i]*t,q[i]+sd[i]*w-up[i]*t]
    for i in range(9):
        for k in range(4):a,b=i*4+k,i*4+(k+1)%4;T_+=[[a,b,b+4],[a,b+4,a+4]]
    V_=np.array(V_);T_=np.array(T_,np.int64);c0=V_[T_].mean(1);n0=np.cross(V_[T_[:,1]]-V_[T_[:,0]],V_[T_[:,2]]-V_[T_[:,0]]);ax=q[np.clip((T_[:,0]//4),0,9)]
    if ((c0-ax)*n0).sum()<0:T_=T_[:,::-1]
    return V_,T_
CAST=[
 dict(n='hoodie',g='male',eth=['caucasian','african'],h=1.79,bottom='trousers',cut=.45,hemtop=.475,thick=.026,hood=1,hair='short',bag='pack',flare=.0,kind=1),
 dict(n='overcoat',g='male',eth=['caucasian'],h=1.83,cut=.35,hemtop=.30,hide=.42,thick=.024,flare=.10,hair='short',sneaker=0,open=.34,scarf=1,kind=2,drape=.6),
 dict(n='puffer',g='male',eth=['asian'],h=1.76,we='maxweight',cut=.55,hemtop=.485,thick=.040,style='puffer',hair='short',hat='beanie',collar=.05,flare=0.,kind=3),
 dict(n='shirt',g='male',eth=['african'],h=1.86,mu='maxmuscle',cut=.4,hemtop=.460,thick=.012,hair='crop',hat='cap',flare=0.,kind=4,drape=.35),
 dict(n='suit',g='male',eth=['asian','caucasian'],h=1.78,cut=.45,hemtop=.445,thick=.016,hair='short',sneaker=0,open=.40,bag='case',flare=.05,kind=2,drape=.35),
 dict(n='longcoat',g='female',eth=['caucasian'],h=1.70,cut=.05,hemtop=.27,hide=.36,thick=.020,flare=.20,hair='long',boots=.24,bag='purse',open=.22,kind=5,drape=.25),
 dict(n='jacket',g='female',eth=['african','asian'],h=1.66,cut=.10,hemtop=.51,thick=.018,flare=0.,hair='pony',bag='tote',kind=6,drape=.3),
 dict(n='dress',g='female',eth=['asian'],h=1.63,bottom='trousers',cut=.0,slack=.004,hide=.52,hemtop=.53,thick=.010,skirt=(.63,.33,.55),hair='bob',sneaker=0,flare=0.,kind=7,drape=.1),
 dict(n='parka',g='female',age='old',eth=['caucasian'],h=1.61,we='maxweight',cut=.3,hemtop=.38,hide=.46,thick=.036,style='puffer',hair='curly',hat='brim',flare=.05,kind=3,drape=.6),
 dict(n='kid',g='male',age='child',eth=['caucasian','asian'],h=1.22,cut=.4,hemtop=.475,thick=.020,hood=1,hair='messy',bag='pack',flare=0.,kind=1)]
if __name__=='__main__':
    pick=sys.argv[1].split(',') if len(sys.argv)>1 and sys.argv[1]!='all' else None
    from concurrent.futures import ProcessPoolExecutor
    C=[c for c in CAST if not pick or c['n'] in pick]
    with ProcessPoolExecutor(5) as ex:R=list(ex.map(person,C))
    b=bytearray(struct.pack('<4sII',b'FOLK',len(R),0));import io
    for r in R:
        b+=struct.pack('<12f',*r['eye'],*r['mouth'],r['nose'],r['yhip'],r['yneck'],r['hem'],r['h'],r['open']);b+=struct.pack('<4f',r['kind'],r['ych'],r['ear'][1],r['ear'][2]);b+=r['piv'].astype('<f4').tobytes()
        for p,n,ao,part,bi,bw,t in r['lods']:
            N=len(p);b+=struct.pack('<II',N,len(t));q=np.zeros((N,24),np.uint8);q[:,0:6]=np.round(np.clip(p/2.2,-1,1)*32767).astype('<i2').view(np.uint8).reshape(N,6);q[:,6]=part;q[:,8:11]=np.round(n*127).astype(np.int8).view(np.uint8);q[:,11]=np.round(ao*127);q[:,12:16]=bi;w=np.round(bw*255).astype(int);w[:,0]+=255-w.sum(1);q[:,16:20]=w;b+=q.tobytes();b+=t.astype('<u2').tobytes()
            while len(b)%4:b+=b'\0'
    z=gzip.compress(bytes(b),9);open(ROOT+'data/folk.bin','wb').write(z);print('data/folk.bin',round(len(z)/1e6,2),'MB raw',round(len(b)/1e6,2))
