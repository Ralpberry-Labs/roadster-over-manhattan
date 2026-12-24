#!/bin/zsh
# sharp stills (no motion blur) of film moments: tools/still.sh NAME samples shot:time ...   -> shots/NAME0.jpg ...
cd ${0:A:h}/..;n=$1;s=${2:-12};shift;shift;J="";for q in $@;do [ -n "$J" ] && J="$J|||";J="${J}(()=>{film.S.find(q=>q.n==='${q%%:*}').shut=0;return F('${q%%:*}',${q##*:},{samples:$s})})()";done
node tools/shot.mjs $n "$J" ${W:-2560} ${H:-1440} 2>&1 | grep -v "404\|life\|sim\|field\|city\|sky " | cut -c1-700
