# Step 3: keep the best take of each line, give both voices their measured size and tone, and lay everything out for the page.
# python mix.py TARGETS.json [report]  -> data/talk.m4a (sound), data/talk.json (who says what when, and how the mouth moves), film/lines.wav (uncompressed, for the film)
import sys,os,re,json,glob,base64,difflib,subprocess,numpy as np,soundfile as sf,parselmouth as pm
from parselmouth.praat import call
from scipy.signal import butter,sosfiltfilt,sosfilt,firwin2,oaconvolve,resample_poly,lfilter
from concurrent.futures import ProcessPoolExecutor
from talk import SCENES,QUIPS,VIDEO,LINES
R=os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/../..');SR=44100;T=json.load(open(sys.argv[1]));H=json.load(open('takes/heard.json'));ONLY=json.load(open('takes/pick.json')) if os.path.exists('takes/pick.json') else {}
SAME={'red':'read','breaks':'brakes','c':'see','g':'gs'}# words that sound the same
clean=lambda t:[SAME.get(w,w) for w in re.sub(r"[^a-z' ]",' ',re.sub(r'\[.*?\]',' ',t.lower().replace('a.i.','ai').replace('-',' ').replace('%',' percent').replace('800','eight hundred').replace('60 ','sixty ').replace('90th','ninetieth').replace('30 ','thirty ').replace('10 ','ten ').replace('10%','ten percent').replace('3 ','three ').replace('3%','three percent').replace('4.5','four and a half').replace('2 ','two '))).split() if w not in('um','uh','oh','okay','hmm','ah')]
def load(f):
    x,s=sf.read(f);x=x if x.ndim==1 else x.mean(1);return x if s==SR else resample_poly(x,SR//np.gcd(s,SR),s//np.gcd(s,SR))
rms=lambda x,n:np.sqrt(np.convolve(x*x,np.ones(n)/n,'same'))
def trim(x,who,map=False):
    e=rms(x,int(.02*SR));k=np.where(e>e.max()*.035)[0];o0=max(0,k[0]-int(.03*SR));x=x[o0:k[-1]+int(.09*SR)].copy();e=rms(x,int(.02*SR));q=e<e.max()*.03;mx=int((.85 if who=='E' else .55)*SR);out=[];i=0;kept=[];n0=0
    # pauses inside a line stay, but not for ever
    while i<len(x):
        j=i
        while j<len(x) and q[j]==q[i]:j+=1
        s=x[i:j]
        if q[i] and len(s)>mx:n=mx//2;w=np.linspace(0,1,400);a,b=s[:n].copy(),s[-n:].copy();a[-400:]=a[-400:]*(1-w)+b[:400]*w;s=np.r_[a,b[400:]]
        kept+=[(n0,i)]+([(n0+len(s)-len(s)//2,j-len(s)//2)] if len(s)<j-i else []);n0+=len(s);out.append(s);i=j
    x=np.concatenate(out);n=int(.012*SR);x[:n]*=np.linspace(0,1,n);x[-2*n:]*=np.linspace(1,0,2*n)
    # where a moment of the take ended up after the pauses were shortened
    def to(t):t=t*SR-o0;a,b=max([q for q in kept if q[1]<=t],key=lambda q:q[1],default=kept[0]);return float(np.clip((a+t-b)/SR,0,len(x)/SR))
    return (x,to) if map else x
def feel(a):
    """pitch, its spread and the speaking speed of one take"""
    f,who=a;x=trim(load(f),who);s=pm.Sound(x,SR);p=s.to_pitch_ac(time_step=.01,pitch_floor=65,pitch_ceiling=330,octave_jump_cost=.5).selected_array['frequency'];v=p[p>0];d=len(x)/SR
    if len(v)<12:return dict(f0=0,sd=0,d=d,v=0,tail=0)
    m=np.median(v);e=rms(x,int(.02*SR));tail=e[-int(.12*SR):].max()/e.max();return dict(f0=m,sd=float(np.std(12*np.log2(v/m))),d=d,v=len(v)*.01/d,tail=float(tail))
BAN=[80,250,400,630,1000,1600,2500,4000,6300]
def bands(X):
    S=0
    for x in X:
        y=resample_poly(x,160,441);n=640;e=rms(y,320);th=e.max()*.12
        for i in range(0,len(y)-n,320):
            if e[i+n//2]>th:P=np.abs(np.fft.rfft(y[i:i+n]*np.hanning(n),4096))**2;S=S+P/P.sum()
    f=np.arange(2049)*16000/4096;l=np.array([10*np.log10(S[(f>=a)&(f<b)].sum()) for a,b in zip(BAN[:-1],BAN[1:])]);return l-l.max()
def eqz(x,g):
    c=np.sqrt(np.array(BAN[:-1])*np.array(BAN[1:]));f=np.r_[20,55,c,9000,SR/2];G=np.r_[g[0]-9,g[0]-2,g,g[-1],g[-1]];ff=np.r_[0,np.geomspace(20,SR/2,300)];ff[-1]=SR/2;k=firwin2(2049,ff,10**(np.interp(np.log(np.maximum(ff,20)),np.log(f),G)/20),fs=SR);z=oaconvolve(x,k);return z[1024:1024+len(x)]
def size(a):
    x,r,p,d=a
    if abs(r-1)<.008 and abs(p)<.3 and abs(d-1)<.02:return x
    s=pm.Sound(x,SR);f=s.to_pitch_ac(pitch_floor=65,pitch_ceiling=330).selected_array['frequency'];f=f[f>0]
    if len(f)<12:return x
    return call(s,'Change gender',65,330,r,float(np.median(f))*2**(p/12),1.0,d).values[0]
def level(x):
    """even loudness: slow compressor, then the same average for every line"""
    e=np.maximum(rms(x,int(.05*SR)),1e-5);a=e[e>e.max()*.1];g=(e/np.median(a));g=np.where(g>1,g**-.35,1);x=x*lfilter([.004],[1,-.996],g);a=rms(x,int(.05*SR));x=x/np.sqrt(np.mean(x[a>a.max()*.1]**2))*.125;return np.tanh(x*1.35)/1.35
PACE={'E':.93,'J':.89}# the acted lines come out this much slower than the two men talk
FPS=25;ENC='aac_at' if sys.platform=='darwin' else 'aac'
def lips(x,who,z):
    n=int(np.ceil(len(x)/SR*FPS))+1;b=lambda lo,hi:rms(sosfiltfilt(butter(2,[lo,hi],'bp',fs=SR,output='sos'),x),int(.045*SR));at=np.minimum((np.arange(n)/FPS*SR).astype(int),len(x)-1);o=20*np.log10(b(260,1000)[at]+1e-6);o=np.clip((o-np.percentile(o,94)+21)/21,0,1.1)**1.25;hi=20*np.log10(b(1700,3300)[at]+1e-6)-20*np.log10(b(550,1200)[at]+1e-6);w=np.clip((hi-z[0])/(1.6*z[1]),-1,1)*np.clip(o*3,0,1)
    # the jaw is heavier than the sound: it follows a little rounder
    k=np.array([.18,.64,.18]);o=np.convolve(np.pad(o,1,'edge'),k,'valid');w=np.convolve(np.pad(w,1,'edge'),k,'valid');sl=np.exp(-.5*(np.arange(-8,9)/3.2)**2);sl/=sl.sum();o=.64*o+.36*np.convolve(np.pad(o,8,'edge'),sl,'valid');o=o*(1-.25*np.clip(w,0,1))*(.92 if who=='J' else .74);o[0]=o[-1]=0;return np.stack([np.clip(o,0,1),np.clip(.5-.5*w,0,1)],1)
def when(text,heard,to,d):
    """when each written word starts, in twentieths of a second, from the words the listener heard"""
    A=[(clean(w) or [''])[0] for w in text.split()];B=[(clean(w[2]) or [''])[0] for w in heard];T0=[None]*len(A)
    for a,b,n in difflib.SequenceMatcher(None,A,B,autojunk=False).get_matching_blocks():
        for k in range(n):
            if A[a+k]:T0[a+k]=to(heard[b+k][0])
    T0[0]=0. if T0[0] is None else min(T0[0],.3);kn=[k for k,v in enumerate(T0) if v is not None];v=np.interp(range(len(A)),kn+[len(A)],[T0[k] for k in kn]+[d]);return [int(round(q*20)) for q in np.maximum.accumulate(v)]
if __name__=='__main__':
    C={}
    for id_,w,how,t in LINES:
        for f in sorted(glob.glob(f'takes/{id_}_*.wav')):
            k=os.path.basename(f)[:-4]
            if k in H:C[k]=(f,w,id_,t)
    with ProcessPoolExecutor(6) as ex:
        F=dict(zip(C,ex.map(feel,[(c[0],c[1]) for c in C.values()],chunksize=4)));best={};bad=[]
        for k,(f,w,id_,t) in C.items():
            h=H[k];q=F[k];A,B=clean(t),clean(h['text']);r=difflib.SequenceMatcher(None,A,B).ratio();n=max(1,len(t.split()));sp=n/q['d'];tg=T[w];dp=12*np.log2(q['f0']/tg['f0']) if q['f0'] else 9
            sc=3*r+.8*min(0,h['lp']+.25)-.10*max(0,abs(dp)-1)-.12*max(0,1.6-q['sd'])*(w=='J')-.25*max(0,sp-(3.6 if w=='E' else 4.3))-.35*max(0,1.35-sp)-.5*(q['tail']>.30)+(9 if ONLY.get(id_)==int(k[-1]) else 0)
            if id_ not in best or sc>best[id_][0]:best[id_]=(sc,k,r,dp,sp,q)
        for id_,w,how,t in LINES:
            if id_ not in best:print('MISSING',id_);continue
            sc,k,r,dp,sp,q=best[id_]
            if r<.93 or abs(dp)>4.5 or sp<1.0 or sp>5 or len(sys.argv)>2:print(f"{'??' if r<.93 else '  '} {k} {r:.2f} {dp:+.1f}st {sp:.1f}w/s sd {q['sd']:.1f} lp {H[k]['lp']:.2f} | {H[k]['text']}")
            if r<.93:bad.append(id_)
        print('to record again:',','.join(bad) or 'nothing');L_={l[0]:l[3] for l in LINES};ids=[l[0] for l in LINES if l[0] in best];who={l[0]:l[1] for l in LINES};X,TO={},{}
        for i in ids:X[i],TO[i]=trim(load(C[best[i][1]][0]),who[i],True)
        W={i:when(L_[i],H[best[i][1]]['w'],lambda t,i=i:TO[i](t)*PACE[who[i]],len(X[i])/SR*PACE[who[i]]) for i in ids}
        # one correction for each voice, the same for all of its lines
        for w in 'EJ':
            L=[i for i in ids if who[i]==w];fz=np.average([12*np.log2(best[i][5]['f0']/T[w]['f0']) for i in L if best[i][5]['f0']],weights=[best[i][5]['d'] for i in L if best[i][5]['f0']]);y=pm.Sound(resample_poly(np.concatenate([X[i] for i in L[:26]]),160,441),16000);fm=y.to_formant_burg(time_step=.02,max_number_of_formants=5,maximum_formant=5000,window_length=.025,pre_emphasis_from=50);pt=y.to_pitch_ac(time_step=.02,pitch_floor=65,pitch_ceiling=330);v=[(fm.get_value_at_time(3,s),fm.get_value_at_time(4,s)) for s,p in zip(pt.xs(),pt.selected_array['frequency']) if p>0];v=np.nanmedian(np.array(v),0);rz=np.mean([T[w]['F3']/v[0],T[w]['F4']/v[1]]);rz=float(np.clip(rz,.93,1.07));print(w,'pitch off by %+.2f st, F3 F4'%fz,np.round(v),'size x%.3f'%rz)
            Y=list(ex.map(size,[(X[i],rz,-fz,PACE[w]) for i in L]));g=np.zeros(8);t=np.array(T[w]['lt'])
            for _ in range(3):e=t-bands([eqz(q,g) for q in Y[:24]]);e-=np.average(e,weights=[1,1,1,1,1,1,.6,.3]);g=np.clip(g+.8*e,-7,7)
            print('   tone correction dB',np.round(g,1));Y=[level(eqz(q,g)) for q in Y]
            for i,q in zip(L,Y):X[i]=q
    # how bright each voice is on average, so that wide and round lips are told apart
    zz={}
    for w in 'EJ':
        q=[]
        for i in ids:
            if who[i]!=w:continue
            x=X[i];b=lambda lo,hi:rms(sosfiltfilt(butter(2,[lo,hi],'bp',fs=SR,output='sos'),x),int(.045*SR))[::882];m=b(260,1000);a=20*np.log10(b(1700,3300)+1e-6)-20*np.log10(b(550,1200)+1e-6);q.append(a[m>m.max()*.15])
        q=np.concatenate(q);zz[w]=(float(np.median(q)),float(q.std()))
    A=[np.zeros(int(.2*SR))];pos=len(A[0]);at={};n=0
    for i in ids:x=X[i];at[i]=(pos/SR,(pos+len(x))/SR);A+=[x,np.zeros(int(.25*SR))];pos+=len(x)+int(.25*SR)
    A=np.concatenate(A);M=np.zeros((int(len(A)/SR*FPS)+4,2));M[:,1]=.5
    for i in ids:
        a,b=at[i];k0=int(np.ceil(a*FPS));sh=int((k0/FPS-a)*SR);m=lips(X[i][sh:],who[i],zz[who[i]]);m=m[:max(1,int((b-k0/FPS)*FPS))];M[k0:k0+len(m)]=m
    cap=lambda t:re.sub(r'\bA\.I\.','AI',t);ln=lambda p,L:[[l[0],round(at[f'{p}_{k}'][0],3),round(at[f'{p}_{k}'][1],3),cap(l[2]),W[f'{p}_{k}']] for k,l in enumerate(L) if f'{p}_{k}' in at]
    end=next((at[i][0] for i in ids if i[0]=='v'),len(A)/SR)-.02;json.dump(ln('v00',VIDEO),open(R+'/film/video-lines.json','w'))
    json.dump(dict(s=[[n,p,ln(f's{i:02d}',L)] for i,(n,p,L) in enumerate(SCENES)],q=[[e,ln(f'q{i:02d}',L)] for i,(e,L) in enumerate(QUIPS)],m=base64.b64encode(np.round(M*255).astype(np.uint8).tobytes()).decode()),open(R+'/data/talk.json','w'),ensure_ascii=False,separators=(',',':'))
    sf.write(R+'/film/lines.wav',A,SR,subtype='PCM_16');subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',R+'/film/lines.wav','-t',f'{end:.3f}','-ac','1','-c:a',ENC,'-b:a','48k','-movflags','+faststart',R+'/data/talk.m4a'],check=True);print(f'{end:.0f} s of talk,',os.path.getsize(R+'/data/talk.m4a')//1024,'KB sound,',os.path.getsize(R+'/data/talk.json')//1024,'KB text and lips')
