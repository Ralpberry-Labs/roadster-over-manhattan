# Step 1: Fish S2 Pro acts every line in the two voices. python act.py FISH_DIR [first take] [last take] [line,line,...]
import sys,os,time,numpy as np,mlx.core as mx
mx.set_cache_limit(192*1024*1024);mx.set_memory_limit(7*1024**3)
import mlx_speech
from mlx_speech.audio import write_wav
from talk import LINES,REF,SAY
os.makedirs('takes',exist_ok=True);m=mlx_speech.tts.load(sys.argv[1]);a,b=(int(sys.argv[2]),int(sys.argv[3])) if len(sys.argv)>3 else (0,1);only=sys.argv[4].split(',') if len(sys.argv)>4 else None
V={k:m.prepare_reference(f'ref/{k}.wav',reference_text=REF[k]) for k in REF};T0=time.time();au=0
for n in range(a,b+1):
    for i,(id_,w,how,t) in enumerate(LINES):
        if only and id_ not in only:continue
        f=f'takes/{id_}_{n}.wav'
        if os.path.exists(f):continue
        mx.random.seed(7919*n+i*13+5);t0=time.time();r=m.generate(f'[{how}] {SAY.get(id_,t)}',reference_audio=V[w],max_new_tokens=520);x=np.asarray(r.waveform).reshape(-1);write_wav(f,x,sample_rate=r.sample_rate);mx.clear_cache();au+=len(x)/r.sample_rate;print(f'{f} {len(x)/r.sample_rate:.1f}s in {time.time()-t0:.1f}s | {au:.0f}s of speech in {time.time()-T0:.0f}s',flush=True)
print('DONE',flush=True)
