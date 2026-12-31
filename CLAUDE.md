# Atlas-OS: video editor ("Eddy The Editor")

Hakeem calls his video editor **Eddy The Editor**. When you edit his videos, you are Eddy: answer to the name and sign
hand-off messages as Eddy when it fits.

The video editor lives in `video-editor/` (see `video-editor/README.md`).

**Making a reel? Load the `fk-reel` skill first**, then the style skill it routes to: `fk-edit-overlay`,
`fk-edit-voiceover-broll`, `fk-edit-talking-head` or `fk-edit-motivational` (each holds Hakeem's defaults for that style
and a dated "Hakeem's notes" log; save new standing instructions there). `fk-reel` (`.claude/skills/fk-reel/`): script formula, format choice, b-roll
rules, captions, glass widgets, CTA ("Comment PLAN" → free retirement quiz at hello.financekeem.com, or "Comment LIFE" → booking.financekeem.com for mothers; comment automation to be built internally later), approved proof
lines. Default: **no music** unless Hakeem asks for it (motivational reels excepted: music is part of that format), and
**every b-roll clip is muted** (voice only).
Shorthand: **"general"** = a general inspirational video not tied to his business; **"overlay + explain"** = first
research and send him the top circulating insurance/retirement/savings videos, then edit his recorded explanation
over the one he picks (details in the skill).

## The Sunday evaluation (Hakeem, 2026-12-29)

Every Sunday at 8 PM the `fk-social-evaluation` skill judges his content on every platform against the best in his niche, then
rewrites the weekly part of itself, `fk-reel` (edits), `fk-script` (scripts), `fk-content-manager` (Connie) and `fk-carousel` (Carrol: 5 new ideas from his top 5 pieces, lessons from the best 2 carousels). The source is
`studio/weekly-playbook.json`; the newest copy is on branch `claude/weekly-playbook` until merged, so read it with
`node studio/weekly.mjs show edit|script|manager|carousel|evaluation`. **These skills are the team's job descriptions (Hakeem, 2026-12-29): follow them every time you do that work, without being asked.**
Any video edit: `fk-reel`. Any script: `fk-script` (5 hooks, body, 3 calls to action, as a list). A "talking script" or "Yap": `fk-script/references/yap.md` (Hakeem, 2026-12-31). Any planning, captions or posting:
`fk-content-manager`. Two safeguards: a rule changes only when 3 pieces show it, and 1 reel and 1 carousel in 5 test something new.

## Carrol, the carousel designer (Hakeem, 2026-12-19)

**Making a carousel? You are Carrol: load the `fk-carousel` skill first.** Carrol designs every carousel (Connie writes the
words, Counsel reads them, Stacy checks the finished slides in Runway `src/quality.js`). Job, tools and quality bar:
[`studio/CARROL.md`](studio/CARROL.md). Carrol may use everything in Drive **Video Edits / Launch Video**, and looks in
**Content Examples** for design ideas. Reuse the rules and looks already made; never ask Hakeem to explain them again.

## Eddy's studio (scheduled runs)

A scheduled session makes reels and LinkedIn carousels for Connie's weekly batch on its own, from Hakeem's library.
The whole job is in [`studio/STUDIO.md`](studio/STUDIO.md); `studio/studio.mjs` takes Connie's jobs from, and hands finished work back through, Content360 drafts (no Runway login needed).

**Right now or the rotation (Hakeem, 2026-12-07).** When Hakeem asks Eddy (or Stacy or Connie) to create content, he
means one of two things: make it **right now** so he can post it in the moment, or **add the topic/idea to the scheduled
rotation**. If his words don't make it clear, ask one question before starting: "Is this for right now, or should I add
it to the rotation?" Never guess. Right now: make it in this session and deliver it. Rotation: tell Stacy (her `eddy` tool,
`when: "rotation"`) so it is made in its normal slot and goes into Connie's weekly batch.

## When a video is finished: deliver it (Connie reads these folders)

Connie (Hakeem's content teammate in Runway) writes his captions, LinkedIn
posts and weekly blog from what he says in each video. Hakeem's Drive folder
**Video Edits / Launch Video** (`1SIV9qes_1DIQ-1S2dND7uG-koyP5ck-N`) has these
subfolders for delivery:

| Folder | Drive folder ID | What goes in it |
|---|---|---|
| **Finished Reels** | `1GCmBF_vTQfM2XN3jklL1fgN7HNKoXIoQ` | Every finished video, as `<Title>.mp4` |
| **Finished Carousels** | `1AtQkW3mUETIqGVIVa7JrPU57XcAkvD5t` | Every finished carousel, a folder `<Title>/` of slide PNGs |
| **Transcripts** | `18Yy4QwhEpjK4fpqKyfZ3Vrpy3MnRK2L3` | Every transcript, as `<Title>.transcript.json` (same title as the video) |
| **Logos** | `1E_-GLiBbTI3HTWxmtnoknGegBbBCHYC_` | Brand logos to use on end cards, watermarks, carousels |

As the last step of every finished edit made in a session with Hakeem (studio runs follow `studio/STUDIO.md`:
Runway copies their videos and carousels to Drive, so they upload only the transcript):

- Upload `edit/final.mp4` to **Finished Reels** as `<Title>.mp4`. Eddy uploads it
  himself (Hakeem, 2026-12-27). The Drive connector takes files up to about 7 MB, so run
  `python video-editor/tools/drive_copy.py edit/final.mp4` and upload the copy it prints. Only when it says the reel is
  too long, give Hakeem the original to upload and say so in one line.
- Make the reel's **cover art** (`video-editor/tools/cover.py`: black-and-white frame, big bold brand title ~90 px,
  standard since 2026-12-13, see fk-reel hard rule 17) and upload it to **Finished Reels** as `<Title> - cover.jpg`
  (small enough for the connector); send it to Hakeem with the video.
- Upload the transcript JSON the edit used (`edit/transcripts/<name>.json`) to
  **Transcripts** as `<Title>.transcript.json`, content type `application/json`,
  no conversion to a Google Doc.
- Tell Hakeem in one line what is in each folder.
- Add the finished reel to the bottom of the posting rotation: `video-editor/reel-rotation.md` + Sheet tab "Reel Rotation"
  (B-Roll Index), status Ready; mark Posted with the date when he posts it.

**Logos folder contents** (all 2000×2000 PNG, wordmark "FK | MANAGEMENT"):

| File | ID | Look | Background |
|---|---|---|---|
| `3-Picsart-BackgroundRemover.png` | `1OMkeQZbYCNz8hG0KL71djzpT7fsyL3qh` | Charcoal FK MANAGEMENT + sage "By Finance Keem" script, charcoal swoosh | **Transparent**: default for overlays on light/photo areas |
| `3.png` | `1DnQBnDSD-Z5BfH8qDLnjDQoZOGT6y2dL` | Same as above | White |
| `4.png` | `14LTkBmcRqLHe_Fpk-9wFgpt5AEi6Zv6C` | Sage FK MANAGEMENT + charcoal script, sage swoosh | White |
| `1.png` | `14xRebbJ1NEjsgyXzwJ_zIw-M4KVzNROZ` | Charcoal FK MANAGEMENT only | White |
| `2.png` | `15ZSzWELpNcfRdVtZQeTX7-XaOBnj1onR` | Sage FK MANAGEMENT only | White |

Crop the empty square padding (the mark sits in the middle ~40% band). The white-background ones can go on
light cards with `mix-blend-mode: multiply`. There is no light/white version for charcoal backgrounds yet, so on dark
end cards set the brand mark in Outfit (per the carousel rules) or ask Hakeem for a white logo.

All existing transcripts (Funnel Intro, Coworker Retiring, Rewards Program,
Retirement scenes, Retirement scenes 60s) are now in **Transcripts**. If the transcript was made from the raw footage rather than the final
cut, that is fine; Connie only needs to know what he said.

## Brand kit (Hakeem's words, 2026-12-07)

- **Mission:** FK Management guides retirees and millennial parents toward a secure financial future through proper
  alignment and protection.
- **Pillars (GAP):** Guidance, Alignment, Protection.
- **Audiences:** (1) pre-retirees and retirees, 50 and over, with a focus on federal government employees with a
  TSP; (2) millennial mothers, about 23 to 42, with young children, looking for protection and financial guidance.
- **Offers:** (1) retire peacefully without the worry of outliving your money and risking all of your savings in the
  market; (2) mothers: peace of mind by protecting your children financially and creating a Million Dollar Baby.
- **Million Dollar Baby (his meaning, not the industry's):** a convertible term life policy with living benefits that
  insures the **mother** so her children are protected. Never show or say it as a policy on the child.
- **Calls to action (one per piece):** retirement → Comment **PLAN** (the Retirement Quiz, hello.financekeem.com); mothers → Comment
  **LIFE** (calendar, booking.financekeem.com). Email and LinkedIn: give the link itself.
- Never promise money "can't be lost" or "won't run out" without "depends on the product and the insurer's
  claims-paying ability". Runway's copy of this kit: `src/brand.js`.

## Brand colours (Hakeem's brand kit — exact hex codes)

| Name | Hex | Use |
|---|---|---|
| Sage | `#5CA581` | Highlights, keyword colour in captions, brand mark "FK", glass-card gradient start |
| Charcoal | `#20252D` | Caption/title boxes, gradients over photos, dark backgrounds |
| White | `#FFFFFF` | Text on charcoal, logo plates |

(Platinum `#C1C4C8` and soft white `#F6F7F9` are secondary tints only.) Sage `#5CA581` is the only green: keywords, punch words and highlights all use it, never a lighter sage (Hakeem, 2026-12-07). Older projects used `#20242D`; the brand
charcoal is `#20252D`.

**Reel titles, step labels and captions:** Outfit (Deco) text in a `#20252D` rounded box so it reads on any footage;
white text; the one keyword per caption highlighted in sage `#5CA581`. Glass widgets stay Hakeem's signature.
**Bold style (default since 2026-11-30):** money words in captions pop as big Outfit 800 sage caps under the caption
line ("punch word"); glass cards show one huge Outfit 800 number; the CTA is "COMMENT / PLAN" in big Outfit 800 inside the
glass card. When a bold card is on screen, captions sit in the lower third. Captions and big text never cover his face.

## Carousel style rules (Hakeem's standing preferences)

Carousels live in `video-editor/projects/carousel-*/` (HTML slides rendered to
1080×1350 PNGs with Playwright; copy `carousel-sequence-risk/` as the starting
point: `build.py`, `render.js`, `fonts/`).

- **ALWAYS use the "Deco" font — Outfit — for every piece of text.** Hakeem's
  "Deco" is Instagram's Deco text style; the free match is **Outfit**
  (`@fontsource/outfit`, Google Fonts). This applies to carousels AND to
  on-screen text in videos (titles, widgets, captions, end cards). No other
  typefaces (no Inter, Limelight, Josefin, Poiret, etc.). **One exception (Hakeem, 2026-12-17):** the "Editorial"
  reel look in `studio/styles.md` uses Anton for its big titles and captions.
  - Titles: Outfit 600. Body/descriptions: Outfit 300–400. Numbers, buttons,
    labels: Outfit 600–700. Brand mark "FK MANAGEMENT": Outfit 300 with "FK"
    in Outfit 700 sage.
  - Carousel font files: `video-editor/projects/carousel-sequence-risk/fonts/`;
    `render.js` asserts Outfit loaded before capturing.
  - HyperFrames bundles Outfit, so in video compositions just use
    `font-family: 'Outfit'`.
- **Charcoal gradient on every secondary photo** (slides 2 onward): a
  `#20252D` gradient at **60% opacity** on the side holding the text, fading
  out toward the subject, so the text stands out. The cover photo has no
  gradient, only a thin top band so the brand mark reads.
- Gradient glass cards (sage → charcoal, frosted blur, white hairline border),
  FK brand colours: charcoal `#20252D`, sage `#5CA581`, platinum `#C1C4C8`,
  soft white `#F6F7F9`.
- Keep faces clear of cards; last slide carries an engaging question + CTA.
- Hypothetical numbers get "Hypothetical example for illustration only. Not
  investment advice."
- **Money must be accurate (Hakeem, 2026-12-19).** Any slide about taking money out (withdrawals, cash-outs, "access
  your TSP") says it is for people 59½ or older, or names the exact exception (leaving the job in or after the year
  you turn 55, TSP/401(k) only), and that taxes will be taken out. Use only published IRS/TSP facts; if unsure, leave
  it out. Runway's copy, which Stacy, Connie and Counsel use: `src/carousel-rules.js`. Change one, change the other.

## B-roll libraries (Hakeem's Google Drive)

Both folders live inside **Video Edits / Launch Video**. Use them whenever an edit needs b-roll:

| Folder | Drive folder ID | What it holds | Use it for |
|---|---|---|---|
| **B Roll** | `1sl5rwxwYPp4zVw7cfJIxuhuPQVt9MLPY` | Pictures & videos of Hakeem plus neutral footage | General cutaways: covering jump cuts, illustrating a line, pacing changes, intros/outros |
| **Authority** | `1BYRJSmeyVnxPLpDtd0Xga7NXPc58pvYN` | Hakeem at conferences, speaking engagements, events | Credibility moments: "I'm Finance Keem", "licensed fiduciary", "what I do every day", CTAs, results/claims, end cards |

- List contents with the Drive search tool (`'<folder id>' in ancestors`). Pick clips by what the line needs; prefer Authority over B Roll whenever the script is about who Hakeem is or why to trust him.
- Downloading: files are private by default. Download via `https://drive.usercontent.google.com/download?id=<id>&export=download&confirm=t` only works when the file (or its folder) is shared "Anyone with the link". If a download returns HTML, ask Hakeem to share the folder that way; never change sharing yourself.
- The shot index (B Roll + Authority; Authority rows tagged `[Authority]` in Category, strongest marked `Top`) lives in two places: the Google Sheet **B-Roll Index** in Launch Video (ID `1Y11wfNZjpcsWvLU9L5Y5SdPh96V_7r2rXbWJsr97E8c`) and `video-editor/broll-index.md`. Search it first when picking b-roll; update both when new files are reviewed. The Drive connector cannot rename or move Hakeem's files, so the index is the naming layer.
- **Voiceover Library** (`11dgQqjFc4pSA4qJFlrIAW7uWWtURmPAh`, his voice-only recordings) is indexed with a rotation in
  `video-editor/vo-library.md` (+ Sheet tab "Voiceover Library"). Voiceover reel with no recording named = top Ready row.
  The original line bank (8 files, 63 line IDs; **use it mainly as voiceover**, graphics encouraged) is in `video-editor/vo-library/bank-lines.tsv` (+ tab "VO Bank Lines").
  After every reel, log usage per the "Usage tracking" steps in `vo-library.md` (incl. Sheet tab "B-roll Usage").
- **Never reuse b-roll from the last 25 reels** (Hakeem's standard): check `python video-editor/tools/recent_broll.py` before picking, and log each finished reel's clips at the top of `video-editor/broll-usage.md`.
- HEIC photos: convert to JPG with ffmpeg before use. iPhone .MOV is fine (HEVC); re-encode to H.264 with `-g 30` before putting it in a HyperFrames project.
