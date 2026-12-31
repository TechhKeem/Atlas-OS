---
name: fk-edit-talking-head
description: Edit a Finance Keem talking-head reel — Hakeem speaking to camera (selfie, car, home, studio) cut tight, with bold captions, punch words, glass number cards, proof inserts and a Comment PLAN CTA. Use when Hakeem sends a to-camera recording to edit (without an overlay clip), or asks for a talking head. Load fk-reel first for the house rules.
---

# Talking-head edits — Hakeem's defaults

Read `fk-reel` first. This is the default for to-camera recordings; extra instructions for one edit go on top. If he
asks for headlines/logos/screenshots over it, also follow the "talking head + overlays" part of `fk-edit-overlay`.

## What we have (reference edits)

| Edit | Build | What Hakeem said |
|---|---|---|
| Same $1 Million v3 (2026-11-28, 75 s) | `video-editor/projects/same-million-reel/edit3/` | His face as the backbone, own animations for the money moments, inserts cut on his words |
| Bold style (2026-11-30) | `video-editor/projects/style-lab/mock.py` | Chose **captions style A** (punch words) and **bold in glass** CTA; **when the big card is up, captions go to the lower third**; **never cover his face** |
| Trump Account Stock Gifts (2026-12-01) | `video-editor/projects/stock-gifts-reel/edit/` | Asked questions first; target 1:20–1:30; cut duplicated lines (keep the first) |
| Coworker Retiring, Rewards Program, Funnel Intro (Nov) | `coworker-retiring/`, `rewards-program/`, `apple-style/` | Earlier styles (header band, bright fast cuts, Apple-style); before the bold style became the default |

## Default edit (no direction needed)

**Cut**
- Best take of each line; drop retakes, false starts, off-camera interruptions, and **the second copy of any line he
  says twice**. Pauses squeezed to ≤ 0.4 s; cut points snapped to whole frames; one `select/aselect` pass so picture and
  voice can't drift (`stock-gifts-reel/edit/plan.py` + `build_aroll.py`). Check the first and last words survived.
- End on his last line, cut before he reaches for the phone.
- **Camera moves (Hakeem's brand edits, 2026-12-09)**: storytelling reels get all three; educational/CTA reels too
  wherever a beat fits. Scale the footage layer only (title box, captions, cards stay put), transform-origin on his
  face (~50 % 35 %); his face never leaves frame.
  1. **Opening 0–3 s: slow zoom in** 1.00 → 1.10 (`sine.inOut`) with the rising sound under it
     (`python video-editor/tools/opening_riser.py`, 3 s riser at −15 dB, cut off at 3.0 s). The frame-0 title stays on.
  2. **Reflective → realization**: while the story/point turns reflective ("I sat there thinking…", "most people never
     ask…", the problem set-up), push in slowly (~1.00 → 1.12 over the lines, ≈ 0.04/s); on the realization word/line
     ("…and that's when it hit me", "here's the thing", the answer) **snap back out** to 1.00 in 0.2–0.25 s
     (`power4.out`). Mark these beats in the plan from the transcript (1–3 per reel; educational: set-up → answer).
  3. **Final explanation + CTA: no gradual zooms.** Hard cut to a closer shot (1.18–1.22, face centred, still no crop of
     chin/forehead) at the start of the final explanation, and alternate closer/wide on hard cuts per line through the
     CTA.
  - Elsewhere: alternate punch-in 1.0 / 1.08 at each cut so jump cuts read as edits (never during a slow push).

**Background**: swap in one of his scenes after the cut and before the text (`fk-reel` hard rule 19,
`video-editor/tools/background.py`). Camera moves then scale the finished shot, him and scene together.

**Text** (map his face on a gridded frame first; nothing over eyes, nose, mouth)
- Hook title: `#20252D` box, Outfit 600 ~50 px, sage keyword, in the band above his head, for the first line or two.
- **Captions: bold, spanning the width of the screen.** Outfit 800 caps, 2–4 words per caption, each caption
  auto-fit to ~940 px wide (cap ~96 px), white with the key word in sage `#5CA581`, charcoal stroke + soft charcoal band
  behind; placed in the band just below his chin (never over the face).
- **Punch words (keep)**: 4–6 per minute on money/payoff words ("FREE $1,000", "90%", "$1M SHARES"): Outfit 800 caps ~128 px,
  sage `#5CA581`, charcoal stroke, under the caption line (the caption steps aside when a punch word fires).
- Bold glass card for a number he explains: one huge Outfit 800 value; captions drop to the lower third while it's up.
- Proof inserts (headline, screenshot, screen recording) as full-screen cards; see `fk-edit-overlay`.
- CTA: if he says it, "COMMENT / PLAN" bold in glass in the top band; if he ends without one and didn't ask for a CTA,
  end on his line (ask once in the hand-off whether to add it).

**Audio**: voice only, −14 LUFS, no music; the only sound effect is the 3 s opening riser.
**Length**: 55–90 s; if he names a range, hit it.

**Ask first when it matters**: if the edit needs his choice (what to cut for accuracy, which logos, which inserts,
how to end), ask up to 4 short questions before building; otherwise just build.

## Checklist before delivering

- [ ] Re-transcribe the cut voice: no repeated lines, no clipped first/last word.
- [ ] Snapshot hook, every card, every punch word: face clear.
- [ ] Accuracy: flag anything he said that is wrong or overstated (offer to cut it; don't silently change his words).
- [ ] Captions fix mishears (names, "Finance Keem", tickers).
- [ ] Camera moves: slow zoom + riser in 0–3 s; each reflective push snaps out on the realization; final explanation +
      CTA on hard cuts to a closer shot (snapshot the closest frame: face whole, nothing under captions).

## Hakeem's notes (append new standing instructions here, dated)

- **2026-12-31:** a recording made from a **Yap** script (`fk-script/references/yap.md`): put its on screen title up from
  frame 0, keep its beats in order, and give "the no", the name of the idea and the last line before the CTA the
  strongest captions (punch words). All other defaults here stay.

- **2026-12-10 (standard):** bold brand title on the black-and-white cover (charcoal box, Outfit 800, sage keyword);
  cuts <= 0.2 s before/after the words (speech energy, not whisper ends); bank-built talking heads get graphics and
  animations; but bank content defaults to voiceover reels (fk-reel hard rule 15).
- **2026-12-09:** black-and-white open: footage grey at frame 0, full colour by 0.02 s, title stays in brand
  colours (fk-reel hard rule 13; `tools/title_card.py` does it, else `tools/bw_open.py`).

- **2026-12-09 (brand edits, storytelling first, educational/CTA where they fit):** 1) slow zoom in over the first
  3 s with a rising sound effect to build curiosity; 2) when the story/point gets reflective, slowly zoom in, and on the
  realization quickly zoom out; 3) no gradual zooms on the final explanation and CTA: hard cut to a closer shot.
  (Default edit → Camera moves.)

- **2026-12-08:** opening title box on screen from frame 0, in his manual-post look (fk-reel hard rule 11,
  `tools/title_card.py`).

- 2026-11-30 — Bold style is the default: punch words, bold glass cards, bold-in-glass CTA (small style-A captions replaced by full-width bold captions on 2026-12-01).
- 2026-11-30 — Big card on screen → captions to the lower third. Never cover his face with captions or big text.
- 2026-12-01 — Cut the second copy of a repeated line.
- 2026-12-01 — Approved the talking-head defaults. Captions: bold, spanning the width of the screen. Keep punch words.
- 2026-12-15 — All text and graphics inside the centre 75% of the frame (x 135–945, y 240–1680; fk-reel hard rule 18):
  his note was that the top text sat too high. Never cover his face. No room? Split screen (graphic canvas in the top
  half, his face re-centred in the bottom half) or a full-screen canvas for the point, then cut back to him.
