#!/bin/zsh
# quick looks: tools/pics.sh NAME 'x,y,z, tx,ty,tz, fov' ...   (S=samples W= H= C=columns O='extra js options, e.g. sun:sunAt(264,3.2),night:.5')
cd ${0:A:h}/..;n=$1;shift;J="";for q in $@;do [ -n "$J" ] && J="$J|||";J="$J(()=>{const a=[$q];hero.on=false;return shot(a.slice(0,3),a.slice(3,6),a[6]||50,{samples:${S:-10},exp:.42,${O:-}})})()";done
node tools/shot.mjs $n "$J" ${W:-1400} ${H:-900} 2>&1 | grep "FAIL\|ERR\|rror\|warn" | grep -v 404 | cut -c1-1800
${PYTHON:-python3} - $n $# ${C:-2} <<'P'
import cv2,numpy as np,sys
n,k,c=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);a=[cv2.imread(f'shots/{n}{i if k>1 else ""}.jpg') for i in range(k)];h,w=a[0].shape[:2];a+=[np.zeros_like(a[0])]*(-k%c);cv2.imwrite(f'shots/{n}_all.jpg',np.vstack([np.hstack(a[i:i+c]) for i in range(0,len(a),c)]))
P
