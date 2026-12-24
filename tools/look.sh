#!/bin/zsh
# contact sheet of the film: tools/look.sh NAME [samples] [shot:time ...]
cd ${0:A:h}/..;n=$1;s=${2:-6};shift;shift;J="";for q in $@;do [ -n "$J" ] && J="$J|||";J="${J}F('${q%%:*}',${q##*:},{samples:$s})";done
node tools/shot.mjs $n "$J" ${W:-1600} ${H:-900} 2>&1 | grep -i "err\|shader" | grep -v 404 | cut -c1-600
${PYTHON:-python3} - $n $# ${C:-2} <<'P'
import cv2,numpy as np,sys
n,k,c=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);a=[cv2.imread(f'shots/{n}{i}.jpg') for i in range(k)];h,w=a[0].shape[:2];a+=[np.zeros_like(a[0])]*(-k%c);cv2.imwrite(f'shots/{n}_all.jpg',np.vstack([np.hstack(a[i:i+c]) for i in range(0,len(a),c)]))
P
