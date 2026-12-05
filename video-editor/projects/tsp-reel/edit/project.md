# TSP (2026-12-05) — two reels from one recording

Raw: Drive Raw Footage / "TSP" (`1F83CWeDgAv5iqsKue3gX0dtUiZ-sR7vy`), 2:24 car selfie, 1080x1920 HEVC SDR.

## Hakeem's brief
1. Talking head with the illustrations he likes (the SS-overlay style: simple, relatable drawings in FK colours).
2. Strip the audio from the edited talking head and make a voiceover + b-roll version from his B Roll.
- Use the new B Roll + Authority that fits the tone/topic.
- Captions toward the bottom third; if an illustration is in the way, remove the caption for that duration.

## Cut (`plan.py`, 66.97 s)
Best take of each line by source time; dropped the retakes ("here's what no one's telling you" x3, "market drops 30%" x2,
the whole DMV/GS-12 paragraph x2 (kept the cleaner 2nd), "first pension covers" x2, "decades serving" x2, the
"DM me the word federal/plan" CTA takes; kept "Comment the word plan and I'll reach out to you personally. Let's talk").
Whisper hears "FERS pension" as "first pension"; captions say FERS (flag to Hakeem).

## Talking head (`edit/`)
Hook title "FEDS: what no one tells you about your TSP" above his cap. Five illustrations in a lower-third panel
(captions removed while they're up): career checklist, TSP $500K -> $350K (-30%, hypothetical disclaimer),
G/F/C/S/I fund tiles ("LAST 25+ YEARS?"), TSP portion -> "PAYCHECK FOR LIFE" checks (guarantee disclaimer),
expenses vs FERS + Social Security + THE GAP -> LIFETIME INCOME. Punch words: NOT PROTECTED, WINDOW CLOSED,
DON'T GAMBLE, DECADES SERVING, 5-10 YEARS OUT? (caption steps aside while one fires). CTA COMMENT / PLAN glass.

## Voiceover + b-roll (`vo-edit/`)
Same voice (edit/vo.wav), captions and illustration cards (graphics option 2: cards over b-roll; no punch words).
35 shots, each <= 2.5 s, each once, all muted: 28 from the 2026-12-05 B Roll upload + 7 Authority clips no earlier
reel used (8660, 8799, 0636, 5659, 73a3a05, 8802, 8740/8737). Shot list with the words each one matches: `vo-edit/shots.json`.

Run: `edit/plan.py` -> `edit/build_aroll.py` -> `edit/build_hf.py` (+ `--vo`) -> `vo-edit/prep_broll.py` ->
`hyperframes render --sdr` in each hf/ -> `finish.sh` in each.
