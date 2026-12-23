#!/usr/bin/env bash
# render -> silent stereo track -> 3 s riser -> black-and-white open (title baked in) -> phone copy. No music (house default).
set -euo pipefail
cd "$(dirname "$0")"; T=../../tools; W=work; mkdir -p $W
python3 build.py > /dev/null
(cd hf && npx --yes hyperframes@0.9.86 render --sdr -o ../$W/render.mp4 > ../$W/render.log 2>&1)
ffmpeg -v error -y -i $W/render.mp4 -f lavfi -i anullsrc=r=48000:cl=stereo -map 0:v -map 1:a -c:v libx264 -crf 18 -preset slow -g 30 -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 192k -shortest -movflags +faststart $W/silent.mp4
python3 $T/opening_riser.py $W/silent.mp4 $W/riser.mp4
python3 $T/bw_open.py $W/riser.mp4 $W/final.mp4
ffmpeg -v error -y -i $W/final.mp4 -vf scale=720:-2 -c:v libx264 -crf 23 -preset fast -c:a aac -b:a 128k -movflags +faststart $W/final_phone.mp4
rm -f $W/silent.mp4 $W/riser.mp4; echo DONE
