# Remakes: "Your 401(k) Just Changed" + "Your Retirement Number Isn't a Guess" (2026-12-11)

Hakeem's own takes of two reference formats (Drive Reference folder: "401K Mess up", "Your retirement number"). Scripts:
`scripts.md` / `teleprompter-*.txt`. Raw: Drive Raw Footage "401k mess up" `1W6kHIEDdJ1JHPQZhykGjXBfNbn2sH_Ch`,
"Your retirement number" `1pT3vAoQa1OnWXuEmAQ5oDYugsCKTBN42` (downloaded to `raw/`, gitignored).

## Pipeline (edit/)
1. `plan.py` line takes (source times), camera tag, layout (`full` talking head / `cut` cut-out set), title, fixes, punch, disclaimers.
2. `cut.py <reel>` energy-based cuts (<= 0.2 s from the words) -> `work/<reel>/aroll.mp4`, `vo.wav`, `words.json`, `lines.json`.
3. `matte.py <reel>` MODNet person matte (onnx, Xenova/modnet, Apache-2.0; ~12 fps CPU) on the `cut` lines.
4. `base.py <reel>` "green screen" look without a green screen: Hakeem cut out at 60 % scale, bottom centre, soft shadow and
   feathered sides, on a charcoal set (sage glow, faint grid); the top half carries the cards.
5. `build_hf.py <reel>` HyperFrames: evidence / math cards (`cards.py`), bold captions (top band during the title, under the
   card on cut-out lines, below the chin on full lines), punch words, top-band chips, disclaimers, COMMENT / PLAN card.
6. `finish.sh` render -> voice -14 LUFS -> bold title + black-and-white open -> riser -> phone copy.

## Takes / accuracy notes
- 401(k): "It follows a six-step process" (script: "If they follow"); "the expense ratio" heard as "the suspense ratio"
  (captioned EXPENSE). Facts checked against the DOL release of 2026-12-08 (optional safe harbor, prudence only, effective
  Feb 2027). Cards recreate the evidence in FK style (no screenshots of the other creator).
- Number: dropped the "Is it 6,000, 8,000" aside, the restarts ("a common starter point yearly… dang") and the first CTA
  take; "the calmest retirees" captioned as said (whisper heard "common"). Gap math is hypothetical (disclaimer on screen);
  "income they can count on" carries the claims-paying line.
