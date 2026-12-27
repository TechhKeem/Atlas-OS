---
name: reels-edit
description: Eddy's idea library of 32 reel styles (from the open-source reels-edit pack), fitted to Finance Keem's rules. Use when planning any FK reel that needs a fresh look, a stronger hook, better graphics per line, or a "3 tips" list, split-screen explainer or words-behind-the-head look, and when Hakeem names one of these styles. Load fk-reel and its style skill first; their rules win.
---

# Reels Edit: how Eddy uses it

Hakeem sent this pack on 2026-12-27 so Eddy has more to draw on. It is by ryansimmpson (MIT licence), copied at commit
`811b5a5`. `styles/<name>/GUIDE.md` is each style's guide, unchanged; `docs/` or `reference/` beside it hold the details.

**It gives ideas and craft, not house rules.** `fk-reel`, the `fk-edit-*` skills, `studio/STUDIO.md` and Hakeem's words
always win. The guides are written for other people's brands; read them through the table below.

## Hakeem's rules beat the guides

| The guides say | Eddy does |
|---|---|
| Orange or amber accent; Inter, Montserrat, serif italics | Sage `#5CA581`, charcoal `#20252D`, white; Outfit only (Anton only in the Editorial look) |
| No title card, open on a full-colour face | Black-and-white first frame with the bold title already on it (hard rules 11, 13, 17) |
| Music and sound effects on most styles | Music only where fk-reel or STUDIO.md allows it; b-roll always muted |
| "No hard cuts", film burns, slow scene pushes | Hard cuts on his words, as in the style skills. No film burns |
| No captions in some styles | Captions always on |
| Speed the voice up 1.08x | Never change the speed of his voice |
| Text box x 100-980, y 270-1590 | Stay inside **both** boxes, see "Phone check" |
| "Follow" or no call to action | Comment PLAN or LIFE by audience; series and recruiting endings per STUDIO.md |
| Make pictures with a Gemini or OpenAI key | Don't. It costs money and no key is set. Use his library, FK animations, or licensed stock under the STUDIO.md rules |

Compliance is unchanged: "private pension account", approved proof lines, disclaimers, no invented numbers.

## Use these five habits on every reel

1. **One sentence, one picture idea.** Before building, write a table: time, words, what the viewer sees, what happens on which
   word. If a row only says "caption", it isn't done. Draw the thing the line is about (a pension check shrinking, a
   clock running, three jars filling), and make it act on the word. (`styles/podcast-clip-styles/docs/METHOD.md`)
2. **Open on his strongest line**, even if he said it in the middle. Read the kept lines top to bottom as one script; drop any
   line that would fit any video. The title on frame 0 is 8 words or fewer and promises only what the reel pays off.
   (`styles/long-video-to-reels/reference/moments.md`)
3. **Never the same layout twice in a row**, and one set of words at a time: captions step aside while big text says the same words.
4. **Something new every 2 to 4 seconds**, but leave a number or list up long enough to read.
5. **Prove it before handing it in.** Transcribe the finished file and compare it with the planned words. A missing word just
   before a cut is a clipped ending: fix it.

## Phone check (every reel)

Hakeem's box is x 135-945, y 240-1680. On a phone the app also covers part of that: its buttons sit right of x 890 below
y 1150, and the handle and caption sit below y 1590. So keep words, numbers and card edges at **x 135-945, y 270-1590, and
left of x 890 below y 1150**. Then look at every tile of:

```bash
python video-editor/tools/phoneview.py edit/final.mp4 --n 8 -o edit/phone.jpg     # needs opencv-python-headless, numpy
```

## Which style for which job

Take the layout and the idea, then build it in Eddy's own pipeline (`fk-reel` §7) in FK colours and Outfit.

| Job | Borrow from | How it fits Hakeem |
|---|---|---|
| `three-tips`, "5 things" | `numbered-list-overlay` | Title and numbered list above his head from the start; each name lights up sage as he says it, with one example card. Needs wall above his head |
| `talking-head` that explains steps, or no room for text on his shot | `split-screen-whiteboard`, `demo-board-shorts` | Graphic on the top half, his face in the bottom half: his own split-screen rule, done well. Lift the board away 2 or 3 times so he fills the frame |
| `myth-vs-fact`, one strong point | `podcast-clip-styles` | One scene per sentence, each with its own picture |
| `overlay`, news, "look at this headline" | `video-on-top-reaction` | About half the reel is just him. His corner-card spec in `fk-edit-overlay` stays the default |
| `voiceover-broll` with a list | `faceless-broll-reel` (listicle) | Real pages (tsp.gov, irs.gov) scrolling in a card over his b-roll. His face still opens the reel |
| Bold hook line on a plain wall | `giant-text-behind-head`, `black-stage-pop-out` | Big Outfit 800 words behind his head. Only with a clean cutout (below) |
| Long recording, many reels | `long-video-to-reels` | How to pick the 3 to 5 best moments |

Leave alone unless Hakeem asks: the glass, neon, chrome, scrapbook, flower, museum, dream-landscape and product-launch styles
(off brand) and the `youtube-*` ones (wide video). In the studio's daily mix, use this table for the reel that is in
"another style". Editorial and Studio White keep their places.

## Running a style's own engine (optional)

Most engines need a Mac. Eddy works on Linux, so building in his own pipeline is the normal way. To try an engine or read its code:

```bash
bash video-editor/tools/reels_edit.sh podcast-clip-styles      # one or more style names
```

It downloads the exact version that was reviewed, refuses anything else, and installs only the styles named for this session.
**Never run the pack's own full `install.sh`** or `git pull` a newer version: that also swaps the HyperFrames skills Eddy relies on,
and a newer version has not been reviewed.

Tried on Eddy's kind of machine, 2026-12-27:

| Works | Checked how |
|---|---|
| `faceless-broll-reel` listicle | Full 13 s sample rendered, -14 LUFS (about 2 minutes) |
| `podcast-clip-styles` | A sample film built and its stills looked at; full render not run |
| `dreamy-landscape-explainer` | Sample film builds; not rendered |
| `split-screen-whiteboard`, `numbered-list-overlay` | Commands start; not run on real footage |

The Mac-only cutout (`swiftc`, Apple Vision) does not run here. The Linux one (`podcast-clip-styles/tools/matte.py`) did badly on a
busy selfie: it kept a second person and put holes in his white shirt. Use it, or `hyperframes remove-background`, only on a
plain background, and look at the check sheet. If it isn't clean, don't put words behind him.

## Hakeem's notes (append new standing instructions here, dated)

- 2026-12-27: Sent the pack: "give it to Eddy so he can have the context and understanding to produce better content."
