# $2M Overlay — 4 angles (overlay + explain), 2026-12-05

Hakeem's brief: 4 angles from his script, 1–2 min, all different lengths; one with captions only, the rest with
graphics; 2 built for hook/retention, 2 controversial.

Footage (Drive, `$2M Overlay*`): `src` = the other creator's handwritten "$2M lasts forever" math (4% rule, 7%/yr,
ends at $4.85M); `t1` = walk-in, "absolutely not legit / grinds my gears", "simple math discredits the market";
`t2` = silent reaction (arms crossed) under the overlay card; `t3` = the +100% / −100% rebuttal, sequence of returns,
withdrawing in up vs down years. CTA borrowed from the TSP recording ("Comment the word plan and I'll reach out to
you personally. Let's talk.", same cap and jacket).

| Variant | Angle | Focus | Length | Text |
|---|---|---|---|---|
| v1 | The Average Lie — cold open on the +100/−100 puzzle | hook/retention | 67.0 s | captions only |
| v2 | Result First — opens on their $4.85M payoff, hard cut to "not legit" | hook/retention | 84.3 s | graphics |
| v3 | Not Legit — walk-in rant, then their assumptions one by one | controversial | 105.7 s | graphics |
| v4 | Simple Math Lies — "simple math discredits the market", full clip with red flags | controversial | 114.8 s | graphics |

Graphics (v2–v4): headline band (claims / red flags timed to the clip), "The Average Trap" ($100K → +100% → −100%,
average 0%, balance $0), "Same 7% average, different order" (their 7%/yr line → $4.85M vs the same 30 returns with
the rough years first → $0 at year 24; $2M, $80K/yr rising 3%), up-year/down-year cards, COMMENT PLAN glass card.

One-offs for this edit: t1 false start "See when people… when people do" → starts at "When people do"; the
duplicated "nor does it take into the" and "It would be lower" retakes use the complete copy.

Build: `python build_aroll.py vN` → `python build_hf.py vN` → `cd hf_vN && npx --yes hyperframes@0.9.86 render --sdr
-o ../../work/vN/render.mp4` → `./finish.sh vN` → `python make_transcripts.py`.
