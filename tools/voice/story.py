# The story cut's sound: a song you own, with two short exchanges over its quiet opening and its fade. python story.py SONG LENGTH
import sys,os,json,numpy as np,soundfile as sf,subprocess
from scipy.signal import lfilter
R=os.path.dirname(os.path.abspath(__file__))+'/../..';SR=48000;D=float(sys.argv[2]);N=int(D*SR)
raw=subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-t',str(D+1),'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout
m=np.frombuffer(raw,np.float32).reshape(-1,2)[:N].astype(float).copy();T,_=sf.read(R+'/film/talk.wav');sub=json.load(open(R+'/data/talk.json'))
t=np.arange(N)/SR;out=np.zeros((N,2));caps=[]
for i,at in((0,1.0),(1,3.4),(15,D-8.6),(16,D-6.2)):
    w,a,b,s=sub[i];x=T[int(a*SR):int((b+.06)*SR)].copy();n=480;x[-n:]*=np.linspace(1,0,n)[:,None];k=int(at*SR);out[k:k+len(x)]+=x;caps.append([w,round(at,2),round(at+b-a,2),s])
on=(np.convolve((np.abs(out).max(1)>.01).astype(float),np.ones(int(.3*SR)),'same')>0).astype(float);al=1-np.exp(-1/(.15*SR));duck=1-.76*lfilter([al],[1,al-1],on)
fade=np.clip((D-.1-t)/5.5,0,1)**1.3;o=m*(duck*fade)[:,None]*.82+out*1.35;p=np.abs(o).max();o*=min(1,.9/p);sf.write(R+'/film/story.wav',o,SR,subtype='PCM_16');json.dump(caps,open(R+'/film/story-talk.json','w'));print(caps,'peak',p.round(2))
v=on>0;print('voice over music dB',round(20*np.log10(np.sqrt(((out*1.35)[v]**2).mean()/((m*(duck*fade)[:,None]*.82)[v]**2).mean())),1))
