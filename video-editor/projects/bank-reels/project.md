# Bank reels (2026-12-10): three talking heads cut from the Voiceover Bank

Hakeem: "create me 3 new reels that I can post today." Built on my own from his to-camera line bank
(`video-editor/vo-library/bank-lines.tsv`), so his face is the backbone and no library b-roll is used.

| Reel | Title (frame 0) | Lines | CTA splice |
|---|---|---|---|
| `moms` | Most Moms Forget / This One Thing | HOOK-10 MOM-02 MOM-03 MOM-04 STEP-10..13 MOM-05 HELP-04 CLOSE-07 | retiring-traditional-advice 98.7-100.2 |
| `paycheck` | Your Balance Is Not / a Paycheck | HOOK-06 TRUTH-01 TRUTH-02 TRUTH-05 TRUTH-03 TRUTH-07 STEP-08 STEP-07 STEP-06 STEP-09 HELP-02 CLOSE-02 | tsp-question-chain 91.7-93.0 |
| `steps` | 3 Steps Before / You Retire | HOOK-08 AUTH-02 AUTH-03 STEP-01..04 TRUTH-08 AUTH-06 CLOSE-04 | bulletproof 156.3-158.6 |

- Camera moves per fk-edit-talking-head: open zoom 1.00->1.10 + riser, reflective push snapping out on the realization
  (moms MOM-02/03 -> MOM-04; paycheck TRUTH-05/03 -> TRUTH-07; steps STEP-04 -> TRUTH-08), closer hard cuts (1.20/1.06)
  through the final explanation. Zoom origin 50% 66% (the plan-steps bank is framed lower; keeps the chin above captions).
- CTA voice comes from VO-only script recordings (level-matched ~-14 dB); picture = blurred freeze under the
  COMMENT / PLAN glass card.
- Captions: bold caps below the chin (top band during the 3 s title). Punch words, step labels, disclaimers: top band.
- Build: `python spans.py; python extract.py; python build.py <reel>; ./render_all.sh` (render, -14 LUFS voice mix,
  `tools/title_card.py` title + B&W open, `tools/opening_riser.py`, phone copy). Finals: `<reel>/final.mp4` (gitignored).

## v2 (2026-12-10, Hakeem's edits, now standard)
- **Bold title**: frame 0 is black and white, the title stays in colour: Outfit 800 in a charcoal box, one `*keyword*` in sage
  (`tools/title_card.js` default style; `TITLE_STYLE=light` = old look).
- **Tight cuts**: `tighten.py` trims every piece to 0.2 s before the first and after the last word, measured on the speech
  energy (not the transcript), and splits pauses over 0.4 s. Order: `spans.py` -> STEP-02 override -> `tighten.py` -> `extract.py`.
- **Voiceover first**: `moms` and `paycheck` are now voiceover + b-roll (`vo=True` in spec.py: bank audio only, picture =
  `shots`, fetched by `fetch_broll.py` into work/broll/). `steps` stays a talking head.
- **Graphics**: `gfx.py` holds the FK animated graphics (stack cards, TERM -> PERMANENT, saving vs planning bars, 360-paycheck
  counter, balance vs monthly income, market/protected split, paycheck vs balance chart; for talking heads: top-band chips,
  200+ counter, "UNDERSTOOD beats HOPE"). In voiceover mode the b-roll is blurred and dimmed behind a graphic.
- HEIC photos can't be decoded here (no HEIF codec), so IMG_2399 and IMG_0524 were skipped.
