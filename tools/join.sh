#!/bin/sh
# joins the shots, adds the sound, writes the master and a copy small enough for a phone
set -e
cd "$(dirname "$0")/.."
: > film/list.txt
for s in liberty tower bridge soho arch elon jensen roofs flatiron empire chrysler square finale; do echo "file '$s.mp4'" >> film/list.txt; done
C="-colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv"
ffmpeg -v error -y -f concat -safe 0 -i film/list.txt -i film/mix-talk.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p $C -c:a aac -b:a 256k -movflags +faststart -shortest film/uptown-and-straight-up.mp4 &
A=$!
ffmpeg -v error -y -f concat -safe 0 -i film/list.txt -i film/mix-talk.wav -map 0:v -map 1:a -vf scale=1920:1080:flags=lanczos -c:v libx264 -preset slow -b:v 2900k -maxrate 6000k -bufsize 9000k -pix_fmt yuv420p $C -c:a aac -b:a 160k -movflags +faststart -shortest film/uptown-and-straight-up-phone.mp4
wait $A
ls -la film/uptown-*.mp4
