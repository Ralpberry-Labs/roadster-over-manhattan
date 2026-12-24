#!/bin/zsh
# facade close-ups: tools/walls.sh NAME 'wall(3,0,{d:16})' 'wall(0,2)' ...   (W H C = size, columns)
cd ${0:A:h}/..;n=$1;shift;J="";H0=$(grep -v '^//' tools/walls.js|tr '\n' ' ');k=0;for q in $@;do [ -n "$J" ] && J="$J|||";[ $k = 0 ] && J="(()=>{$H0;return $q})()" || J="$J$q";k=1;done
node tools/shot.mjs $n "$J" ${W:-1280} ${H:-800} 2>&1 | grep -v "404\|life\|sim\|field\|city\|sky " | cut -c1-900
${PYTHON:-python3} - $n $# ${C:-2} <<'P'
import cv2,numpy as np,sys
n,k,c=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);a=[cv2.imread(f'shots/{n}{i if k>1 else ""}.jpg') for i in range(k)];h,w=a[0].shape[:2];a+=[np.zeros_like(a[0])]*(-k%c);cv2.imwrite(f'shots/{n}_all.jpg',np.vstack([np.hstack(a[i:i+c]) for i in range(0,len(a),c)]))
P
