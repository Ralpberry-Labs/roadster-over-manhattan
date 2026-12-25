# Reads script.txt. LINES: every spoken line with its number, who, how it follows, how to play it, the words on screen and the words for the speech model
import re,os
E,J='E','J';D=os.path.dirname(os.path.abspath(__file__))
def read(f=D+'/script.txt'):
    P=[];cur=None
    for l in open(f,encoding='utf8'):
        l=l.strip()
        m=re.match(r'# (welcome|scene|sight|remark|video) (\S+) ?(\S*)$',l)
        if m:cur=dict(kind=m[1],id=m[2],at=m[3],L=[]);P.append(cur)
        elif re.match(r'[EJ] (quick|barge|beat) \|',l):a,how,t=[q.strip() for q in l.split('|')];w,g=a.split();cur['L'].append((w,g,how,t))
    return P
PIECES=read()
# on the screen there are no stage directions
shown=lambda t:re.sub(r'\s+',' ',re.sub(r'\[.*?\]\s*','',t)).strip()
# words in capitals carry the stress; the speech model gets them small, or it would spell them out
def spoken(how,t):
    # filler words run into the sentence, the way people really say them; every comma would be a pause
    for a,b in((r', like, ',' like '),(r', like ',' like '),(r'\blike, ','like '),(r'\bI mean, ','I mean '),(r', basically\b',' basically'),(r'\b(So|Well|Right|And|But), ',r'\1 '),(r', though\b',' though'),(r', actually\b',' actually')):t=re.sub(a,b,t)
    t=re.sub(r"\b([A-Z][A-Z']+[A-Z])\b(?!\.)",lambda m:m[1] if m[1] in('CEO',) else '[emphasis] '+m[1].lower(),t);t=re.sub(r'\bCEO\b','C E O',t);t=re.sub(r'(\[emphasis\]) i\'m',r"\1 I'm",t);t=re.sub(r'(^|[.!?] |\] )(\[emphasis\] )([a-z])',lambda m:m[1]+m[2]+m[3].upper(),t);return f'[{how}] {t}'
KEY={'welcome':'w','scene':'s','sight':'p','remark':'r','video':'v'}
LINES=[];n={}
for p in PIECES:
    k=KEY[p['kind']];i=n[k]=n.get(k,-1)+1;p['key']=f'{k}{i:02d}'
    for j,(w,g,how,t) in enumerate(p['L']):LINES.append((f"{p['key']}_{j}",w,g,how,shown(t),spoken(how,t)))
if __name__=='__main__':
    from collections import Counter
    print(len(PIECES),'pieces',dict(Counter(p['kind'] for p in PIECES)),len(LINES),'lines',sum(len(l[4].split()) for l in LINES),'words',Counter(l[1] for l in LINES));print(Counter(p['at'] for p in PIECES if p['kind'] in('sight','remark')))
    for l in LINES[:9]+LINES[60:66]+LINES[-5:]:print(l)
