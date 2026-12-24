#!/bin/zsh
# mouths while talking: tools/mouth.sh NAME az 'jaw,purse,spread' ...   → for each setting Elon, then Jensen
cd ${0:A:h}/..;n=$1;a=$2;shift 2;J=""
for q in $@;do v=(${(s:,:)q});for w in 0 1;do [ -n "$J" ] && J="$J|||";J="$J(()=>{hero.faceE=hero.faceJ={jaw:$v[1],purse:$v[2],spread:$v[3]};const h=hero.list[$w].E,e=[0,1,2].map(i=>h.O[i]+(h.ec[0][i]+h.ec[1][i])/2),u=h.HG.map(r=>r[1]),f=h.HG.map(r=>r[2]),c=e.map((v,i)=>v+u[i]*${UP:--.040}+f[i]*.01);R.casc[0]=1.7;return car($a,${EL:-4},${D:-.95},{look:c,fov:${FOV:-13},time:${T:-3.4},samples:${S:-24},exp:${X:-.36},ap:.0004,focus:${D:-.95}-.06})})()";done;done
node tools/shot.mjs $n "$J" ${W:-640} ${H:-760}
