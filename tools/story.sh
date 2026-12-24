#!/bin/zsh
# renders the story cut one take at a time, a fresh browser for each; a take stopped by the memory cut-off waits and starts again
cd ${0:A:h}/..;for s in m1 m2 m3 m4 m5 m6 m7 m8;do for k in 1 2 3 4 5 6;do [ -f film/$s.mp4 ] && break;until [ $(memory_pressure -Q | grep -o '[0-9]*%' | tr -d %) -gt 45 ];do sleep 15;done;STORY=1 node tools/film.mjs $s ${W:-1920} ${H:-1080} ${N:-20} 30 2>&1 | grep -v "^$" | tail -2 | cut -c1-160;sleep 4;done;done
