---
name: fk-edit-overlay
description: Edit a Finance Keem "overlay" reel — Hakeem reacting to / explaining someone else's viral money video (overlay + explain), or his talking head with news headlines, screenshots and logos overlaid on what he says. Use when Hakeem says "overlay", "overlay + explain", drops a reaction/commentary recording, or asks for headlines/screenshots/logos over his video. Load fk-reel first for the house rules.
---

# Overlay edits — Hakeem's defaults

Read `fk-reel` (house rules, brand, CTA, compliance, delivery) first. This file is everything specific to overlays, so
an edit needs no extra direction. Anything Hakeem adds for one edit goes on top (see "Additional instructions" in fk-reel).

## What counts as an overlay reel

1. **Overlay + explain** (his best performers): another creator's viral clip plays as a floating card over his silent
   reaction, then he explains. Usually he records it already composited (card lower-left, his face upper-right, as in
   "SS Overlay"); sometimes he sends the source clip separately and I build the card.
2. **Talking head + overlays**: he talks to camera and I lay proof on top: news headlines, screenshots, a screen
   recording, company logos (e.g. "Trump Account Stock Gifts").

## What we have (reference edits)

| Edit | Build | What Hakeem said |
|---|---|---|
| Social Security 62 vs 70 (2026-12-01, 71.6 s) | `video-editor/projects/ss-overlay-reel/edit/build_hf.py` | Brief: bold fonts across the full width, don't cover the overlay or his face, illustrations retirees relate to |
| Trump Account Stock Gifts (2026-12-01, 71 s) | `video-editor/projects/stock-gifts-reel/edit/` (`plan.py`, `build_aroll.py`, `build_hf.py`, `finish.sh`) | Logos orbit behind him on "free stock gifts"; then: **remove the upward arrows**; **cut the 2nd time he says the same thing** |
| Content Examples "Overlay + Explain" 1–3 (his own top reels) | breakdown in `fk-reel/references/examples.md` | The formula: claim card over his reaction → turn line → explain with a proof visual → who it's for → CTA |

## Default edit (no direction needed) — Hakeem's spec, 2026-12-01

**Screen map (1080×1920)**
- **Overlay clip** (the other creator's video / screenshot / headline being reacted to): a rounded card in the
  **bottom-left or bottom-right** corner (~50–55 % width), on the side away from his face. If he recorded it already
  composited, keep his placement; if I build the card, put it bottom-left/right.
- **Graphics & illustrations: inside the middle 70 % of the screen** (x 162–918, y 288–1632). Never over his face or
  the overlay card. They can also be **full-screen graphics/animations** (cut away from his face) when that explains the
  point best.
- **Captions: bold, inside the middle 80 % of the width** (x 108–972): Outfit 800, white on a `#20252D` box, the key
  word in sage; 2–4 words per caption; they sit in a band clear of his face and the overlay card.
- Brand everywhere: Outfit (Deco; 800 for bold), sage `#5CA581` (the only green; no light sage, Hakeem 2026-12-07), charcoal `#20252D`, white.

**Cut**
- **Sharp cuts, minimal dead space between words**: squeeze every pause to ~0.15–0.25 s, hard cuts only, cut retakes,
  stutters and **the second copy of any line he says twice** (keep the first). Frame-accurate `select/aselect` pass
  (`stock-gifts-reel/edit/plan.py` + `build_aroll.py`).
- Keep the other creator's argument intact while it plays (tighten only its dead air).
- Length: what the content needs (usually 60–90 s); hit any target he names with content, not filler.

**Illustrations = explain exactly what's being said right now.**
- Each graphic appears on the line it explains and leaves when the point changes. Plain pictures a retiree recognises,
  animated on the spoken word: Social Security checks (one vs a stack), a break-even race between two claiming ages,
  hourglass + age calendar, mailbox, piggy bank, paycheck stub, house, a simple "$ in → $ out" flow.
- When a point is complex (math, comparisons, how an account works), go **full screen**: charcoal background, big
  Outfit 800 numbers, the steps building in time with his words; then cut back to him.
- No arrows/chart lines drawn over screenshots; label everything in plain words; only the top item of a stack shows text.

**Talking head + overlays** (headlines, screenshots, screen recordings, logos)
- Headline/screenshot = the overlay card bottom-left/right while he talks about it, or a full-screen card (charcoal
  bg, sage kicker, slow push) when it needs reading.
- Screen recordings: fit to height on a blurred, darkened copy of itself, sped to fit the line, a glass pill label,
  a ≥ 28 px source disclaimer.
- Company logos around him: white chips with brand marks (`stock-gifts-reel/edit/logos.js`) orbiting for 1.5 s on the
  line that names them, **behind him** via `npx hyperframes@0.9.86 remove-background` (install
  `onnxruntime-node@1.21.1 --onnxruntime-node-install-cuda=skip` once); no cut inside the cutout window.
- Punch-ins alternate 1.0/1.08 at cuts (origin 50 % 35 %); 4–6 big sage punch words per minute on money lines.

**Audio**: overlay + explain keeps the recording's own mix (his voice + the source clip); talking head = his voice
only. No music. −14 LUFS (`finish.sh`).

**Research step** (when he asks for videos to overlay): publish the picks page (Artifact "Overlay Picks") with a
**direct link to each actual video** (youtube.com/watch, youtube.com/shorts, tiktok.com/@user/video/…), never a search or
topic page. If only a news story exists, drop the pick or label it "article only".

## Checklist before delivering

- [ ] Snapshot every beat: overlay card bottom-left/right; graphics inside the middle 70 %; captions bold inside the
      middle 80 %; nothing over the card or his face; no overlapping text.
- [ ] Re-transcribe the cut: no dead air, no repeated lines, no clipped words.
- [ ] Duplicated statements cut (keep the first); no stray half-words at cuts.
- [ ] Numbers from someone else's clip carry "Hypothetical… Not financial advice."; credit the creator when the card
      doesn't already show their name.
- [ ] Proof lines current (years in business — see fk-reel).
- [ ] Flag compliance items (claiming age advice, product claims, third-party logos).

## Hakeem's notes (append new standing instructions here, dated)


- **2026-12-10 (standard):** bold brand title on the black-and-white cover (charcoal box, Outfit 800, sage keyword); cuts <= 0.2 s from the words.
- **2026-12-09:** black-and-white open: footage grey at frame 0, full colour by 0.02 s, title stays in brand
  colours (fk-reel hard rule 13; `tools/title_card.py` does it, else `tools/bw_open.py`).

- **2026-12-08:** opening title box on screen from frame 0, in his manual-post look (fk-reel hard rule 11,
  `tools/title_card.py`).

- 2026-12-01 — Remove upward chart arrows from overlays (stock gifts).
- 2026-12-01 — When a line is said twice, cut the second one.
- 2026-12-01 — Overlay reels: bold full-width text; never cover the overlay or his face; illustrations retirees relate to.
- 2026-12-01 — Overlay picks must link to the actual video, not a page of profiles.
- 2026-12-01 — Spec: overlay content bottom-left/right; sharp cuts, minimal dead space; graphics in the middle 70 %;
  bold captions in the middle 80 %; illustrations explain the current line and can be full-screen animations; on brand.
- 2026-12-15 — All text and graphics inside the centre 75% of the frame (x 135–945, y 240–1680; fk-reel hard rule 18):
  his note was that the top text sat too high. Never cover his face. No room? Split screen (graphic canvas in the top
  half, his face re-centred in the bottom half) or a full-screen canvas for the point, then cut back to him.
