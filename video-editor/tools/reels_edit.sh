#!/bin/bash
# reels_edit.sh STYLE [STYLE ...]: put reviewed styles from the reels-edit pack into ~/.claude/skills for this session.
# Downloads one fixed version (the one reviewed on 2026-12-27) and stops if it gets anything else.
# See .claude/skills/reels-edit/SKILL.md for which styles suit Hakeem's reels.
set -euo pipefail
PIN=811b5a5f43951c24a4f239558e2873c4a65cebf4
SRC="$HOME/.cache/reels-edit/src"; VENV="$HOME/.cache/reels-edit/venv"; DEST="${CLAUDE_SKILLS_DIR:-$HOME/.claude/skills}"
[ $# -gt 0 ] || { echo "usage: reels_edit.sh STYLE [STYLE ...]   (names: .claude/skills/reels-edit/styles/)"; exit 1; }
for s in "$@"; do case "$s" in -*) echo "style names only, no options: $s"; exit 1;; esac; done

[ -d "$SRC/.git" ] || git init -q "$SRC"
git -C "$SRC" cat-file -e "$PIN^{commit}" 2>/dev/null || git -C "$SRC" fetch -q --depth 1 https://github.com/ryansimmpson/reels-edit "$PIN"
git -C "$SRC" checkout -q --force "$PIN"
[ "$(git -C "$SRC" rev-parse HEAD)" = "$PIN" ] || { echo "not the reviewed version, stopping"; exit 1; }

# --skills-only: copy the files, and leave Eddy's own HyperFrames skills as they are
REELS_HOME="${REELS_HOME:-$HOME/reels}" CLAUDE_SKILLS_DIR="$DEST" bash "$SRC/install.sh" --skills-only "$@"
# "cp -c" exists only on a Mac
if [ "$(uname)" != Darwin ]; then
  for d in "$DEST"/*/; do
    [ -e "$d/.installed-by-reels-edit" ] || continue
    { grep -rl --include='*.py' '"-Rc"' "$d" || true; } | while IFS= read -r f; do sed -i 's/"-Rc"/"-R"/g' "$f"; done
  done
fi
if ! "$VENV/bin/python" -c "import cv2, mediapipe, faster_whisper" 2>/dev/null; then
  uv venv -q --clear --python 3.11 "$VENV"
  uv pip install -q --python "$VENV/bin/python" -r "$SRC/requirements.txt"
fi
echo "ready. Python: $VENV/bin/python"
