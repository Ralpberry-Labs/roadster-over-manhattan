#!/bin/zsh
# renders the story cut one take at a time, a fresh browser for each; a take stopped by the memory cut-off waits and starts again
cd ${0:A:h}/..;for s in m1 m2 m3 m4 m5 m6 m7 m8;do for k in 1 2 3 4 5 6;do [ -f film/$s.mp4 ] && break;until [ $(memory_pressure -Q | grep -o '[0-9]*%' | tr -d %) -gt 45 ];do sleep 15;done;STORY=${STORY:?set STORY to the sound prefix, e.g. .../launch/story} node tools/film.mjs $s ${W:-1920} ${H:-1080} ${N:-20} 30 2>&1 | grep -v "^$" | tail -2 | cut -c1-160;sleep 4;done;done
# all eight takes, one after the other, with the sound: a full copy and one small enough for a phone
for s in m1 m2 m3 m4 m5 m6 m7 m8;do [ -f film/$s.mp4 ] || { echo "$s is missing";exit 1; };echo "file '$s.mp4'";done > film/story.txt
C=(-colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv)
ffmpeg -nostdin -v error -y -f concat -safe 0 -i film/story.txt -i film/story.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p $C -c:a aac -b:a 256k -movflags +faststart -shortest film/story-full.mp4
ffmpeg -nostdin -v error -y -i film/story-full.mp4 -c:v libx264 -preset slow -b:v 2300k -maxrate 5000k -bufsize 8000k -pix_fmt yuv420p $C -c:a aac -b:a 160k -movflags +faststart film/story-phone.mp4
ls -la film/story-*.mp4
