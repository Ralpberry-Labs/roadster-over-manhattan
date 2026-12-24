#!/bin/zsh
# people set down by hand on the plaza, for close looks: tools/crowd.sh NAME 'js' ...   helpers: p(body,clip,x,z,deg,seed,phase[,clipB,phaseB,blend]) then v(x,y,z, tx,ty,tz, fov)
cd ${0:A:h}/..;n=$1;shift;J="";for q in $@;do [ -n "$J" ] && J="$J|||";J="$J(()=>{const O=[592,3150];hero.on=false;const N=[];const p=(...a)=>N.push(a);const v=(x,y,z,X,Y,Z,f=36,o={})=>{R.crowd=()=>{for(const[b,c,x,z,a,s,ph,cb=0,pb=0,bl=0]of N)putFolk(b,O[0]+x,.16,O[1]+z,a*Math.PI/180,ph,c,pb,cb,bl,1,s)};return shot([O[0]+x,y+.16,O[1]+z],[O[0]+X,Y+.16,O[1]+Z],f,{samples:16,exp:.42,...o})};$q})()";done
node tools/shot.mjs $n "$J" ${W:-1600} ${H:-900} 2>&1 | grep -v "404\|life\|sim\|field\|city\|sky \| ret 0 " | cut -c1-1500
${PYTHON:-python3} - $n $# ${C:-2} <<'P'
import cv2,numpy as np,sys
n,k,c=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);a=[cv2.imread(f'shots/{n}{i if k>1 else ""}.jpg') for i in range(k)];h,w=a[0].shape[:2];a+=[np.zeros_like(a[0])]*(-k%c);cv2.imwrite(f'shots/{n}_all.jpg',np.vstack([np.hstack(a[i:i+c]) for i in range(0,len(a),c)]))
P
