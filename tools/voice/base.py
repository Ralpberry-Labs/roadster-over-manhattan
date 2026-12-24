# Step 1: the two base voices, blended from stock Kokoro voices. python base.py KOKORO_DIR
import sys,os,glob,numpy as np,mlx.core as mx
from mlx_audio.tts.utils import load_model
from mlx_audio.audio_io import write
from talk import REF,BLEND
D=sys.argv[1];os.makedirs('ref',exist_ok=True);M=load_model('mlx-community/Kokoro-82M-bf16')
for k,(mix,sp) in BLEND.items():
    v=sum(w*mx.load(f'{D}/voices/{n}.safetensors')['voice'] for n,w in mix);f=f'{D}/voices' and os.path.abspath(f'ref/{k}.safetensors');mx.save_safetensors(f,{'voice':v})
    a=np.concatenate([np.array(r.audio).reshape(-1) for r in M.generate(REF[k].replace('...',','),voice=f,speed=sp,lang_code='a')]);write(f'ref/{k}.wav',a,24000);print(k,round(len(a)/24000,1),flush=True)
