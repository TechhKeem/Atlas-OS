#!/usr/bin/env bash
# Final: render + voice only (vo.wav), -14 LUFS, limiter, CRF 19, faststart; plus a 720p phone copy.
set -euo pipefail
cd "$(dirname "$0")/../work"
I=$(ffmpeg -hide_banner -i vo.wav -af "aformat=channel_layouts=stereo,ebur128" -f null - 2>&1 | awk '/^ +I:/{v=$2} END{print v}')
G=$(python3 -c "print(round(-13.2-($I),2))")
ffmpeg -v error -y -i render.mp4 -i vo.wav -map 0:v -map 1:a -c:v libx264 -crf 19 -preset slow -g 30 -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
  -af "aformat=channel_layouts=stereo,adeclick,volume=${G}dB,alimiter=limit=0.84:level=false,apad" -c:a aac -b:a 192k -t $(ffprobe -v error -show_entries format=duration -of csv=p=0 render.mp4) -movflags +faststart final.mp4
ffmpeg -v error -y -i final.mp4 -vf scale=720:-2 -c:v libx264 -crf 25 -preset medium -c:a aac -b:a 128k -movflags +faststart final_phone.mp4
echo "voice $I LUFS, gain $G dB -> final.mp4"
