#!/usr/bin/env bash
# render -> voice-only mix at -14 LUFS -> frame-0 bold title + black-and-white open -> opening riser -> phone copy
set -uo pipefail
cd "$(dirname "$0")/../work"
T="$(cd ../../../tools && pwd)"
declare -A TITLE=([401k]="Your 401(k) *Just*|Changed" [number]="Your Retirement Number|Isn't a *Guess*")
for r in ${ONLY:-401k number}; do
  (cd $r/hf && npx --yes hyperframes@0.9.86 render --sdr -o ../render.mp4 > ../render.log 2>&1) || { echo "RENDER FAIL $r"; continue; }
  cd $r
  I=$(ffmpeg -hide_banner -i vo.wav -af "aformat=channel_layouts=stereo,ebur128" -f null - 2>&1 | awk '/^ +I:/{v=$2} END{print v}')
  G=$(python3 -c "print(round(-13.2-($I),2))")
  ffmpeg -v error -y -i render.mp4 -i vo.wav -map 0:v -map 1:a -c:v libx264 -crf 18 -preset slow -g 30 -pix_fmt yuv420p \
    -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
    -af "aformat=channel_layouts=stereo,volume=${G}dB,alimiter=limit=0.84:level=false" -c:a aac -b:a 192k -shortest -movflags +faststart mixed.mp4
  python3 $T/title_card.py mixed.mp4 titled.mp4 "${TITLE[$r]}" > title.log 2>&1 || echo "TITLE FAIL $r"
  python3 $T/opening_riser.py titled.mp4 final.mp4 > riser.log 2>&1 || echo "RISER FAIL $r"
  ffmpeg -v error -y -i final.mp4 -vf scale=720:-2 -c:v libx264 -crf 23 -preset fast -c:a aac -b:a 128k -movflags +faststart final_phone.mp4
  rm -f mixed.mp4 titled.mp4
  echo "DONE $r $(ffmpeg -hide_banner -i final.mp4 -af ebur128 -f null - 2>&1 | awk '/^ +I:/{v=$2} END{print v}') LUFS"
  cd ..
done
echo ALLDONE
