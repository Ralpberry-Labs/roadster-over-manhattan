# every frame of a shot: brightness jumps, frozen or odd frames, and pixels that flash for one frame. python3 -P tools/flicker.py film/x.mp4 …
import sys,subprocess,numpy as np
W,H=1280,720
for f in sys.argv[1:]:
    p=subprocess.Popen(['ffmpeg','-v','error','-i',f,'-vf',f'scale={W}:{H}:flags=neighbor','-f','rawvideo','-pix_fmt','gray','-'],stdout=subprocess.PIPE);F=[];m=[];df=[];fl=[];n=0
    while True:
        b=p.stdout.read(W*H)
        if len(b)<W*H:break
        a=np.frombuffer(b,np.uint8).reshape(H,W).astype(np.int16);F.append(a);n+=1;m.append(a.mean())
        if len(F)>3:F.pop(0)
        if len(F)>1:df.append(np.abs(F[-1]-F[-2]).mean())
        if len(F)==3:
            x,y,z=F;s=np.abs(x-z)<14;k=s&(np.minimum(np.abs(y-x),np.abs(y-z))>70);fl.append(int(k.sum()))
    m=np.array(m);df=np.array(df);r=df[1:-1]/np.maximum(.05,(df[:-2]+df[2:])/2)
    print(f"{f.split('/')[-1]:14s} frames {n:3d} brightness {m.min():.0f}-{m.max():.0f} max step {np.abs(np.diff(m)).max():.2f} | motion {df.min():.2f}-{df.max():.2f} worst spike x{r.max():.2f} @{int(r.argmax())+1} | flashing px median {int(np.median(fl))} max {max(fl)} @{int(np.argmax(fl))+1}")
