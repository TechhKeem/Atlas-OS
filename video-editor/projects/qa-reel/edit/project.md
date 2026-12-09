# The Paycheck You Can't Outlive (voiceover + b-roll, 2026-12-09)

- Source: Drive "Q&A" (`1iIKe9lfmEa2XN5aICgsyOIvyjCB6VUhI`, now in Voiceover Library) → `raw/qa.mov` (80 s). Voice only.
- Cut (`cut.py`): 2nd take of "Absolutely nothing…irrelevant to you now", 2nd "The longer you live…", "without a grill" slip
  trimmed (reads "sleeping with no alarm"), "DM me the word pension" dropped (CTA = Comment PLAN). 39.6 s voice, reel 41.0 s.
- Picture (`plan.py`): 20 library clips, each ≤ 2.5 s, none from the last 25 reels (`tools/recent_broll.py`); 15 of them
  from the 2026-12-08 B Roll upload. Graphics option 1: three full-screen graphics (paycheck every month, market crash vs
  your check, age 80→100 / +240 checks).
- Text: frame-0 title "The Paycheck You / Can't Outlive" (`tools/title_card.py`), captions with charcoal box + sage keyword,
  punch words NO ALARM / NOTHING. / THE TRIP / YOU LIVE., CTA COMMENT / PLAN bold in glass.
- Compliance: "guaranteed paycheck" + "cannot outlive it" → insurer claims-paying disclaimer on G1 and the CTA card;
  chart "Illustration only"; G3 "Hypothetical example".
- Build: python cut.py → python prep.py → python build_hf.py → cd hf && npx --yes hyperframes@0.9.86 render --sdr -o ../../work/render.mp4
  → ./finish.sh → python ../../../tools/title_card.py ../work/final.mp4 … "The Paycheck You|Can't Outlive" → phone copy.
