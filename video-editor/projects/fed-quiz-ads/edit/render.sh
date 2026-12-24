#!/usr/bin/env bash
# usage: edit/render.sh fers|mra|sick   build -> render -> voice-only mix (-14 LUFS, silent end-card tail) -> bold frame-0 title + B&W open -> riser -> phone copy
set -euo pipefail
A=$1; cd "$(dirname "$0")"; T=../../../tools; W=../work/$A
python3 build_hf.py $A > /dev/null
(cd hf_$A && npx --yes hyperframes@0.9.86 render --sdr -o ../$W/render.mp4 > ../$W/render.log 2>&1)
I=$(ffmpeg -hide_banner -i $W/vo.wav -af "aformat=channel_layouts=stereo,ebur128" -f null - 2>&1 | awk '/^ +I:/{v=$2} END{print v}')
G=$(python3 -c "print(round(-13.2-($I),2))")
ffmpeg -v error -y -i $W/render.mp4 -i $W/vo.wav -map 0:v -map 1:a -c:v libx264 -crf 18 -preset slow -g 30 -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
  -af "aformat=channel_layouts=stereo,adeclick,volume=${G}dB,alimiter=limit=0.84:level=false,apad" -c:a aac -b:a 192k -shortest -movflags +faststart $W/mixed.mp4
Y=1330; [ "$A" = mra ] && Y=1480
python3 $T/title_card.py $W/mixed.mp4 $W/titled.mp4 "$(cat $W/title.txt)" --y $Y
python3 $T/opening_riser.py $W/titled.mp4 $W/final.mp4
ffmpeg -v error -y -i $W/final.mp4 -vf scale=720:-2 -c:v libx264 -crf 23 -preset fast -c:a aac -b:a 128k -movflags +faststart $W/final_phone.mp4
rm -f $W/mixed.mp4 $W/titled.mp4
echo "DONE $A $(ffmpeg -hide_banner -i $W/final.mp4 -af ebur128 -f null - 2>&1 | awk '/^ +I:/{v=$2} END{print v}') LUFS"
