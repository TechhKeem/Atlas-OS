#!/usr/bin/env bash
# render.mp4 + his voice + quiet graphic sounds (no music) -> -14 LUFS, 3 s riser, black-and-white title open -> final.mp4
# Usage: finish.sh <work dir>
set -euo pipefail
T="$(cd "$(dirname "$0")/../../../tools" && pwd)"; S="$T/../../.claude/skills/media-use/audio/assets/sfx"; cd "$1"
in=(); f=""; m="[v]"; n=1
add(){ in+=(-i "$S/$1.mp3"); f+="[$n:a]aformat=sample_rates=48000:channel_layouts=mono,volume=$3,adelay=$2[s$n];"; m+="[s$n]"; n=$((n+1)); }
for t in 2300 8900 13600 21500 26350 28900 32900; do add whoosh-short $t 0.10; done
for t in 5320 6640 11200 14500 15680 25750 32450 33440; do add pop $t 0.14; done
add click 30450 0.30
ffmpeg -v error -y -i vo.wav "${in[@]}" -filter_complex "[0:a]apad=pad_dur=0.6[v];${f}${m}amix=inputs=$n:normalize=0:duration=first[o]" -map "[o]" mix.wav
I=$(ffmpeg -hide_banner -i mix.wav -af "aformat=channel_layouts=stereo,ebur128" -f null - 2>&1 | awk '/^ +I:/{v=$2} END{print v}')
G=$(python3 -c "print(round(-14.1-($I),2))")
ffmpeg -v error -y -i render.mp4 -i mix.wav -map 0:v -map 1:a -c:v copy -af "aformat=channel_layouts=stereo,volume=${G}dB,alimiter=limit=0.70:level=false" -c:a aac -b:a 192k -movflags +faststart muxed.mp4
python3 "$T/opening_riser.py" muxed.mp4 risen.mp4
python3 "$T/title_card.py" risen.mp4 final.mp4 "2 neighbors.|Same savings.|One ran *OUT*." --y 1275 --size 96 --hold 2.4
ffmpeg -hide_banner -i final.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "^ +(I|Peak):"
