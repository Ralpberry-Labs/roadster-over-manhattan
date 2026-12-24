#!/bin/zsh
# a line of vehicles on the plaza, for close looks: tools/lot.sh NAME 'js' ['js' ...]   helpers: lot([[kind,x,z,deg,seed,lights]..]) then v(x,y,z, tx,ty,tz, fov)
cd ${0:A:h}/..;n=$1;shift;J="";for q in $@;do [ -n "$J" ] && J="$J|||";J="$J(()=>{const O=[592,3150];window.lot??=(L=>{showcase(L.map(([k,x,z,a,s,on=0])=>[k,O[0]+x,.16,O[1]+z,a*Math.PI/180,1.1*s*7,on,1,s]));R.sunAt?.()});const v=(x,y,z,X,Y,Z,f=36,o={})=>shot([O[0]+x,y+.16,O[1]+z],[O[0]+X,Y+.16,O[1]+Z],f,{samples:16,exp:.42,...o});$q})()";done
node tools/shot.mjs $n "$J" ${W:-1600} ${H:-900} 2>&1 | grep -v "404\|life\|sim\|field\|city\|sky \| ret 0 " | cut -c1-900
${PYTHON:-python3} - $n $# ${C:-2} <<'P'
import cv2,numpy as np,sys
n,k,c=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);a=[cv2.imread(f'shots/{n}{i if k>1 else ""}.jpg') for i in range(k)];h,w=a[0].shape[:2];a+=[np.zeros_like(a[0])]*(-k%c);cv2.imwrite(f'shots/{n}_all.jpg',np.vstack([np.hstack(a[i:i+c]) for i in range(0,len(a),c)]))
P
