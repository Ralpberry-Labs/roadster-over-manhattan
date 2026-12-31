# outline of the figure on the sheet (side and front view) against the game's figure, both scaled to body height
import os
import sys
from figure import *
from PIL import Image
O=os.environ.get('SHEETS','sheets')+'/'
k=int(sys.argv[1]);im=np.asarray(Image.open(O+f'passenger-0{3+k}.png').convert('RGB')).astype(float)
# boxes: front and side view
B={0:((575,55,785,795),(825,55,1000,795)),1:((560,55,790,800),(815,55,1005,800))}[k]
def sil(b):
    a=im[b[1]:b[3],b[0]:b[2]];h,w,_=a.shape;L=a[:,:4].mean(1,keepdims=True);R=a[:,-4:].mean(1,keepdims=True);t=np.linspace(0,1,w)[None,:,None];d=np.linalg.norm(a-(L*(1-t)+R*t),axis=2);import cv2
    m=(d>26).astype(np.uint8);m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5)));n,l,st,_=cv2.connectedComponentsWithStats(m);j=1+np.argmax(st[1:,4]);return l==j
f,s=sil(B[0]),sil(B[1])
def span(m):y=np.nonzero(m.any(1))[0];return y[0],y[-1]
y0,y1=span(f);H=y1-y0;ys0,ys1=span(s);Hs=ys1-ys0;print('sheet heights px',H,Hs)
o=build(k);c=o.cloth;P=np.concatenate([o.p,c.p]);top=o.p[:,1].max();bot=P[:,1].min();G=top-bot;print('game height m',round(G,3))
eye=o.eyes[0][1];print('eye height game',round((eye-bot)/G,3))
T=P[(abs(P[:,0])<.17)]
print(' h     sheet front-edge  game front-edge   (fraction of height, 0 = at waist)')
hs=np.arange(.86,.56,-.01);A=[];Q=[]
for h in hs:
    r=s[int(ys1-h*Hs)];x=np.nonzero(r)[0];A.append(-x[0]/Hs if len(x) else np.nan)
    y=bot+h*G;q=T[abs(T[:,1]-y)<.006*1];Q.append(q[:,2].max()/G if len(q) else np.nan)
A,Q=np.array(A),np.array(Q);
wa=np.nanargmin(np.where((hs<.68)&(hs>.57),A,9));wq=np.nanargmin(np.where((hs<.68)&(hs>.57),Q,9));A-=A[wa];Q-=Q[wq]
for h,a,q in zip(hs,A,Q):print(f'{h:.2f}   {a*100:6.2f}   {q*100:6.2f}')
print('chest over waist, %% of height: sheet %.2f game %.2f'%(np.nanmax(A[(hs<.80)&(hs>.68)])*100,np.nanmax(Q[(hs<.80)&(hs>.68)])*100))
