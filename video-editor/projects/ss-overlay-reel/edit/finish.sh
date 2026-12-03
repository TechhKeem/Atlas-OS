#!/usr/bin/env bash
# Final: rendered picture + recording audio (vo.wav: his voice + the overlay clip), -14 LUFS, limiter, H.264 CRF 19, faststart.
set -euo pipefail
cd "$(dirname "$0")"
I=$(ffmpeg -hide_banner -i vo.wav -af "aformat=channel_layouts=stereo,ebur128" -f null - 2>&1 | awk '/^ +I:/{v=$2} END{print v}')
G=$(python3 -c "print(round(-13.2-($I),2))")
ffmpeg -v error -y -i render.mp4 -i vo.wav -map 0:v -map 1:a -c:v libx264 -crf 19 -preset slow -g 30 -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
  -af "aformat=channel_layouts=stereo,volume=${G}dB,alimiter=limit=0.84:level=false" -c:a aac -b:a 192k -shortest -movflags +faststart final.mp4
echo "voice $I LUFS, gain $G dB -> final.mp4"
