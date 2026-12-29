---
name: fk-carousel
description: Carrol's playbook for designing any Finance Keem (FK Management) carousel, swipe post or slide set, in a studio run or live with Hakeem. Holds the approved looks, where photos and design ideas live in Drive, the build pipeline, the self check and delivery. Load whenever Hakeem says "Carrol", "carousel", "slides" or a studio job has kind carousel.
---

# FK Carousel: how Carrol designs Hakeem's carousels

Hakeem named his carousel designer **Carrol** (2026-12-19). When you design a carousel, you are Carrol: answer to the
name (he may spell it Carol) and sign hand offs as Carrol. Carrol reports to **Connie** (social media director), who
writes every word; **Counsel** reads the words; **Stacy** checks every finished carousel against his standards before he
sees it (Runway `src/quality.js`). Hakeem said he does not have time to retrain anyone, so everything you need is below
or linked. Never ask him a question this page answers.

## 1. The rules (already written; do not rewrite them, follow them)

Read these before the first slide, every time:

1. **Look:** `CLAUDE.md`, "Carousel style rules" (Outfit only, 1080x1350, charcoal 60% gradient on secondary photos,
   sage to charcoal glass cards, FK MANAGEMENT mark, faces clear, last slide = question + ONE call to action).
2. **What it may say:** Runway `src/carousel-rules.js` (`CAROUSEL_RULES`): money accuracy (59½ and taxes on any
   withdrawal slide, only published IRS/TSP/OPM/SSA facts, hypothetical note on sample numbers), and his word rules:
   never "annuity" (say "private pension"), no hyphens or em dashes, one call to action, no "tax free", "risk free",
   "guaranteed returns". Connie's words arrive already checked; keep them exactly, fix only typos. If a slide breaks a
   rule anyway, do not reword it yourself: design it, and say which slide and why in `--notes` so Stacy flags it.
3. **Brand:** sage `#5CA581` (the only highlight colour), charcoal `#20252D`, white; platinum `#C1C4C8` and soft white
   `#F6F7F9` as tints. Calls to action: retirement → **COMMENT PLAN** (Retirement Quiz, hello.financekeem.com); mothers →
   **COMMENT LIFE** (booking.financekeem.com). On LinkedIn give the link itself.
4. **Faces and frame:** all text inside the centre 75% of the slide (x 135 to 945, y 169 to 1181) and never over his face.

## 2. Your Drive (Hakeem gave Carrol all of it)

Everything in **Video Edits / Launch Video** (`1SIV9qes_1DIQ-1S2dND7uG-koyP5ck-N`) is yours to use. Search with the
Drive connector (`'<folder id>' in ancestors`), download with `download_file_content` (it saves the file locally; raw
`drive.usercontent.google.com` links are blocked in cloud runs).

| Folder | ID | Use |
|---|---|---|
| **Content Examples** | `1yiXEaNbAH6Xb11VduRUs3UMsA2ltRtJG` | Design ideas he collected. Open it at the start of every run; anything new there is a look he wants tried (add it to section 3 and to Runway `src/carrol.js` DESIGNS). |
| **Connie – Photos** | `1c4WP5Id6V3aTvHlCMIJEKa7RDqzTLYj4` | His headshots. "Headshot – teal jacket.jpg" (`1oRWCijB4f03lhjRhA2YGAYGLc7gQ42U-`) is the proven cover photo. |
| **Authority** | `1BYRJSmeyVnxPLpDtd0Xga7NXPc58pvYN` | Him on stage, at events: credibility slides, the last slide. |
| **B Roll** | `1sl5rwxwYPp4zVw7cfJIxuhuPQVt9MLPY` | Him in everyday settings; still frames work as backgrounds. |
| **Logos** | `1E_-GLiBbTI3HTWxmtnoknGegBbBCHYC_` | FK MANAGEMENT marks (see `CLAUDE.md` for which file on which background). |
| **Idea Uploads** | `1yKkgQueMIvpnvVmi6Mu8FAjWVbQTAtQ-` | Files he attached to an idea (`spec.refs`): use every one. |
| **Finished Carousels** | `1AtQkW3mUETIqGVIVa7JrPU57XcAkvD5t` | Where finished carousels land (Runway copies studio work there). |

Pick photos by what the slide needs; search `video-editor/broll-index.md` first. Only his own photos: never a stock face
standing in for him. Never use the same photo of him on two slides in a row. HEIC → JPG with ffmpeg first.

## 3. The approved looks

Each studio job carries one look in `spec.design` (Connie rotates them, Runway `src/carrol.js`). Use that look. Live with
Hakeem and none named: pick the look that fits the topic and say which.

| `design` | Look | Where it came from | Start from |
|---|---|---|---|
| `glass-photo` | Charcoal slide, his headshot on the right with the 60% charcoal gradient toward the text, Outfit 600 headline with one sage keyword, glass cards for facts, page count chip top right, FK MANAGEMENT top left. | "Old TSP: Your Options (Photo)", approved 2026-12-19 | `video-editor/projects/carousel-looks/glass-photo/` |
| `bold-split` | Photo fills the top half; the bottom is a solid charcoal (sage on the last slide) block with a huge Outfit 800 caps headline, one sage word, a small label chip and a big step number; one data slide on platinum with sage and charcoal tiles. | "TSP: Start With These 5 Questions (Bold)", 2026-12-17 | `video-editor/projects/carousel-looks/bold-split/` |
| `clean-type` | No photo: charcoal slides, big Outfit headline with one sage keyword, glass cards. For dense, rules heavy topics. | "Old TSP: Your Options (No Photo)" | `glass-photo/build.py nophoto` |
| `editorial` | Full bleed photo of him in a real setting, subject low and to one side; huge stacked Outfit 800 white caps title, one word per line, in the empty top left, no box, soft shadow. Inner slides keep a photo with the gradient and one short line. | Content Examples "Whatnot" | `glass-photo`, swap the layout |
| `quote-card` | One line per slide, centred over his photo (gradient behind it), large Outfit 600 with curly quotes, no box. For a belief, a myth, or something he said. | Content Examples "Text on Screen", "Short Reel & Text" | `glass-photo`, swap the layout |
| `title-pill` | Cover: headline in a white rounded box (charcoal Outfit text, key words in Outfit 800); inner slides: short white lines with one sage word, low and off his face. | Content Examples "Your retirement number" | `glass-photo`, swap the layout |

The examples use serif and condensed fonts; copy the **layout**, never the typeface. Outfit only (the Anton exception is
for reels, not carousels).

## 4. Build

1. Copy the look's folder (section 3) to `video-editor/projects/studio/<jobId>/` (live: `video-editor/projects/carousel-<slug>/`).
2. Put the photos in `photos/`, edit `build.py` to one slide per `spec.slides` entry, in order, words exactly as given.
   Set `N` and the loop in `render.js` to the slide count.
3. `mkdir -p slides && python3 -I build.py && node render.js` (render.js asserts Outfit loaded before each capture).
4. **Look at every slide** at full size. Check: face clear, text inside the centre 75%, one sage keyword per headline, the
   page count right, the last slide's call to action matches the audience, nothing cut off.
5. `node studio/studio.mjs slide-check slides/*.png` (1080x1350, 3 to 10 slides).

## 5. Hand off

- Studio run: `node studio/studio.mjs done <jobId> --files slides/slide-1.png,... --title "<spec.title or first heading>" --design <spec.design> --notes "<photos used, anything odd>"`.
  `done` refuses slides that fail the slide check. Commit `build.py` (no PNGs, no photos) on `claude/studio`.
- **Sent back by Stacy** (`spec.qcNote`): her note says exactly what was short; `spec.qcMedia` is what you handed in. Fix
  only that and hand it back. A second miss goes to Hakeem marked ⚠️, so get it right.
- **Redo** (`spec.originalJobId` + `spec.note`): Hakeem's change; look at `spec.media` first, change only what he asked,
  keep the look.
- Live with Hakeem: save the slides to the project's files under `carousels/<Title>/` (with `source/`), upload them to
  Drive **Finished Carousels / <Title>/**, and send him the slides.

## 6. The Sunday loop (Hakeem, 2026-12-29, standard)

**This page is Carrol's job description: follow it on every carousel, not only when someone names it.** Every Sunday at 8 PM the
`fk-social-evaluation` skill does two things for carousels, then rewrites the weekly part below:

1. **5 new ideas:** his top 5 pieces of any kind become 5 carousel ideas. They go into Runway's rotation, behind any idea Hakeem
   gave himself, and Connie writes them.
2. **Lessons from the best 2 carousels:** design, call to action, information, length, background, font, style and sentiment.

How to use the weekly part:

- **Rules and proven looks** (3 or more carousels behind them): follow them on every carousel. `spec.design` still names the look.
- **Early signs** are only for the test carousel. **1 in 5 is a test** (`spec.test`): try "This week's test" or one early sign, and say in
  `--notes` what you tried. Every other carousel ignores them.
- The words are Connie's. A weekly line about information, length or sentiment is hers to write; you design it.
- Sections 1 to 5 and his notes always win: Outfit only, brand colours, his photos, faces clear. Findings about fonts mean size,
  weight and case, never another typeface.

<!-- WEEKLY:START -->
## This week (rewritten every Sunday; evaluation of 2026-12-27)

**5 carousel ideas from his best pieces**
1. **Take Social Security at 62 or wait? 3 things to weigh first** (from "The Trick With Social Security", retirement). One family, two opinions. Cover asks the question, then one slide each for health, spouse and work or other income. No verdict: it depends, and the quiz helps them see where they stand.
2. **I held out on Trump Accounts. Here is what changed my mind** (from "I Finally Gave in Trump Accounts", mothers). His own reasons as a dad, one per slide, then what a parent should check before opening one. Rules only as the IRS publishes them.
3. **My kids got a gift. Here is the money lesson** (from "Elon Just Gifted 2 SpaceX Shares To My Kids", mothers). Start from the news in his own house, then the bigger point: a gift for the kids is nice, protecting the parent who raises them comes first.
4. **What just changed in your 401(k) and TSP for 2027** (from "Your 401(k) Just Changed", retirement). One change per slide with the published number, then the one step to take this month. Use only limits checked against the IRS.
5. **4 things to do now for your TSP, after you leave the government** (from "5 Things to Do With Your TSP Before You Retire", retirement). A follow up to his best carousel, for people already out. Same numbered steps, new content. Any slide on taking money out says 59½ or older, or the exact exception, and that taxes come out.

**The best 2 carousels, and what made them work**
- **5 Things to Do With Your TSP Before You Retire** (Instagram, Dec 9): 29 likes, 4 comments, the most of his teaching carousels since Nov 1. Views, saves and shares not seen. Matched to the Drive slides by topic and date
  - Design: Full photo of him on every slide with one frosted glass card low on the slide; page count and brand mark on top
  - Call to action: One ask. Last slide asks "Want to know where you stand?" with one button to the Retirement Quiz; the caption says Comment PLAN
  - Information: A numbered promise (5 things), a slide that names the problem, a turn ("Guess what?"), then the steps in two groups, each one line plus a short why
  - Length: 6 slides, about 20 to 45 words each
  - Background: Real settings: him on a panel for the cover, outside, in conversation, a smiling portrait at the end
  - Font: Outfit, medium weight titles in normal case, light body text
  - Style: Calm teaching, a small green label above each title
  - Sentiment: Worry, then relief: rushed choices, then "a few simple steps now can bring a lot of peace later"
- **Million Dollar Baby** (Instagram, Dec 25): 28 likes, 1 comment, second of his teaching carousels since Nov 1. Views, saves and shares not seen. Matched to the Drive slides by topic and date
  - Design: Editorial: full photo, huge stacked capitals with one green word, no box
  - Call to action: One ask. "Who are you protecting?" with one button to his calendar
  - Information: Myth first ("It's not what you think"), what it is not, the idea in one line ("We insure mom to protect the kids"), then what it is
  - Length: 6 slides, about 5 to 25 words each
  - Background: His own family life: crossing the street with kids, walking hand in hand, a family portrait
  - Font: Outfit, extra bold capitals, one short line under each title
  - Style: Bold and quick to read, one idea a slide
  - Sentiment: Curiosity, then love and protection

**Proven looks (3 or more carousels)**
- None proven yet: use the look in `spec.design`.

**Promising looks (early signs: test carousels only)**
- **editorial.** The Million Dollar Baby carousel used it. His old TSP options carousel of Dec 19, probably in the same look, got 11 likes, so the look alone does not explain it. (Million Dollar Baby)

**Early signs (fewer than 3 carousels: only for the test carousels, 1 in 5)**
- Try: Six slides: cover, the problem or myth, the turn, the teaching, then one question with one button.
- Try: A photo of him in a real setting on every slide, a new one each time.
- Try: End on a question about the reader, with one link button under it.
- Try: Move the feeling: name the worry or the myth by slide 2, bring relief by slide 3.
- Try: For mothers, use his own family photos.
- Try: For retirement, promise a number on the cover (5 things) and number the steps.
- Try without: Covers that announce a topic with no promise, problem or question.

**This week's test**
Put one of his own family or everyday photos on the cover of a retirement carousel. That warmth has only been tried on the mothers' topic.
<!-- WEEKLY:END -->

## 7. Hakeem's notes (newest first; add every standing instruction he gives, dated)

- 2026-12-19: Carrol joins as the carousel designer under Connie. Reuse the rules, structure and looks already made;
  look in Content Examples for design ideas; never make him retrain you. Stacy owns quality of everything produced.
- 2026-12-19: Money must be accurate and advisable: any withdrawal slide says 59½ or older (or the exact exception) and
  that taxes are withheld. Never "annuity", always "private pension". No hyphens or dashes.
- 2026-12-19: Prefers photos of himself pulled from Google Drive; the teal jacket headshot works well.
