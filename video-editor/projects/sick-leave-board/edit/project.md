# Don't Burn Your Sick Leave (sample, 2026-12-27)
First made as a sample for Hakeem of the `demo-board-shorts` look (picked at random), no longer the version to post (see Office version). 42.9 s, no music.
- Picture and voice: "Unused Sick Leave" (Drive Voiceover Library). Closing line, voice only: "Raise Already Spent".
- Order: `build_cut.py` (CTA_GAIN=1.5) -> `build_hf.py` -> `hyperframes@0.9.86 render --sdr -o ../render.mp4` in `hf/` -> `finish.sh`.
- `board.html` holds the board pictures and camera moves; `raw/` needs sick.mp4 and raise.mp4.

## Office version (2026-12-27, `office/`)
Hakeem picked the office over plain white. Order: `matte.py` (RobustVideoMatting resnet50 onnx) on `../hf/assets/aroll.mp4` and on the
closing line from "Raise Already Spent" (30.4 to 34.8 s) -> `base.py` (him over the office, all his moves) -> `build.py` -> render -> `finish.sh`.
Approved by Hakeem 2026-12-27 ("This looks great"): rotation #19, cover in `projects/covers/`.
