#!/bin/zsh
# sharp stills side by side: tools/sheet.sh NAME samples shot:time ...  -> shots/NAME_all.jpg
cd ${0:A:h}/..;W=${W:-1600} H=${H:-900} tools/still.sh $@ | grep -v " ret 0 ";n=$1;shift;shift
${PYTHON:-python3} - $n $# ${C:-2} <<'P'
import cv2,numpy as np,sys
n,k,c=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);a=[cv2.imread(f'shots/{n}{i if k>1 else ""}.jpg') for i in range(k)];h,w=a[0].shape[:2];a+=[np.zeros_like(a[0])]*(-k%c);cv2.imwrite(f'shots/{n}_all.jpg',np.vstack([np.hstack(a[i:i+c]) for i in range(0,len(a),c)]))
P
