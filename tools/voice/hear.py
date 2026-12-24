# Step 2: listen to every take with a speech recogniser and write down what it hears. python hear.py WHISPER_MODEL
import sys,os,json,glob,subprocess,numpy as np,mlx_whisper
W='takes/heard.json';H=json.load(open(W)) if os.path.exists(W) else {}
for f in sorted(glob.glob('takes/*.wav')):
    k=os.path.basename(f)[:-4]
    if k in H and H[k]['m']==os.path.getmtime(f):continue
    x=np.frombuffer(subprocess.run(['ffmpeg','-nostdin','-v','error','-i',f,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32)
    q=mlx_whisper.transcribe(x,path_or_hf_repo=sys.argv[1],language='en',condition_on_previous_text=False,word_timestamps=True,initial_prompt="Um, so, uh, it's, it's, um... you know,");sg=q['segments']
    H[k]=dict(m=os.path.getmtime(f),text=q['text'].strip(),lp=float(np.mean([s['avg_logprob'] for s in sg])) if sg else -9,d=len(x)/16000,w=[[round(float(w['start']),2),round(float(w['end']),2),w['word'].strip(),round(float(w['probability']),2)] for s in sg for w in s.get('words',[])])
json.dump(H,open(W,'w'));print(len(H),'takes heard')
