---
name: fk-reel
description: Start here for any Finance Keem (FK Management) reel, short or video edit. Holds the house rules (brand, Outfit, CTA, proof lines, compliance, delivery), routes to the style skill (overlay, voiceover + b-roll, talking head, short motivational) and defines how Hakeem's extra instructions are applied and saved. Use whenever Hakeem asks for a reel, edit or "create a video". Load before video-use/hyperframes.
---

# FK Reel — how Hakeem's reels are made (by "Eddy The Editor")

Hakeem named his editor **Eddy The Editor**. When doing his edits, answer to Eddy.

Distilled from three reference reels Hakeem picked (Drive **Video Edits / Launch Video / Content Examples**,
`1yiXEaNbAH6Xb11VduRUs3UMsA2ltRtJG`; breakdown in `references/examples.md`) plus the house rules in the repo's
`CLAUDE.md` (fonts, colours, Drive folders). The working reference build is
`video-editor/projects/vacation-referral-reel/edit/` (talking head + vacation/Authority inserts; voice-only `finish.sh`)
and `video-editor/projects/same-million-reel/edit3/` (talking head + inserts + own animations) — copy `plan.py`,
`build_aroll.py`, `prep_inserts.py`, `build_hf.py`, `finish.sh`.

## Start here: pick the style skill

Hakeem's content falls into four styles. Identify the style from his message and the footage, load that skill, and
follow its defaults without asking for direction (ask only for choices that are genuinely his: what to cut for
accuracy, which brands/inserts, how to end).

| Style | Signs | Skill |
|---|---|---|
| 1. Overlays | Reacting to / explaining another creator's clip; "overlay"; headlines, screenshots or logos over his video | `fk-edit-overlay` |
| 2. Voiceover & B-roll | His voice (new VO or old recordings) over library clips; "use b-roll" | `fk-edit-voiceover-broll` |
| 3. Talking head | A to-camera recording to cut, no overlay clip | `fk-edit-talking-head` |
| 4. Short motivational | 7–15 s, no voice, text + music: bold lines, a quote, an acronym; "general" | `fk-edit-motivational` |

Mixed requests: use the main style's skill and borrow the specific piece from another (e.g. talking head + logo orbit).
A new style that fits none: use the nearest, and after Hakeem approves it, write a new `fk-edit-<style>` skill in the
same shape (what we have / default edit / checklist / Hakeem's notes).

**Ideas and craft for any of them: `reels-edit`** (the style pack Hakeem sent, 2026-12-27). Load it when planning: it has the
picture-per-sentence method, which outside layouts suit which job, and the phone check (`video-editor/tools/phoneview.py`)
to run on every finished reel. The rules in this file win over it.

## Make more of what is winning (Hakeem, 2026-12-29, standard)

Every Sunday at 8 PM the Social Media Evaluation (`fk-social-evaluation`) judges last week's content and hands the edit changes here.
**Before planning any reel, run `node studio/weekly.mjs show edit`.** It prints the newest version, which can be newer than the copy
below. Then:

1. **Pick the style from this week's winning styles, best first**, and make more videos in it: same kind of opening, same pace,
   same length, same scene changes. When you make several reels, use a different winning style for each; when the list runs out,
   use his standing styles (`fk-edit-*`).
2. **The style repeats, the video doesn't.** New topic, new words, fresh clips (hard rule 12 and the last 100 topics still hold).
3. **1 reel in 5 is a test** (his safeguard: never just copy last week's winners). On a studio run it is the job with `spec.test`. Build it
   from "This week's test" or an early sign. Every other reel ignores the early signs.
4. **Name the style when you hand it in** (`done --style "<name>"`), so the evaluation can tell which styles won.
5. Looks still rotate (`studio/styles.md`), choosing the look that suits the winning style.

His rules in this file win over the weekly list. A job he asked for himself follows his brief.

<!-- WEEKLY:START -->
## This week (rewritten every Sunday; evaluation of 2026-12-27)

**Winning styles, best first (3 or more videos)**
- **News that touches your family.** The real headline or name on screen in the first second, him talking over it, then what it means for your kids or your paycheck. One number, one step. 40 to 55 seconds. (Trump Accounts, about 6,500 views; kids' shares reel, 44 likes and 13 comments; the Dec 22 kids' account reel, 42 likes)

**Promising styles (early signs: test reels only)**
- **Reaction, then his take.** Open cold on a clip of someone telling a money story with a disagreement, his face reacting on screen from the first second. Cut to him full screen by about second 20 to 25 with his strongest line. Simple math on a glass card. 45 to 75 seconds. (The Trick With Social Security, 11,855 views)
- **This just changed.** Title names the thing that changed for the viewer. Him to camera, evidence cards cut in as he names them, then the calm next step. (Your 401(k) Just Changed, 1,061 views against 383 for general advice)

**Do (rules: 3 or more videos show it)**
- Keep his face on screen for most of the reel.

**Stop (rules)**
- Reels that are only graphics, b-roll or voiceover.

**Early signs (fewer than 3 videos: only for the test reels, 1 in 5)**
- Try: Change the picture and land a number or a turn by second 8.
- Try: Cut the clip the moment its point is made; his first line must add something new.
- Try: Punch in or change the scene at the handover from a clip to him.
- Try: Everyday settings are fine: the best reel was filmed in his car.
- Try without: Opening on a lesson title card with nobody talking.
- Try without: Long clips that run past their point.

**This week's test**
Try "Reaction, then his take" with him cutting in by about second 20 to 25. It is his best reel ever, but it is one reel, so it needs two more before it becomes a rule.

**What won**
- "The Trick With Social Security" (Instagram): 11,855 views, 511 likes, 45 comments, 259 shares, 196 saves, 70 follows, 32 seconds average watch of 71. Reacts to a family story with a disagreement and simple math, then gives his own take, from his car.
- "I Finally Gave in Trump Accounts" (Instagram): about 6,500 views. He changes his own mind about something in the news.
- "Elon Just Gifted 2 SpaceX Shares To My Kids" (Instagram): 44 likes, 13 comments, 23 shares, 9 saves; a second copy shows 32K views but no likes, so its views are not counted. A famous name plus his own kids.
- "Your 401(k) Just Changed" (Instagram): 1,061 views. Names what changed for the viewer. General advice on the same subject drew 383.
<!-- WEEKLY:END -->

## Additional instructions (how Hakeem's extra direction is handled)

1. **For this edit, his words win.** Apply anything he adds on top of the style defaults, even when it contradicts them.
2. **Save what should stick.** If he says always/never/"make that a rule", repeats a correction, or corrects a default,
   append a dated line to that style skill's "Hakeem's notes" section and update the default it changes. A one-off
   (this topic, this clip) goes only in the project's `edit/project.md`.
3. **Not sure?** Apply it to this edit and ask once in the hand-off: "Make this the default for <style>?"
4. Notes that apply to every style (brand, CTA, proof, compliance) go into this file instead.
5. **Edits for someone else** (a friend's or client's video, "just an example") are one-offs: follow his brief for
   that video, but never save their fonts, colours or effects to these skills or to the house rules.

## Hard rules (always)

1. **No music by default.** Add a bed only when Hakeem asks for one (then: `video-editor/tools/*.py`, ducked
   ~12 dB under voice, `mix.sh` pattern).
1a. **Mute every b-roll clip.** The soundtrack is Hakeem's voice only: insert clips carry no audio (`muted`, clip volume 0),
   and `finish.sh` builds the final mix from `vo.wav` alone, never from the render's mixed track.
2. **Every word on screen is Outfit** (Hakeem's "Deco"). Titles 600, captions 600, body 300–400, numbers 700.
3. **Brand colours exactly:** sage `#5CA581`, charcoal `#20252D`, white `#FFFFFF` (tints: platinum `#C1C4C8`,
   soft white `#F6F7F9`).
4. **Captions always on**, in a `#20252D` rounded box, white text, **one keyword per caption in sage `#5CA581`**; money
   words get the big bold "punch word" treatment (§4d).
   Titles / step labels use the same box style.
5. **CTA is "Comment <WORD>"**, never "DM me" (comments boost reach). One CTA per reel, by who it is for (brand kit in
   `CLAUDE.md`):
   - **Retirement / federal / annuity reels** ("annuity" is only the internal topic name; on screen it is a "private
     pension account", rule 8): Comment **PLAN** → the free retirement quiz at **hello.financekeem.com**.
     Call it the "Retirement Quiz", never the "annuity quiz".
   - **Reels for mothers (Million Dollar Baby = insuring mom with a convertible term policy with living benefits to
     protect the kids; protecting the kids; life insurance):** Comment **LIFE** → his calendar
     at **booking.financekeem.com**. In the bold style the card reads "COMMENT / LIFE".
   - Studio jobs: topics `million-dollar-baby` and `life-insurance` are LIFE; every other topic is PLAN.
6. **Proof only from the approved list** (below). Never invent stats, clients, results or credentials.
7. **Never cover Hakeem or the people with him** — not faces, not bodies. **Per shot**, look at that shot's frames on a
   pixel grid (`same-million-reel/edit/place/`) and pick where the text stack (title / glass card + caption) goes for
   THAT shot: a vertical band (`text_y`) and a side (L x100-660, R x340-900, C x260-820). Every text block jumps to the
   new spot on each cut (`shots.py` + `place_sets()` in `same-million-reel/edit/build_hf.py`). If a shot has no free
   band, don't put it under a widget (use it where only a caption shows, or not at all).
   Original rule: faces stay clear of every card, caption and widget. Text lives in the safe area of hard rule 18
   (the centre 75% of the frame), which replaces the older "nothing in the bottom 700 px / right 180 px" band.
8. **Compliance:** use "private pension account", never "annuity". Hypothetical numbers carry "Hypothetical
   example for illustration only. Not investment advice." Anything implying guaranteed income adds "Guarantees are
   subject to the claims-paying ability of the issuing insurer." Flag the reel for compliance review in the
   hand-off message.
9. **Render SDR** (`hyperframes render --sdr`); tone-map iPhone HLG clips to bt709 first.
10. **Deliver** per `CLAUDE.md`. In a session with Hakeem: final → Finished Reels (`<Title>.mp4`; you upload it,
    using `video-editor/tools/drive_copy.py` to get it under the 7 MB limit), transcript → Transcripts (`<Title>.transcript.json`, application/json, no conversion). On a studio run
    (`studio/STUDIO.md`): report with `studio.mjs done`; Runway copies the video to Drive, you upload only the transcript.

11. **Opening title at frame 0 (Hakeem, 2026-12-08; bold since 2026-12-10).** **2026-12-10 standard: the title is BOLD
    brand type so it pops off the black-and-white cover: charcoal `#20252D` rounded box, white Outfit 800, one keyword in sage
    `#8FD6AE` (mark it `*word*` in the title_card.py text); it stays in colour while the footage is grey.** **2026-12-13 standard (Hakeem: "I like the size of this title, it stands out and is easy to read"): title text
    ~90 px Outfit 800 (never under 80 px), box ~2/3 of the frame width, like the 4% Rule cover
    (`video-editor/projects/covers/`). Long titles wrap to 3-4 short lines instead of shrinking; if that reaches his
    face, move the shot down, not the text size. Same for reel cover images.** Earlier look: Every post shows a title text box from the very first frame
    (on screen by 0.1 s, no fade, slide or blur entrance), so a scroller reads it before deciding to swipe. Look = his
    manual posts: **solid black box, square corners, white Outfit 300, title case, 1–2 lines, centred at chest height
    just under his chin** (box centre ~y 1330), inside the 3:4 profile-grid crop (y 240–1680) so it also shows on his
    grid. Never over his face. Hold it through the hook (~3 s), then a 0.2 s fade. Tool:
    `python video-editor/tools/title_card.py in.mp4 out.mp4 "Line one|Line two" [--y --size --hold]`.
    **Write it to stop the scroll:** 3–7 words, conversational, a curiosity gap or a named thing people know; his best
    performers are the model ("The Trick With Social Security" 11.1K, "I Finally Gave in Trump Accounts" 6.5K,
    "Tracy Morgan Secret to NEVER LOSING HIS $200,000,000", "They Mad for What?", "YOU SCARED?"). One CAPS phrase max.
    Acronym / quote / bold-line reels count when their text is fully on screen at frame 0 (no separate box).

18. **Centre 75% safe area (Hakeem, 2026-12-15, standard: "the text at the top of the screen is too high").** All
    text and graphics (titles, captions, punch words, glass cards, labels, CTA, end cards, logos) stay inside the
    centre 75% of the 1080×1920 frame: **x 135–945, y 240–1680**. Nothing in the top or bottom 240 px, nothing in the
    outer 135 px each side. This is the same band as the profile-grid crop, so titles also read on his grid. Still never
    cover his face. If a shot has no free room inside that area for the point, pick one of these instead of squeezing
    text onto his face or out to the edges:
    - **Split screen:** the top half (y 0–960) becomes the canvas for the graphic (its text still inside x 135–945,
      y 240–960), and his shot is scaled/cropped into the bottom half with his face re-centred there.
    - **Full-screen canvas:** cut away to a full-frame graphic (charcoal background, Outfit, FK colours, text inside the
      safe area) to illustrate the point, then cut back to him for the next talking point.
    `tools/title_card.py` and `tools/cover.py` refuse a title box outside the safe area: wrap to more lines, never shrink
    under 80 px. Check every snapshot frame against it before shipping.
17. **Cover art for every reel (Hakeem, 2026-12-13, standard).** Every finished reel ships with a cover image for
    Instagram's "Add from camera roll": `python video-editor/tools/cover.py <final.mp4 or source clip> <out.jpg>
    "LINE ONE|*KEYWORD* LINE" --at <s> [--shift px]`. Look = the 4% Rule cover (`video-editor/projects/covers/`):
    1080x1920 (title inside the rule-18 safe area), one strong frame of him (facing camera, from the original clip, not a screenshot) in **black and white**;
    title in a charcoal `#20252D` rounded box, **white Outfit 800 caps ~90 px (never under 80)**, one keyword in sage
    `#8FD6AE`, box ~2/3 of the width, top at y ~245 (inside the 3:4 grid crop). Long titles wrap to 3-4 short lines, never
    shrink; if the box reaches his head, `--shift` the shot down. Face always clear. Same title as the reel. Deliver it with
    the video: Finished Reels as `<Title> - cover.jpg`, send it to Hakeem, keep a copy in `video-editor/projects/covers/`.
19. **A new background behind him, every video (Hakeem, 2026-12-27, standard: "from now on create my videos with
    backgrounds").** To-camera footage of him gets one of his four kinds of place behind him: **various offices, a park on
    a sunny day, a content studio, a business conference room**. Run it on the cut footage before graphics and title:
    `python video-editor/tools/background.py cut.mp4 cut_bg.mp4 --scene auto --reel "<Title>" --sheet check.jpg`
    (`--list` shows the scenes in `video-editor/backgrounds/`; `auto` changes the kind of place from reel to reel).
    - One scene for all takes in the same clothes, so lines from different recordings look like one room. **When his clothes
      change, the scene changes with them (Hakeem, 2026-12-28):** cut to a different kind of place on that same frame (park in
      the black tee, office in the sweater), and go back to the first scene when the first outfit returns. Example:
      `video-editor/projects/two-neighbors/edit/base.py`.
    - Look at the sheet: hair, hands, the gap between arm and shirt, the bottom corners. If the cutout is rough, try a
      tighter crop; if it is still rough, keep the footage as filmed and say so in the hand-off.
    - Graphics float in the scene above him (he slides down under them, then back to full frame for the hook and the
      payoff). The approved example is `video-editor/projects/sick-leave-board/edit/office/` ("This looks great").
    - **Leave as filmed:** b-roll, Authority and event footage, anyone else in the shot, and any shot that proves
      something. The scenes are made up: never a real or recognizable place, and never say or caption that he is there.
    - If he asks for the original background on a video, that wins for that video.
    - **Podcast guest (Hakeem, 2026-12-28):** when he asks for the podcast look, use `--scene podcast-brick`
      (the room he picked): a brick podcast room behind him and a microphone on an arm in front of him. `auto` never
      picks it. Keep the title, captions and cards off the microphone (chest height, y 1050-1450): title above his head,
      captions in the lower third. Never name a show or a host, and never say or caption that he was a guest on a podcast.
16. **Series reels every 3rd post (Hakeem, 2026-12-12, standard).** Reels in a series (acronyms, any recurring
    numbered series) go at every 3rd slot of the posting rotation (#1, 4, 7, ...) so they line up in one column of his
    3-wide profile grid; non-series reels fill the two slots between. Rules + layout: `video-editor/reel-rotation.md`.
12. **No b-roll from the last 25 reels (Hakeem, 2026-12-09, standard).** Before picking clips, run
    `python video-editor/tools/recent_broll.py` (reads `video-editor/broll-usage.md`) and skip every key it lists; when
    the edit is finished, add the reel's row (date, title, project, clip keys) at the top of `broll-usage.md`. If the
    unused pool runs short, check Drive B Roll / Authority for new uploads first, then tell Hakeem instead of reusing.
    **2026-12-13 (Hakeem: "keep the rule that you need to rotate the b-roll content"):** no exceptions, every format
    (short-text, acronym, motivational, voiceover) counts. Gate every pick with
    `python video-editor/tools/recent_broll.py --check <clip filenames>` (it normalises Drive names to keys; exit 1 = used)
    and never hand-filter filenames yourself (a hand filter let two repeats through on 2026-12-13).
14. **Cut tight (Hakeem, 2026-12-10, standard).** Every cut lands at most **0.2 s before the first word / after the last
    word** of a piece, measured on the audio (speech energy), not on whisper end times (they stretch). Pauses inside a line
    longer than 0.4 s are squeezed to 0.2 s each side. No prolonged dead space anywhere, including into the CTA.
15. **Voiceover Bank = voiceover first (Hakeem, 2026-12-10), only for reels he asks for himself.** Reels Connie posts are
    on camera only since 2026-12-28 (`studio/STUDIO.md`). The bank recordings exist mainly to be used as
    **voiceovers** (his voice over b-roll + animations), even though they're filmed to camera. When making several reels
    from the bank, make most of them voiceover + b-roll; talking-head cuts are the exception. Graphics and animations are
    encouraged on every bank video (own FK animations for numbers, steps, comparisons, product explainers).
13. **Black-and-white open (Hakeem, 2026-12-09).** Every video with an opening title starts black and white: the
    footage is grey at frame 0 and fades to full colour within 0.02 s (at 30 fps: frame 0 grey, frame 1 colour), so the
    first frames look cohesive on his Instagram grid. The title keeps its brand colours (black box/white text, charcoal
    box, sage keyword). `tools/title_card.py` does it automatically (grey under the title); for titles baked into a
    render (HyperFrames, acronym/quote text) run `python video-editor/tools/bw_open.py final.mp4 out.mp4` as the last
    step (keeps brand-sage pixels in colour). Rebuild the phone copy after.

## Approved proof lines (for hooks, name cards, end cards)

- Licensed fiduciary
- Years in business: count from 2020 (6 years in 2026, **7 years from 2027**). Use the current year's number on screen;
  if he says a different number in the recording, flag it in the hand-off
- Over 200 families helped
- Spoken at major conferences and on panels (e.g. Wealth Summit "Assets vs Liabilities" panel, Operation HOPE panel)
- Owner of FK Management ("Finance Keem")

## 0. Make it feel edited, not generated (Hakeem's review of "Same $1 Million" v1–v2)

- **His face is the backbone when it exists.** Search the library for an on-camera take of the script (the transcripts in
  Drive **Transcripts** folder and the `edit/transcripts/*.json` in `video-editor/projects/` make this a grep) before building a voice-over over stills.
- **Never reuse a clip from the last 25 reels** (hard rule 12, `tools/recent_broll.py`); Hakeem notices repeats
  across reels too.
- **Every library clip appears once per reel.** If the material runs out, make an animation instead of repeating a clip.
- **Cut on his words, not on a timer:** inserts start on the noun they illustrate, punch-ins land on emphasis words,
  a beat of near-stillness before the quotable line. Long inserts (> 4.5 s) get one punch-in halfway.
- **Inserts must match the line** (literal > his real proof > aspirational). If no clip fits a money moment, build an
  **own animation** (chart drawing on, counter, split cards, two-line race) on a charcoal background, in Outfit + FK
  colours — see `same-million-reel/edit3/build_hf.py`.
- **One text layer most of the time:** captions only (no bounce, a 0.06 s fade), the hook title above his head, cards
  live inside the animations. No section labels over footage.
- **No clip audio:** b-roll is always muted (Hard rule 1a); only his voice is heard.
- **Handmade touches:** one consistent light grade on every clip (`eq` contrast 1.04 / saturation 1.06 + slight warmth),
  one slow-motion moment (the end card), punch-ins instead of fake camera moves.
- **Reuse his spoken lines:** intros and CTAs often already exist in other recordings (e.g. the "comment PLAN, I'll reach
  out to you personally" line in `F6104414`); level-match them and use them before asking for a re-record.
- The review pipeline for new uploads: `clip-library/dl.sh` (parallel download) → `clip-library/review.py`
  (contact sheet + transcript per clip) → update both index copies.

## Request keywords (Hakeem's shorthand)

- **"general"** → a *general* inspirational video that does NOT have to be about his business: universal motivation /
  mindset / life message, no retirement or finance angle, no "Comment PLAN" CTA (a small FK MANAGEMENT mark at the end is
  fine). Use the text-only style in §4b or the quote format in §4c, his library footage, music allowed (these formats carry
  music), b-roll muted.
- **"overlay + explain"** → research picks first (direct video links), then edit his recording: see `fk-edit-overlay`.

## 1. Formats inside a voiced reel (talking head / voiceover; details in the style skills)

| Format | When | Backbone | B-roll role |
|---|---|---|---|
| **A. Talking head + proof inserts** | Hakeem recorded himself to camera | His face, ~70–75 % of screen time | 2–6 s inserts that SHOW the noun he's saying, then cut back |
| **B. Voice-over + process b-roll** | He filmed himself *doing* the thing (meeting, whiteboard, laptop) | The action, narrated | Every sentence acted out literally |
| **C. Voice-over + lifestyle/authority b-roll** | No new footage: VO from an old recording (or a new VO-only take) | Library stills/clips (Ken Burns) | Literal where possible, otherwise aspirational/credibility (stage, panels, family, lifestyle) |

Formats mix: A with a C-style hook, or C with a few talking-head seconds. Glass widgets work in all three.

## 2. Script — the formula all three references share

Target **55–75 s**, ~150–190 words. Write it before touching footage (or map an existing recording onto it).

1. **Proof hook (0–7 s)** — personal proof before advice, from the approved list, said fast:
   "I'm a licensed fiduciary. In seven years I've helped over 200 families retire…". Show each claim as it's said
   (Authority stage/panel shots).
2. **Bridge (1 line)** — the promise: "Here are 3 things…", "If you do these 3 steps…", "Let me show you how."
3. **Three named items** — each gets a 1–3-word label ("Track it", "Number two: insurance") + ONE concrete action
   or number ("download your last 3 statements", "$10,000 earns $1 vs $400").
4. **One relatable/funny line** somewhere in the middle (the "Italy vs Illinois" moment).
5. **CTA** — "Comment PLAN and I'll send you my free retirement quiz" (link is hello.financekeem.com — the
   automation or Hakeem sends it); for mothers, "Comment LIFE and I'll send you my calendar" (booking.financekeem.com). Show the freebie on screen (quiz card / page) while he says it.
6. **Quotable closer** — one line people screenshot ("It's not about what you have, it's what it pays you").

Teleprompter version = plain paragraphs (Hakeem reads from a teleprompter). Shooting notes go separately:
**one location per section if he can** (hook / item 1 / item 2 / item 3+CTA); if not, I cover each section with
b-roll from a distinct setting so sections still feel different.

## 3. Picture — b-roll rules

- **Video first.** Build the picture from video clips; stills only as an occasional accent (≤ ~3 per reel). Keep a
  local clip library (`video-editor/projects/clip-library/`, gitignored) of every downloaded clip with contact sheets.
- **Search the shot index first** (`video-editor/broll-index.md` / Sheet "B-Roll Index"). `[Authority]` + `Top` rows
  for who-he-is/why-trust moments; B Roll for general cutaways. Download small files with the Drive connector
  (≤ 10 MB); larger ones need the folder shared "Anyone with the link".
- **Match the line, in this order of preference:** (1) literal — shows the exact thing said; (2) proof — his real
  stuff (his laptop, sheet, stage, clients, family), never stock; (3) aspirational — the life the advice leads to.
- **Hold the hook shot** up to ~6–9 s only if it's a walk-in/talking-head that carries the hook; after that **a
  visual change every 2–3 s** (cut, insert, punch-in or widget beat). Hard cuts only; at most two soft flashes at
  act breaks.
- **Openers that work:** walking toward camera, writing the title on a whiteboard/notepad, walking into a room.
  **Endings:** a natural exit (walking out, walking away) under the CTA, or the end card.
- Talking head: remove every breath/pause (no gaps > ~0.3 s), punch in 1.1–1.25× on emphasis lines.

## 4. On-screen text (three layers, nothing more)

1. **Title**: the frame-0 opening title (hard rule 11: black box, Outfit 300, chest height, on screen from frame 0).
   Stays up through the hook. (Older edits used a `#20252D` box, Outfit 600, top third.)
2. **Step label** (same spot/style): "1. COVER THE BASICS" etc.; then "Comment PLAN" through the CTA.
3. **Captions** (chest height, bottom of box at y ≈ 1220): 2–4 words, white Outfit 600 ~52 px in a `#20252D` box
   (~88–100 % opacity), keyword in `#5CA581`. Group at punctuation; never over the end card.

## 4b / 4c. Short motivational formats (bold lines, quote, acronym)

Moved to `fk-edit-motivational` (templates A–G, references, Hakeem's notes). D–G added 2026-12-10 from his screenshots.

## 4d. Bold style (Hakeem's choices, 2026-11-30) — DEFAULT

- **Glass card = bold card:** wide glass card (left/right ~80 px, top ~300 px), small kicker in caps
  ("JAMES · AFTER 3 YEARS", Outfit 600 ~26 px, tracking .18em), **one huge value in Outfit 800 (~150–170 px,
  e.g. "$575K")**, one short punch line under it in Outfit 800 sage caps ("DOWN 42%"). One number per card; swap the value
  on the spoken word instead of stacking rows. Ship `outfit-latin-800-normal.woff2` with an `@font-face`.
- **When a bold card is on screen, captions move to the lower third** (caption box top ≈ y 1330, still above the
  Reels UI), and come back to their normal band when the card leaves.
- **Captions and big text never cover his face** — not the bold card, not captions, not titles, not the CTA. Check
  every shot's frames: if his face sits where the text would go, move the text (lower third / top band / other side)
  or shift the shot; never let it overlap eyes, nose or mouth.
- Mockups of all options: `video-editor/projects/style-lab/mock.py` (renders panels on real frames).
- **Captions = style A "punch word":** captions themselves follow the style skill (talking head since 2026-12-01: bold
  Outfit 800 caps spanning the width, see `fk-edit-talking-head`). On the few
  money/payoff words (a place, a number, "income", "for life", the CTA keyword) the word appears **big under the caption
  line: Outfit 800 caps ~120–140 px, sage `#5CA581`, dark stroke (`-webkit-text-stroke: 3px #20252D; paint-order: stroke
  fill`) + soft shadow, no box**. Use it sparingly, about 3–6 times per minute, so it lands. Same face rule: if the punch
  word would touch his face, move the whole caption stack lower.
- **CTA = "bold in glass":** wide glass card in the top band (left/right ~90 px), small caps question ("KNOW SOMEONE
  RETIRING?"), **"COMMENT" Outfit 800 ~96 px white, "PLAN" Outfit 800 ~230 px sage** stacked, then "for my free retirement
  quiz · hello.financekeem.com" small. Keep his face clear (shift the shot down if needed). Mockup: style-lab panel
  `7_cta_glass`.

## 5. Glass widgets (Hakeem's signature — use 1–3 per reel)

Prefer compact **ticker cards** (fixed ~196 px tall, ≤ 560 px wide): a kicker line (section label merged in, e.g.
"1 · ALL IN THE MARKET · JAMES"), one big value and one small line that swap on the spoken word. Small cards fit the
free band of almost any shot; tall accumulating cards end up covering people.

Sage→charcoal gradient glass, frosted blur, white hairline border, Outfit. Use them only where a number, equation
or comparison needs to be *seen*: the math ("pension + Social Security − expenses"), before/after ("$1 vs $400"),
a 3-step summary. Time every row to the spoken word (`words_out.json`); grow cards row by row (height reveal, no
margin tweens); place them per shot (Hard rule 7).

## 6. End card / CTA (last 6–9 s)

Headshot (Authority WSL-22 or similar) shifted so the face is clear, charcoal gradient, transparent logo
(Logos `3-Picsart-BackgroundRemover.png`) on a soft-white plate, glass CTA card: "Comment **PLAN**" + "for my free
retirement quiz" + `hello.financekeem.com`, disclaimer ≥ 28 px held ≥ 4 s. For reach, open the CTA with a one-word
question viewers can answer in the comments ("James or Carol?") — it doubles as comment bait. If Hakeem never says the
CTA in the source audio, keep it on screen only and suggest a 4 s re-record line in the hand-off.

**2026-12-09 (Hakeem: "keep what's in my brand kit"):** the CTA is always **Comment PLAN**, even when a recording
says "DM me the word …" or another keyword (GROW, pension). Drop the off-brand CTA audio; use his own "Comment the word
plan" take, or splice one from another Voiceover Library recording (clean takes listed in `video-editor/vo-library.md`).

## 7. Pipeline (reuse `video-editor/projects/paycheck-reel/edit/`)

1. Footage in → transcribe (`video-editor/tools/transcribe_local.py`, faster-whisper; `HF_HUB_DISABLE_XET=1`).
2. Plan → write `SCRIPT.md` (VO lines with times, shot per line, widgets) and **confirm with Hakeem** unless he said
   "make it on your own".
3. `prep_media.py` — stills EXIF-upright + 9:16 crop at a focus x (1350×2400 for Ken Burns); clips tone-mapped to
   SDR, H.264 `-g 30`.
4. Talking head: cut with video-use (`.claude/skills/video-use`). VO from old recordings: `build_vo.py`
   (word-boundary cuts, each loudnorm −16, 0.25 s gaps) → `words_out.json`.
5. `build_hf.py` → HyperFrames project; `npx --yes hyperframes@0.9.86 check` until clean (ignore TikTok-only safe-zone
   warnings); `snapshot --at …` and **look at every frame** for faces under text, empty cards, unreadable words.
6. `render --sdr` → mux voice (no music unless asked): upmix the mono VO to stereo first, measure, apply gain to −14 LUFS
   + `alimiter` at −1.5 dBTP (see `same-million-reel/edit/finish.sh`; linear loudnorm under-shoots on peaky VO) →
   `final.mp4` (H.264 CRF 18, bt709, faststart) + `final_phone.mp4` (720p) → send the phone copy to Hakeem.
7. Deliver (Hard rule 10), write `edit/project.md`, commit sources (never renders/caches: see `video-editor/.gitignore`).

**Talking-head camera moves (2026-12-09):** slow zoom-in + 3 s riser over the opening, slow push on reflective beats
that snaps out on the realization, hard cuts to a closer shot (no gradual zooms) for the final explanation and CTA.
Storytelling reels always; educational/CTA talking heads where the beats fit. Details: `fk-edit-talking-head`.

## Hand-off message

Short: what the reel is, length, format used, which library shots, CTA keyword, anything needing his action
(compliance review, a re-record that would improve it), and where the files are.
