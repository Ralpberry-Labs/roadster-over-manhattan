# Slims a triangle mesh by quadric error, shared by the people and the cars
import numpy as np
from numba import njit
# ---- slimming a mesh by quadric error (iterative, no heap)
@njit(cache=True)
def _err(q,x,y,z):return q[0]*x*x+2*q[1]*x*y+2*q[2]*x*z+2*q[3]*x+q[4]*y*y+2*q[5]*y*z+2*q[6]*y+q[7]*z*z+2*q[8]*z+q[9]
@njit(cache=True)
def _cost(Q,P,B,a,b,out):
    q=Q[a]+Q[b];x=q[0];d=0.
    det=q[0]*(q[4]*q[7]-q[5]*q[5])-q[1]*(q[1]*q[7]-q[5]*q[2])+q[2]*(q[1]*q[5]-q[4]*q[2])
    if abs(det)>1e-14 and not(B[a] and B[b]):
        out[0]=-1/det*(q[3]*(q[4]*q[7]-q[5]*q[5])-q[1]*(q[6]*q[7]-q[5]*q[8])+q[2]*(q[6]*q[5]-q[4]*q[8]))
        out[1]=1/det*(-(q[0]*(q[6]*q[7]-q[8]*q[5])-q[3]*(q[1]*q[7]-q[5]*q[2])+q[2]*(q[1]*q[8]-q[6]*q[2])))
        out[2]=-1/det*(q[0]*(q[4]*q[8]-q[5]*q[6])-q[1]*(q[1]*q[8]-q[5]*q[3]*1.)+q[3]*(q[1]*q[5]-q[4]*q[2])) if False else 0.
        # solve the 3x3 system directly
        A=np.array([[q[0],q[1],q[2]],[q[1],q[4],q[5]],[q[2],q[5],q[7]]]);r=np.array([-q[3],-q[6],-q[8]]);s=np.linalg.solve(A,r)
        L=np.sqrt(((P[a]-P[b])**2).sum());m=(P[a]+P[b])*.5
        if np.sqrt(((s-m)**2).sum())<1.5*L:
            out[0]=s[0];out[1]=s[1];out[2]=s[2];return max(0.,_err(q,s[0],s[1],s[2]))
    m=(P[a]+P[b])*.5;e1=_err(q,P[a,0],P[a,1],P[a,2]);e2=_err(q,P[b,0],P[b,1],P[b,2]);e3=_err(q,m[0],m[1],m[2]);e=min(e1,min(e2,e3))
    s=P[a] if e==e1 else P[b] if e==e2 else m
    out[0]=s[0];out[1]=s[1];out[2]=s[2];return max(0.,e)
@njit(cache=True)
def slim(P,T,target,W=None):
    P=P.copy();nT=len(T);T=T.copy();nP=len(P);alive=np.ones(nT,np.bool_);Q=np.zeros((nP,10));B=np.zeros(nP,np.bool_);n=nT;tmp=np.zeros(3);E=np.zeros((nT,4));N=np.zeros((nT,3));dirty=np.zeros(nT,np.bool_)
    for it in range(120):
        if n<=target:break
        if it%4==0:
            k=0
            for i in range(nT):
                if alive[i]:T[k]=T[i];E[k]=E[i];N[k]=N[i];k+=1
            nT=k;alive[:nT]=True
            cnt=np.zeros(nP+1,np.int64)
            for i in range(nT):
                for j in range(3):cnt[T[i,j]+1]+=1
            st=np.cumsum(cnt);ref=np.zeros(nT*3,np.int64);fill=st.copy()
            for i in range(nT):
                for j in range(3):ref[fill[T[i,j]]]=i;fill[T[i,j]]+=1
            tc=st[1:]-st[:-1];ts=st[:-1].copy();refs=np.zeros(nT*14+64,np.int64);refs[:len(ref)]=ref;top=len(ref)
            if it==0:
                # border vertices
                for v in range(nP):
                    for a in range(ts[v],ts[v]+tc[v]):
                        t=refs[a]
                        for j in range(3):
                            u=T[t,j]
                            if u==v:continue
                            c=0
                            for b in range(ts[v],ts[v]+tc[v]):
                                q=refs[b]
                                if T[q,0]==u or T[q,1]==u or T[q,2]==u:c+=1
                            if c==1:B[v]=True;B[u]=True
                for i in range(nT):
                    a,b,c=P[T[i,0]],P[T[i,1]],P[T[i,2]];m=np.cross(b-a,c-a);l=np.sqrt((m**2).sum())+1e-20;m=m/l;N[i]=m;d=-(m*a).sum();w=1. if W is None else W[T[i,0]]
                    K=np.array([m[0]*m[0],m[0]*m[1],m[0]*m[2],m[0]*d,m[1]*m[1],m[1]*m[2],m[1]*d,m[2]*m[2],m[2]*d,d*d])*w
                    for j in range(3):Q[T[i,j]]+=K
                for i in range(nT):
                    for j in range(3):E[i,j]=_cost(Q,P,B,T[i,j],T[i,(j+1)%3],tmp)
                    E[i,3]=min(E[i,0],min(E[i,1],E[i,2]))
        dirty[:]=False;thr=1e-13*(it+3)**6.5
        for i in range(nT):
            if not alive[i] or dirty[i] or E[i,3]>thr:continue
            for j in range(3):
                if E[i,j]>thr:continue
                a=T[i,j];b=T[i,(j+1)%3]
                if B[a]!=B[b]:continue
                _cost(Q,P,B,a,b,tmp);p=tmp.copy();bad=False
                for v,o in((a,b),(b,a)):
                    for r in range(ts[v],ts[v]+tc[v]):
                        t=refs[r]
                        if not alive[t]:continue
                        s=0 if T[t,0]==v else 1 if T[t,1]==v else 2
                        x=T[t,(s+1)%3];y=T[t,(s+2)%3]
                        if x==o or y==o:continue
                        d1=P[x]-p;d2=P[y]-p;l1=np.sqrt((d1**2).sum())+1e-20;l2=np.sqrt((d2**2).sum())+1e-20
                        if abs((d1*d2).sum())/(l1*l2)>.9985:bad=True;break
                        m=np.cross(d1,d2);m=m/(np.sqrt((m**2).sum())+1e-20)
                        if (m*N[t]).sum()<.25:bad=True;break
                    if bad:break
                if bad:continue
                if top+tc[a]+tc[b]>=len(refs):break
                P[a]=p;Q[a]+=Q[b];s0=top
                for v in(a,b):
                    for r in range(ts[v],ts[v]+tc[v]):
                        t=refs[r]
                        if not alive[t]:continue
                        has_a=(T[t,0]==a) or (T[t,1]==a) or (T[t,2]==a);has_b=(T[t,0]==b) or (T[t,1]==b) or (T[t,2]==b)
                        if has_a and has_b:alive[t]=False;n-=1;continue
                        for q in range(3):
                            if T[t,q]==v:T[t,q]=a
                        dirty[t]=True
                        for q in range(3):E[t,q]=_cost(Q,P,B,T[t,q],T[t,(q+1)%3],tmp)
                        E[t,3]=min(E[t,0],min(E[t,1],E[t,2]));refs[top]=t;top+=1
                ts[a]=s0;tc[a]=top-s0;tc[b]=0
                break
            if n<=target:break
    return P,T[:nT],alive[:nT]
def reduce(P,T,target,W=None):
    if len(T)<=target:p,t=P,T
    else:
        p,t,al=slim(np.ascontiguousarray(P,np.float64),np.ascontiguousarray(T,np.int64),target,W);t=t[al]
    u,inv=np.unique(t,return_inverse=True);return p[u],inv.reshape(-1,3)
