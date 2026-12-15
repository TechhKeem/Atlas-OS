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
| C. Acronym | LEGACY (his own post, 2026-12-10) is the model; FAITH / MONEY / BELIEF / POWER / PURPOSE (8 s) | `video-editor/projects/acronym-reels/build.py --v3` + `overlay3.js` | **Styled like his LEGACY / "Habits" (WEALTH) acronym**: left-aligned stack, sage initials in a fixed column; see the 2026-12-10 acronym note below. **Never use the hidden word in its own lines** |
| D. "btw" stack | (template, 2026-12-10) | to build: copy `acronym-reels` (overlay.js text block) | Ref `refs/D-btw-stack.png` (160K likes): one run-on sentence that starts "btw", 2–3 words per line, ~12 lines |
| E. Question + reply rule | (template, 2026-12-10) | same | Ref `refs/E-question-prompt.png` (3.2K comments on 1.8K likes): "From X to X / How are you right now? / \"Using GIFs only\"" |
| F. Volume list | (template, 2026-12-10) | same | Ref `refs/F-volume-list.png` (14K saves, 9K shares): "<name> did <big number>. you saw <small number>." ×4–5, then a 2-line payoff |
| G. Faith line | (template, 2026-12-10) | same | Ref `refs/G-faith-line.png`: "The same God who … will … too" + a short second line ("Just do your part.") |
| H. Short reel + text | "Your 401(k) Isn't a Retirement Plan" (10 s, 2026-12-13) | `video-editor/projects/short-text-reels/build.py` | Ref Content Examples "Short Reel & Text" (`refs/H-short-reel-text.jpg`), high engagement: **more text on screen = more reading time = more views**. One candid clip of him doing something ordinary (wide, then a closer punch-in), 10-12 s. **Open with a controversial statement at frame 0, then give the value** (2 text beats, ~15-35 words in the value beat). Outfit 600 white sentence case in a charcoal box, one sage keyword, chest band (face clear, above the Reels UI). Soft music, no voice; B&W frame 0; cover via `tools/cover.py` |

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
- "btw", run-on, one long sentence → **D**. "from X to X", a question that asks for replies → **E**. "volume", a list of
  numbers → **F**. faith, God, scripture-style line → **G**.
- Default when unclear: **C** (best performer), then B. Rotate D–G in so the grid doesn't repeat one look.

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

## Templates D–G (Hakeem sent these 2026-12-10: "the style, tone, and structure of the template should be designed";
the words can change)

All: 7–10 s, one candid shot of Hakeem (or two with a cut), muted, soft piano or ambient bed, no voice, text fully on
screen at frame 0 and held the whole time, **Outfit only** (not the serif/italic fonts in the refs) in brand colours,
black-and-white first frame. Write the words for his audience (money, family, faith, discipline), in his voice.

- **D. "btw" stack** — dim, close-ish footage (desk, car, headphones). One sentence, all lowercase, no punctuation,
  starting "btw", 10–14 lines of 2–3 words, Outfit 800 ~100 px, soft white `#F6F7F9` with a soft dark shadow, block
  centred and allowed to cover the face (like C). Example: "btw / the fastest way / to build wealth / is to protect /
  what you already have / before you / chase more".
- **E. Question + reply rule** — dark, moody footage (gym at night, car at night, looking away). Two lines sentence case
  in Outfit 500 ~76 px soft white ("From parent to parent / How's your retirement plan right now?"), then the reply
  rule in quotes in sage Outfit 600 ("\"Using GIFs only\""), block in the lower-middle. The reply rule IS the call to
  action (it drives comments), so no COMMENT/PLAN card.
- **F. Volume list** — energetic footage (gym, stage, working). Pairs of lines: "<person> <did big number>." / "you
  <saw small number>." ×4–5, then a lowercase 2-line payoff ("consistency is the strategy. / start sooner."). Outfit 800
  ~54 px white, 3 px charcoal stroke, tight leading, block centred slightly low. **Every number must be a fact you can
  source** (note the source in the transcript JSON); money/finance figures preferred.
- **G. Faith line** — walking toward the camera, steady shot, natural colour (light dim only). Line 1–4: "The same God
  who … will … too" in Outfit 700 ~58 px white with soft shadow, a gap, then a short line 2 ("Just do your part.") in
  sage. Centred mid-frame (chest height). Example: "The same God who gave you your family will give you the wisdom to
  protect them / Just do your part."

## Checklist before delivering

- [ ] Opens with the letterbox intro: first line on frame 0, frame fully open by ~3.8 s, lines build underneath.
- [ ] Footage 10% darker; C's block fills ~75% of the frame, centred.
- [ ] Clips unused in earlier reels; muted.
- [ ] Text readable on a phone; A and B keep his face clear; C centred at full size.
- [ ] Acronym check: initials spell the word; the word isn't one of the lines.
- [ ] Loops cleanly (the last frame cuts back to the first without a jump in music).

## Hakeem's notes (append new standing instructions here, dated)

- **2026-12-13 (standard, template H text voice):** the text must be **personal, so a viewer says "yes, that's me"**, with
  **a little humour alongside the value and an underlying message**, and **personality**; that is what gets a client's
  attention. His examples: "Boomers told millennials that getting a good education and a good job was enough. They forgot
  to tell us about the retirement planning." / "My problem is, I think I can help everyone with their retirement plan."
  Shapes that fit: "My toxic trait is...", "My problem is...", "Boomers told millennials...", "Me at 25 vs me at 35",
  then a punchline that carries one real lesson. Not textbook tips, not "Unpopular opinion:" + a lecture.

- **2026-12-13 (standard):** new template H "Short reel + text" (his Content Examples ref gets large engagement): more
  text on screen gives people more time reading = more views; open with a controversial statement, then provide value.
  Part of the rotation (non-series slot filler).

- **2026-12-12 (standard):** acronym reels are a series: in the rotation they go every 3rd post so they line up in one
  column on his profile grid (fk-reel hard rule 16, `video-editor/reel-rotation.md`).

- **2026-12-10 (standard, acronym reels):** style every acronym like his posted LEGACY acronym (reference copy:
  `video-editor/projects/reference-examples/legacy-posted.mp4`):
  1. **Split black open:** frame 0 is black except a window around the first word; the window grows out to the full
     frame over ~3.8 s, showing the video little by little (frame 0 footage in black and white).
  2. **Acronym ~80% of the frame:** left-aligned stack at x 140, longest line ~800 px wide, vertically centred;
     Outfit 600 white words, sage `#5CA581` initials in a fixed column, soft charcoal shadow.
  3. **One word at a time:** line 1 on screen from frame 0, then one new line every 1.0 s (hard cut).
  4. **30% black tint** over the footage (no curves dim). 8 s total, soft piano, no voice.

- **2026-12-10 (standard):** when a separate title box is used, it is the bold brand title (charcoal box, Outfit 800, sage keyword).
- **2026-12-09:** black-and-white open: footage grey at frame 0, full colour by 0.02 s, title stays in brand
  colours (fk-reel hard rule 13; `tools/title_card.py` does it, else `tools/bw_open.py`).

- **2026-12-08:** the first text must be fully on screen at frame 0 (fk-reel hard rule 11). Template A: line 1 has no
  entrance animation and no fade from black; acronym and quote text are already up from frame 0 and count as the title.

- 2026-11-29 — Use new videos that haven't been used; make the text bold, centred, across the width.
- 2026-11-29 — "general" = a general inspirational video not tied to his business.
- 2026-11-30 — Acronym: lower the brightness so the words stand out; text centred at the original size; may cover his face.
- 2026-11-30 — Acronym: never use the acronym word in its own description.
- 2026-12-01 — Approved these defaults as they are ("This is good").
- 2026-12-07 — Standing rule: every motivational reel opens like his "Motivational Intro" (letterbox opening from a
  thin centre band, first line on screen from frame 0, lines building underneath). Acronym words fill about 75% of the
  centre of the frame. Footage brightness 10% lower.
- 2026-12-15 — All text and graphics inside the centre 75% of the frame (x 135–945, y 240–1680; fk-reel hard rule 18):
  his note was that the top text sat too high. Never cover his face. No room? Split screen (graphic canvas in the top
  half, his face re-centred in the bottom half) or a full-screen canvas for the point, then cut back to him.
