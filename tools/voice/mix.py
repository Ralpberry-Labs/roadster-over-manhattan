# Step 3: keep the clearest take of each line, place the talk, duck the score under it. python mix.py WHISPER_MODEL
# → film/talk.wav, film/mix-talk.wav, data/talk.json (subtitles), data/talk.m4a (live page)
import sys,os,json,re,glob,difflib,subprocess,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,resample_poly
from math import gcd
H=os.path.dirname(os.path.abspath(__file__));R=H+'/../..';sys.path.insert(0,H);from talk import TALK
SR=48000;W=f'{H}/takes/heard.json';heard=json.load(open(W)) if os.path.exists(W) else {}
new=[f for f in sorted(glob.glob(H+'/takes/*.wav')) if os.path.basename(f) not in heard]
if new:
    import mlx_whisper
    for f in new:
        x,s=sf.read(f);x=x if x.ndim==1 else x.mean(1);g=gcd(s,16000);heard[os.path.basename(f)]=mlx_whisper.transcribe(resample_poly(x,16000//g,s//g).astype(np.float32),path_or_hf_repo=sys.argv[1],language='en',condition_on_previous_text=False)['text'].strip()
    json.dump(heard,open(W,'w'),indent=0)
clean=lambda t:[w for w in re.sub(r"[^a-z' ]",' ',re.sub(r'\[.*?\]',' ',t.lower())).split() if w not in('um','uh','oh','okay')]
FORCE=json.loads(sys.argv[2]) if len(sys.argv)>2 else {}
cue={c.get('n',c.get('name')):c for c in json.load(open(R+'/data/cues.json'))};c=list(cue.values())[-1];END=c['t0']+c['d'];N=int((END+.2)*SR)
T=np.zeros((N,2));sub=[];free=0
def trim(x):
    e=np.sqrt(np.convolve(x*x,np.ones(960)/960,'same'));k=np.where(e>e.max()*.03)[0];x=x[max(0,k[0]-1200):k[-1]+3600].copy();n=600;x[:n]*=np.linspace(0,1,n);x[-n:]*=np.linspace(1,0,n);return x
for i,(who,shot,at,_,t) in enumerate(TALK):
    best=None
    for f in sorted(glob.glob(f'{H}/takes/{i:02d}_*.wav')):
        b=os.path.basename(f);r=difflib.SequenceMatcher(None,clean(t),clean(heard[b])).ratio();x,s=sf.read(f);x=x if x.ndim==1 else x.mean(1);g=gcd(s,SR);x=trim(resample_poly(x,SR//g,s//g));d=len(x)/SR
        sc=r-.02*max(0,d-4.5)+(9 if FORCE.get(str(i))==int(b[3]) else 0)
        if best is None or sc>best[0]:best=(sc,r,b,x,d)
    sc,r,b,x,d=best
    # an open car: thin the lows, a touch of presence, equal loudness, seats left and right
    x=sosfilt(butter(2,120,'hp',fs=SR,output='sos'),x);x=x+.25*sosfilt(butter(2,[2200,5200],'bp',fs=SR,output='sos'),x);a=np.abs(x);x=x/np.sqrt(np.mean(x[a>a.max()*.05]**2))*.115;x=np.tanh(x*1.6)/1.6
    t0=max(cue[shot]['t0']+at,free);free=t0+d+.12;k=int(t0*SR);x=x[:N-k];p=.36 if who=='J' else -.0
    p={'E':-.22,'J':.22}[who];T[k:k+len(x),0]+=x*np.cos((p+1)*np.pi/4)*1.3;T[k:k+len(x),1]+=x*np.sin((p+1)*np.pi/4)*1.3
    # tiny slap from the windscreen
    for dl,gn in((.011,.16),(.023,.09)):
        q=k+int(dl*SR);y=x[:N-q];T[q:q+len(y)]+=np.stack([y,y],1)*gn
    clean_t=re.sub(r'\s+([.,?!])',r'\1',re.sub(r'\s*\[.*?\]\s*',' ',t)).strip();sub.append([who,round(t0,2),round(t0+d,2),clean_t]);print(f'{t0:5.1f} {d:4.1f}s {who} {r:.2f} {b} heard: {heard[b]}' + ('' if t0-cue[shot]["t0"]-at<.05 else f'   (late {t0-cue[shot]["t0"]-at:.1f}s)'))
m,s=sf.read(R+'/film/mix.wav');m=m[:N];m=np.pad(m,((0,N-len(m)),(0,0)))
e=np.abs(T).max(1);on=(np.convolve(e>.012,np.ones(int(.25*SR)),'same')>0).astype(float);al=1-np.exp(-1/(.12*SR));from scipy.signal import lfilter;duck=1-.74*lfilter([al],[1,al-1],on)
T*=1.75;T=np.where(np.abs(T)>.45,np.sign(T)*(.45+.35*np.tanh((np.abs(T)-.45)/.35)),T);o=m*duck[:,None]+T;pk=np.abs(o).max();o*=min(1,.88/pk)
sf.write(R+'/film/talk.wav',T,SR,subtype='PCM_16');sf.write(R+'/film/mix-talk.wav',o,SR,subtype='PCM_16');json.dump(sub,open(R+'/data/talk.json','w'))
subprocess.run(['ffmpeg','-v','error','-y','-i',R+'/film/talk.wav','-ac','1','-c:a','aac','-b:a','56k',R+'/data/talk.m4a'],check=True);print('peak',round(pk,2),'voice/music dB while talking',round(20*np.log10(np.sqrt((T[on>0]**2).mean())/np.sqrt(((m*duck[:,None])[on>0]**2).mean())),1))
