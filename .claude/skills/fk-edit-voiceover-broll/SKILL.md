---
name: fk-edit-voiceover-broll
description: Edit a Finance Keem voiceover + b-roll reel — Hakeem's voice (new VO, or lines pulled from his old recordings) over clips from his B Roll / Authority library, with FK glass widgets on the numbers. Use when Hakeem asks for a voiceover reel, "use b-roll", "use my audio from X with b-roll", or a reel built from library footage with his voice. Load fk-reel first for the house rules.
---

# Voiceover & B-roll edits — Hakeem's defaults

Read `fk-reel` first (house rules, brand, CTA, compliance, delivery). Everything below is the default for this style;
his extra instructions for a given edit go on top.

## What we have (reference edits)

| Edit | Build | What Hakeem said |
|---|---|---|
| Vacation Referral (2026-11-29) | `video-editor/projects/vacation-referral-reel/edit/` (`plan.py`, `build_aroll.py`, `prep_inserts.py`, `build_hf.py`, `finish.sh`) | "Plenty of vacation b-roll and authority b-roll" → loved it; only change: **mute all b-roll** (now a rule) |
| Same $1 Million v1–v2 (2026-11-27) | `video-editor/projects/same-million-reel/edit/` | v1 too many stills and repeated clips → **mostly video, few pictures**, **each clip once**, **cut on his words not a timer**, **widgets must not cover the pictures/people** (place per shot) |
| Paycheck reel (2026-11-27) | `video-editor/projects/paycheck-reel/edit/` (`build_vo.py`) | Voice pulled from his other recordings works ("you can pull the audio from other clips") |
| Content Examples 2 and 3 | `fk-reel/references/examples.md` | Process b-roll (doing the thing) or lifestyle b-roll, one setting per point, a cut every ~2.2–2.5 s |

## Default edit (no direction needed) — Hakeem's spec, 2026-12-01

**Voice**
- **Assume he gives the audio.** Only when he says so, pull the voiceover from one of his published videos (grep
  the Drive Transcripts folder / `video-editor/projects/*/edit/transcripts/*.json`, cut on word boundaries with `build_vo.py`,
  level-match). His voice is the whole soundtrack.
- **Always mute every b-roll clip.** No music unless he asks.

**Picture**
- **Every clip ≤ 2.5 s.** Cut on his words; a new clip at least every 2.5 s.
- **No clip repeats within the video** (and prefer clips no earlier reel used; check other projects' `plan.py`).
- **Clips match what the audio is saying, on the beat it's said**: "my family" → family clips; "I help people…" →
  Authority (stage, panels, client meetings); money/retirement payoff → lifestyle/vacation. Search
  `video-editor/broll-index.md` (`[Authority]`, `Top`) first. Literal > his real proof > aspirational.
- Video first; stills only if nothing else fits. One grade on everything (`eq=contrast=1.04:saturation=1.06` + slight
  warmth); HLG → bt709; H.264 `-g 30`.

**Captions**: always on, **with a background** (`#20252D` box), Outfit (Deco), the important words highlighted in sage;
2–4 words each.

**Graphics: pick ONE option per video so it stays cohesive** (decide from the script):
- **Option 1, full-screen graphics**: short full-screen animated clips (charcoal bg, big Outfit 800 numbers/icons),
  **each ≤ 2.5 s**, cut in like any other clip. Best when the video is about one or two numbers or a simple idea.
- **Option 2, glass cards**: FK glass widgets over the b-roll (compact ticker card or bold card), placed per shot so
  they never cover people. Best when a number/comparison must stay up across several clips.
- Keep graphics minimal either way; never mix both in one video. Say which option was used in the hand-off.

**End**: CTA "COMMENT / PLAN" bold in glass over the last clip (or end card), face clear.
**Length**: matches the audio (usually 45–75 s).

## Checklist before delivering

- [ ] Every clip ≤ 2.5 s and used once; none in `tools/recent_broll.py` (last 25 reels); row added to `broll-usage.md`.
- [ ] Each clip matches the words over it; one graphics option only (full-screen OR glass cards).
- [ ] All b-roll muted; the mix is built from `vo.wav` only.
- [ ] Snapshot each shot: no card/caption over people.
- [ ] Update `broll-index.md` + the B-Roll Index sheet if new files were reviewed.

## Hakeem's notes (append new standing instructions here, dated)


- **2026-12-10 (standard):** the Voiceover Bank is primarily voiceover material: build most bank reels as VO + b-roll +
  FK animations (counters, comparisons, step cards, product explainers); graphics encouraged. Cuts land <= 0.2 s from the
  words (speech-energy measured). Title = bold brand box (Outfit 800, charcoal, sage keyword) over the B&W cover.
- **2026-12-09:** black-and-white open: footage grey at frame 0, full colour by 0.02 s, title stays in brand
  colours (fk-reel hard rule 13; `tools/title_card.py` does it, else `tools/bw_open.py`).

- **2026-12-09 (standard):** no b-roll clip used in any of the last 25 reels (fk-reel hard rule 12,
  `tools/recent_broll.py`, log in `video-editor/broll-usage.md`). VO recordings now live in Drive **Voiceover Library**
  (`11dgQqjFc4pSA4qJFlrIAW7uWWtURmPAh`).

- **2026-12-09 (rotation):** the Voiceover Library is indexed in `video-editor/vo-library.md` (+ Sheet B-Roll Index,
  tab "Voiceover Library"; transcripts in `video-editor/vo-library/`). "Make a voiceover reel" with no recording named =
  take the top **Ready** row, follow its cutting notes, then mark it Used. New uploads: download, transcribe, add rows
  to both, slot them into the rotation alternating topics.

- **2026-12-08:** opening title box on screen from frame 0, in his manual-post look (fk-reel hard rule 11,
  `tools/title_card.py`).

- 2026-11-29 — Mute all b-roll clips (voice only).
- 2026-11-28 — Mostly videos, a few pictures if any; each clip only once; use clips not used before; cut to his words.
- 2026-11-28 — Look at each frame for the best widget placement; never cover the pictures/people.
- 2026-12-01 — Spec: clips ≤ 2.5 s, no repeats; captions always with a background + highlighted words, Deco font;
  clips match the words on the beat; audio is given unless told to pull it from a published video; mute b-roll;
  minimal graphics as full-screen clips ≤ 2.5 s OR glass cards, one option per video.
- 2026-12-07 — Evergreen voiceover bank: `video-editor/voiceover-bank.md` (67 lines for both offers). Once he records
  it (Drive: Launch Video / Voiceover Library), build new voiceovers by joining those lines; the file has the recipe.
- **2026-12-10 (bank + usage tracking):** the original Voiceover Bank (8 to-camera line banks, 63 line IDs) is indexed in
  `video-editor/vo-library.md` + `vo-library/bank-lines.tsv` (Sheet tab "VO Bank Lines"). After every reel follow the
  "Usage tracking" steps in `vo-library.md`: VO tabs + the Sheet's "B-roll Usage" tab (the shot index counts uses from it).
- 2026-12-15 — All text and graphics inside the centre 75% of the frame (x 135–945, y 240–1680; fk-reel hard rule 18):
  his note was that the top text sat too high. Never cover his face. No room? Split screen (graphic canvas in the top
  half, his face re-centred in the bottom half) or a full-screen canvas for the point, then cut back to him.
