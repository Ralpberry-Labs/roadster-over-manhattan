# The story cut's sound: a song you own, with one short talk over its quiet opening and the last words over its fade. python story.py SONG LENGTH
import sys,os,json,numpy as np,soundfile as sf,subprocess
from scipy.signal import lfilter,butter,sosfilt,oaconvolve
R=os.path.dirname(os.path.abspath(__file__))+'/../..';SR=48000;D=float(sys.argv[2]);N=int(D*SR)
def rd(f,ch,d=None):return np.frombuffer(subprocess.run(['ffmpeg','-nostdin','-v','error','-i',f,*(['-t',str(d)] if d else []),'-f','f32le','-ac',str(ch),'-ar',str(SR),'-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,ch).astype(float)
m=rd(sys.argv[1],2,D+1)[:N].copy();T=rd(R+'/film/lines.wav',1)[:,0];J=json.load(open(R+'/data/talk.json'));S={s[0]:s[2] for s in J['s']};P=lambda n:S[n]
t=np.arange(N)/SR;out=np.zeros((N,2));caps=[];b=butter(2,95,'hp',fs=SR,output='sos')
def talk(L,at,gap):
    for k,(w,a,e,s,*_) in enumerate(L):
        x=T[int(a*SR):int((e+.05)*SR)].copy();n=480;x[-n:]*=np.linspace(1,0,n);x=sosfilt(b,x);p=.38 if w=='E' else .62;i=int(at*SR);x=x[:max(0,N-i)];out[i:i+len(x)]+=x[:,None]*np.array([np.cos(p*np.pi/2),np.sin(p*np.pi/2)])*1.3;caps.append([w,round(at,2),round(at+e-a,2),s,a]);at+=e-a+(gap[k] if k<len(gap) else .3)
    return at
q=P('land');d=[l[2]-l[1] for l in q];talk(json.load(open(R+'/film/video-lines.json')),.9,[.40]);talk(q,D-2.2-d[1]-.75-d[0],[.75])
on=(np.convolve((np.abs(out).max(1)>.01).astype(float),np.ones(int(.45*SR)),'same')>0).astype(float);al=1-np.exp(-1/(.18*SR));duck=1-.76*lfilter([al],[1,al-1],on)
fade=np.clip((D-.1-t)/5.5,0,1)**1.3;o=m*(duck*fade)[:,None]*.82+out*1.35;p=np.abs(o).max();o*=min(1,.9/p);sf.write(R+'/film/story.wav',o,SR,subtype='PCM_16');json.dump(caps,open(R+'/film/story-talk.json','w'));print(caps,'peak',p.round(2))
v=on>0;print('voice over music dB',round(20*np.log10(np.sqrt(((out*1.35)[v]**2).mean()/((m*(duck*fade)[:,None]*.82)[v]**2).mean())),1))
