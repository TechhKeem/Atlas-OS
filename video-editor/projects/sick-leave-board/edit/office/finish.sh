#!/usr/bin/env bash
# render.mp4 + his voice + quiet board sounds (no music) -> -14 LUFS, then the black-and-white title open -> final.mp4
set -euo pipefail
cd "$(dirname "$0")"
S=../../../../../.claude/skills/media-use/audio/assets/sfx
in=(); f=""; m="[v]"; n=1
add(){ in+=(-i "$S/$1.mp3"); f+="[$n:a]aformat=sample_rates=48000:channel_layouts=mono,volume=$3,adelay=$2[s$n];"; m+="[s$n]"; n=$((n+1)); }
for t in 3720 9520 13620 19000 20740 26660 29030 30890 34160 38500; do add whoosh-short $t 0.10; done
for t in 5750 23000 25700 33500 40400; do add pop $t 0.16; done
for t in 30120 39920; do add click $t 0.30; done
ffmpeg -v error -y -i ../vo.wav "${in[@]}" -filter_complex "[0:a]apad=pad_dur=0.5[v];${f}${m}amix=inputs=$n:normalize=0:duration=first[o]" -map "[o]" mix.wav
I=$(ffmpeg -hide_banner -i mix.wav -af "aformat=channel_layouts=stereo,ebur128" -f null - 2>&1 | awk '/^ +I:/{v=$2} END{print v}')
G=$(python3 -c "print(round(-13.4-($I),2))")
ffmpeg -v error -y -i render.mp4 -i mix.wav -map 0:v -map 1:a -c:v copy -af "aformat=channel_layouts=stereo,volume=${G}dB,alimiter=limit=0.84:level=false" -c:a aac -b:a 192k -movflags +faststart muxed.mp4
python3 ../../../../tools/title_card.py muxed.mp4 final.mp4 "Feds: don't burn|your *SICK* *LEAVE*" --y 1310 --size 84 --hold 3.0
ffmpeg -hide_banner -i final.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "^ +(I|Peak):"
