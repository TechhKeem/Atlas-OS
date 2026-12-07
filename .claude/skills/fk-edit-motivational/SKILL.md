---
name: fk-edit-motivational
description: Make a short Finance Keem motivational reel (7–15 s) — bold statement lines, a single held quote, or a hidden-word acronym over candid footage of Hakeem, with music. Use when Hakeem asks for an inspirational/motivational/short video, a quote video, a "text on screen" video, an acronym video, or says "general". Load fk-reel first for the house rules.
---

# Short motivational edits — Hakeem's defaults

Read `fk-reel` first. These are his highest-replay formats: short, no voice, text does the work. Pick the template
from his wording; extra instructions for one edit go on top.

## What we have (reference edits)

| Template | Edit | Build | What Hakeem said |
|---|---|---|---|
| A. Bold lines | "Paycheck Stops" (12 s) | `video-editor/projects/inspire-reel/edit/build_hf.py` | Theatrical music, lines that show separately; then **use clips not used before**; then **bold text centred across the width** |
| B. Quote | "Retirement Is A Number" (10.6 s) | `video-editor/projects/quote-reel/edit/build_hf.py` | Modelled on his "Text on Screen" reel, which did great |
| C. Acronym | PROTECTION / RETIRE / ABUNDANCE (7 s) | `video-editor/projects/acronym-reels/build.py` + `overlay.js` | Modelled on "Acronym", his #1 reel (11.2K views, ~8.6 plays per viewer); **dim the footage**, **text centred at the original size, may cover the face**, **never use the hidden word in its own lines** |

## The intro (every motivational reel, standing rule since 2026-12-07)

Modelled on Hakeem's **"Motivational Intro"** (Drive, Content Example folder, file `1o3UKHKJz_k1WB42gX9Gcd4JdQ-HuQc3k`,
9 s, 1080×1920). Every motivational reel (A, B and C) opens this way:

- **Letterbox open.** Frame 0 is black except a thin horizontal window of footage (~60 px tall) across the full width,
  centred at ~48% of the height (y ≈ 930). The window opens up and down evenly, steady and smooth (about 250 px per
  side per second), until the footage fills the frame at ~3.8 s. It is a mask on full-size footage: no zoom, the picture
  does not move or scale as it opens.
- **The first line is already there on frame 0**, centred on that window, and stays put while the frame opens.
- **Lines then build one at a time underneath it** (~1 s apart), each centred, stacked, every earlier line staying on
  screen; the last line is the payoff in the accent colour (sage `#5CA581`; the reference uses red).
- The footage under it is one continuous candid shot of Hakeem in motion (the reference: walking through a gym event).
- Font stays **Outfit** (house rule; the reference's serif is not used).
- For C, the first word line (or the acronym's first letter line) is the one sitting in the window on frame 0, and the
  rest of the acronym builds down from there. For A, the first statement sits in the window and the shot cuts start only
  after the frame is fully open. For B, the quote's first line sits in the window and the rest builds in.

## Which template

- "inspirational / motivational, N seconds, lines" → **A**. "quote", "text on screen" → **B**. "acronym", a word to
  spell → **C**. "general" → any of them, with a universal message (not about his business, no CTA).
- Default when unclear: **C** (best performer), then B.

## Default edit (no direction needed)

**Brightness**: every motivational reel's footage is **10% darker** than the clip as shot (A and B:
`colorchannelmixer=rr=0.9:gg=0.9:bb=0.9` or the equivalent; C: the curve below, already 10% lower than the old one).

**Footage**: candid shots of Hakeem not talking to camera (thinking, driving, working, walking, arms crossed, on
stage), **clips no earlier reel used**, muted. A: one shot per line (5 × ~2.4 s, slow-mo 0.7×). B: one continuous
shot, no cuts. C: 1–2 shots (a cut ~4 s in).

**Text**
- A: one statement per shot, Outfit 800 caps, white with a sage payoff word, each line sized to ~940 px, centred, soft
  charcoal band behind, landing on a music hit; ends with a small "FK MANAGEMENT" mark.
- B: one quote held the whole time, centred over the chest, Outfit 600/800 white with a dark stroke + charcoal scrim,
  sage payoff words; write it as a reframe + open loop.
- C: vertical acronym, initials Outfit 800 sage with a charcoal stroke, words Outfit 500 white; **the block fills about
  75% of the frame, centred** (since 2026-12-07): scale the type so the widest line spans ~75% of the width (~810 px)
  and the block is no more than ~75% of the height, whichever is smaller; never smaller than 96 px words; may cover
  his face; footage dimmed (`curves=all='0/0 0.5/0.324 1/0.648'` + light vignette, 10% darker than before) and a soft
  charcoal blur behind the block; 6–13 lines; **the hidden word never appears inside the lines**; no punctuation.

**Audio**: music is part of these formats: A theatrical (`video-editor/tools/theatrical.py`, hits on each line),
B/C soft piano (`tools/soft_piano.py` + echo). −14 LUFS. No voice.

**CTA**: none on screen (it breaks the loop). Suggest a pinned comment ("Follow for the money version of this") in the
hand-off. Transcript JSON = the on-screen text + hidden word (Connie writes the caption from it).

## Checklist before delivering

- [ ] Opens with the letterbox intro: first line on frame 0, frame fully open by ~3.8 s, lines build underneath.
- [ ] Footage 10% darker; C's block fills ~75% of the frame, centred.
- [ ] Clips unused in earlier reels; muted.
- [ ] Text readable on a phone; A and B keep his face clear; C centred at full size.
- [ ] Acronym check: initials spell the word; the word isn't one of the lines.
- [ ] Loops cleanly (the last frame cuts back to the first without a jump in music).

## Hakeem's notes (append new standing instructions here, dated)

- 2026-11-29 — Use new videos that haven't been used; make the text bold, centred, across the width.
- 2026-11-29 — "general" = a general inspirational video not tied to his business.
- 2026-11-30 — Acronym: lower the brightness so the words stand out; text centred at the original size; may cover his face.
- 2026-11-30 — Acronym: never use the acronym word in its own description.
- 2026-12-01 — Approved these defaults as they are ("This is good").
- 2026-12-07 — Standing rule: every motivational reel opens like his "Motivational Intro" (letterbox opening from a
  thin centre band, first line on screen from frame 0, lines building underneath). Acronym words fill about 75% of the
  centre of the frame. Footage brightness 10% lower.
