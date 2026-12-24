#!/bin/zsh
# very close: tools/near.sh NAME az   → both men's eyes, then both mouths
cd ${0:A:h}/..;n=$1;a=${2:-20};J="";for part in eye mouth;do for w in 0 1;do [ -n "$J" ] && J="$J|||";J="$J(()=>{const h=hero.list[$w].E,e=[0,1,2].map(i=>h.O[i]+(h.ec[0][i]+h.ec[1][i])/2),u=h.HG.map(r=>r[1]),f=h.HG.map(r=>r[2]),k='$part'=='eye'?0:-.064,c=e.map((v,i)=>v+u[i]*k+f[i]*.01);R.casc[0]=1.7;return car($a,${EL:-4},${D:-.95},{look:c,fov:${FOV:-9.5},time:${T:-3.4},samples:${S:-24},exp:${X:-.36},ap:.0004,focus:${D:-.95}-.06})})()";done;done
node tools/shot.mjs $n "$J" ${W:-1000} ${H:-700}
