#!/bin/zsh
# chest-up views of both men: tools/body.sh NAME [az ...]
cd ${0:A:h}/..;n=$1;shift;A=(${@:-20});J=""
for a in $A;do for w in 0 1;do [ -n "$J" ] && J="$J|||";J="$J(()=>{const h=hero.list[$w].E,c=h.c.slice();c[1]-=${DY:-.17};R.casc[0]=1.7;return car($a,${EL:-8},${D:-1.35},{look:c,fov:${FOV:-30},time:${T:-3.4},samples:${S:-24},exp:${X:-.36},ap:.0010,focus:${D:-1.35}-.08})})()";done;done
node tools/shot.mjs $n "$J" ${W:-1100} ${H:-1300}
