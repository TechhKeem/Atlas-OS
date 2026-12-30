#!/usr/bin/env bash
# Re-downloads the curated motion clips (tablet tier) from the converted CMU set.
set -e; cd "$(dirname "$0")/../assets/motion"
B=https://huggingface.co/datasets/codepawl/cmu-mocap-glb/resolve/main
fetch(){ [ -s "$1.glb" ] || curl -sfL --retry 3 "$B/mobile/$1/$1.glb" -o "$1.glb" || echo "FAILED $1"; }
export -f fetch; export B
tail -n +2 clips.tsv | cut -f1 | xargs -P 4 -I{} bash -c 'fetch "{}"'
