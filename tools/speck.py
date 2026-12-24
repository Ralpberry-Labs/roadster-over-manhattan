# finds stray single pixels: python3 -P tools/speck.py img…
import sys,subprocess,numpy as np
for f in sys.argv[1:]:
    w,h=map(int,subprocess.check_output(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=width,height','-of','csv=p=0',f]).decode().strip().split(',')[:2])
    a=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',f,'-frames:v','1','-f','rawvideo','-pix_fmt','gray','-']),np.uint8).reshape(h,w).astype(np.int16)
    n=np.stack([np.roll(np.roll(a,y,0),x,1) for y in(-2,0,2) for x in(-2,0,2) if x or y]);hi,lo=n.max(0),n.min(0)
    b=(a-hi>70);d=(lo-a>70);b[:3]=b[-3:]=d[:3]=d[-3:]=0
    p=np.argwhere(b|d);rows=np.bincount(p[:,0],minlength=h) if len(p) else np.zeros(h,int)
    print(f.split('/')[-1],'bright',int(b.sum()),'dark',int(d.sum()),'worst row',int(rows.argmax()),int(rows.max()),[tuple(map(int,q[::-1])) for q in p[:: max(1,len(p)//4)][:4]])
