# From the chosen recordings to what the game plays: every piece becomes one short stereo sound (left Elon, right Jensen) with its words, their times and the mouths.
# python build.py TAKES_DIR PICK.json  ->  data/talk.bin, data/talk.json
import sys,os,json,zlib,subprocess,tempfile,base64,re,numpy as np,soundfile as sf,librosa
from concurrent.futures import ProcessPoolExecutor
from scipy.signal import butter,sosfilt,sosfiltfilt
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from talk import PIECES,LINES
SR=48000;TK,PK=sys.argv[1],json.load(open(sys.argv[2]));R=os.path.dirname(os.path.abspath(__file__))+'/../..';L={l[0]:l for l in LINES};H=json.load(open(TK+'/heard.json'));hp=butter(2,85,'hp',fs=SR,output='sos');slow=butter(2,12,'lp',fs=SR,output='sos');FPS=25
FAST=1.05# a touch quicker the way a tape is, speed and pitch together: that leaves the voice untouched, where stretching and shifting make it sound like a machine
def line(k):
    x,s=sf.read(f'{TK}/{PK[k]}.wav');x=x if x.ndim==1 else x.mean(1);x=librosa.resample(x.astype(np.float32),orig_sr=int(s*FAST),target_sr=SR,res_type='soxr_vhq');a,b=librosa.effects.trim(x,top_db=38)[1];a=max(0,a-900);x=x[a:b+3600]
    x=sosfilt(hp,x);x=x*(.13/(np.sqrt(np.mean(np.sort(x**2)[len(x)//2:]))+1e-9));env=np.sqrt(np.maximum(sosfiltfilt(slow,x**2),1e-10));x=x*np.minimum(1,(.20/np.maximum(env,1e-6))**.45);x=np.clip(x,-.97,.97);x[:480]*=np.linspace(0,1,480);x[-1800:]*=np.linspace(1,0,1800)
    # when each word on the screen starts: the recogniser's times, matched in order
    w=[q for q in H[PK[k]]['w']];S=L[k][4].split();d=len(x)/SR;nz=lambda q:re.sub(r'[^a-z0-9]','',q.lower());t=[];j=0
    for i,q in enumerate(S):
        m=next((n for n in range(j,min(j+5,len(w))) if nz(w[n][2])==nz(q)),None);t.append(None if m is None else max(0,w[m][0]/FAST-a/SR));j=j if m is None else m+1
    p=[0]+[i for i,v in enumerate(t) if v is not None and i];v=[0]+[t[i] for i in p[1:]];t=np.interp(range(len(S)),p+[len(S)],v+[max(d-.1,v[-1])]);core=[q for q in w if not re.match(r'^(ha|hah|(ha)+h?|heh|(he){2,}h?)$',nz(q[2]))];return x,[int(round(q*20)) for q in t],min(d,(core[-1][1]/FAST-a/SR) if core else d)# last: where the words end and only laughter is left
def piece(p):
    r=[];t=0
    for j,(w,g,_,_) in enumerate(p['L']):
        k=f"{p['key']}_{j}";x,ws,z=line(k)
        if r:# nobody answers at once: he hears it, takes a breath, then speaks. A little longer after a question or a joke, never twice the same
           q=r[-1][3].rstrip();t=r[-1][5]+{'quick':.42,'barge':.26,'beat':.80}[g]+(.14 if q.endswith('?') else 0)+(zlib.crc32(k.encode())%100/100-.35)*.22
        r.append((w,t,x,L[k][4],ws,t+z));t+=len(x)/SR
    N=int((max(a+len(x)/SR for _,a,x,_,_,_ in r)+.06)*SR);y=np.zeros((N,2))
    for w,a,x,_,_,_ in r:i=int(a*SR);x=x[:N-i];y[i:i+len(x),0 if w=='E' else 1]+=x
    M=[]
    for c in (0,1):
        S=np.abs(librosa.stft(y[:,c],n_fft=2048,hop_length=SR//FPS));f=np.arange(1025)*SR/2048;E=lambda a,b:np.sqrt((S[(f>=a)&(f<b)]**2).sum(0));lo=E(250,1100);mx=lo.max()
        jaw=np.clip(lo/(np.percentile(lo[lo>mx*.08],92)+1e-9),0,1)**.7 if mx>1 else lo*0;M+=[jaw,np.where(jaw>.12,np.clip(1-E(1300,3200)/(lo+1e-6)/.45,0,1),.5)]
    with tempfile.TemporaryDirectory() as T:sf.write(T+'/a.wav',y,SR,subtype='PCM_16');subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',T+'/a.wav','-c:a','aac','-b:a','56k','-movflags','+faststart',T+'/a.m4a'],check=True);b=open(T+'/a.m4a','rb').read()
    return dict(k=p['kind'],i=p['id'],a=p['at'],d=round(N/SR,2),l=[[w,round(a,2),round(a+len(x)/SR,2),s,ws,round(z,2)] for w,a,x,s,ws,z in r]),b,(np.stack(M,1)*255).round().astype(np.uint8)
if __name__=='__main__':
    P=[];B=b'';M=[];f=0;Q=[p for p in PIECES if p['kind']!='video' and all(f"{p['key']}_{j}" in PK for j in range(len(p['L'])))]
    with ProcessPoolExecutor(6) as ex:
        for q,b,m in ex.map(piece,Q):q.update(o=len(B),n=len(b),f=f);P.append(q);B+=b;M.append(m);f+=len(m)
    open(R+'/data/talk.bin','wb').write(B);json.dump(dict(p=P,m=base64.b64encode(np.concatenate(M).tobytes()).decode()),open(R+'/data/talk.json','w'),separators=(',',':'),ensure_ascii=False);print(len(P),'pieces of',len(PIECES),round(len(B)/1e6,2),'MB',round(sum(q['d'] for q in P)),'s')
