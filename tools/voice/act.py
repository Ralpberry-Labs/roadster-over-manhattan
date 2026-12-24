# Step 2: Fish S2 Pro acts every line in those base voices. python act.py FISH_DIR [takes] [line numbers]
import sys,os,time,numpy as np,mlx.core as mx
mx.set_cache_limit(256*1024*1024);mx.set_memory_limit(7*1024**3)
import mlx_speech
from mlx_speech.audio import write_wav
from talk import TALK,REF
os.makedirs('takes',exist_ok=True);m=mlx_speech.tts.load(sys.argv[1]);nt=int(sys.argv[2]) if len(sys.argv)>2 else 3;only=[int(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 else None
V={k:m.prepare_reference(f'ref/{k}.wav',reference_text=REF[k]) for k in REF}
for i,(w,_,_,how,t) in enumerate(TALK):
    if only and i not in only:continue
    for n in range(nt):
        f=f'takes/{i:02d}_{n}.wav'
        if os.path.exists(f):continue
        mx.random.seed(31*n+i);t0=time.time();r=m.generate(f'[{how}] {t}',reference_audio=V[w],max_new_tokens=700);a=np.asarray(r.waveform).reshape(-1);write_wav(f,a,sample_rate=r.sample_rate);mx.clear_cache();print(f,round(len(a)/r.sample_rate,1),'in',round(time.time()-t0,1),flush=True)
