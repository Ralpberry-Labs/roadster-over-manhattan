#!/bin/zsh
# close-ups of both heads: tools/face.sh NAME [az ...]   (angle around the head, 0 = straight ahead)
cd ${0:A:h}/..;n=$1;shift;A=(${@:-20});J=""
for a in $A;do for w in 0 1;do [ -n "$J" ] && J="$J|||";J="$J(()=>{const h=hero.list[$w].E,c=h.c;R.casc[0]=1.7;return car($a,${EL:-4},${D:-.95},{look:c,fov:${FOV:-26},time:${T:-3.4},samples:${S:-24},exp:${X:-.36},ap:.0012,focus:${D:-.95}-.08})})()";done;done
node tools/shot.mjs $n "$J" ${W:-1100} ${H:-1300}
