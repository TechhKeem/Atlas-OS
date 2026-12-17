# Reel looks: the rotation of 8 (Hakeem, 2026-12-17)

Views fell when reels looked alike, so Eddy keeps **8 looks in rotation at all times**. Samples:
https://claude.ai/artifact/CNHTf3TwKoFcetcDHqNTQS

**Rotation rule.** Never the same look twice in a row; the 3 reels each day are 3 different looks; all 8 appear at
least once every 3 days. Log each reel's look in its `done` report (`--style <name>`) or notes, and check the last few
before picking. Pick the look that fits the footage and topic. Never cover his face with text.

| # | Look | Fits |
|---|---|---|
| 1 | **Just Cuts** | Raw, honest takes and stories. Tight jump cuts, simple white captions, no graphics. |
| 2 | **Editorial** (spec A below) | Wide shot with room top left. Cinematic, the Whatnot look. |
| 3 | **Half Frame** (spec B below, "Studio White") | His face in the top half. Clean and bright. |
| 4 | **Original Eddy** | The fk-reel / fk-edit-* house style: charcoal caption boxes, sage keyword, punch words, glass number cards, COMMENT / PLAN card. |
| 5 | **Color Doc** (spec D) | Stories, series chapters, events footage. |
| 6 | **Kinetic Type** (spec E) | Hooks, myths, short punchy reels. |
| 7 | **Picture in Picture** (spec F) | Explaining funds, steps, numbers, a chart. |
| 8 | **Notepad** (spec G) | Checklists, "before you retire" steps. |

Silver Doc (black and white) was tried and **dropped** (he didn't like it).

Palette for the new looks (2, 3, 5–8): white, black and charcoal, with silver for 2 and 3 and sage `#5CA581` for 5–8. Exact values: white `#FFFFFF`, silver `#C1C4C8`, soft white `#F6F7F9`, black/charcoal `#14161A`/`#20252D`.
Silver text = a white→silver vertical gradient (`linear-gradient(180deg,#FFF 0%,#F2F3F5 38%,#C1C4C8 100%)` clipped to the text).

## A · Editorial (the Whatnot ad he liked)
- **Font exception (his OK, 2026-12-17):** big titles and captions in **Anton** (condensed, `@fontsource/anton`). Small labels stay Outfit.
- Title: 3 stacked lines of huge silver caps (about 200 px on 1080×1920), top left, each line indented a little more.
  Small Outfit kicker above it ("TSP SERIES · PART 1", letterspaced).
- Footage: wide seated or standing shot with him lower right; top left kept clear for the title. Grade: saturation
  about 0.7, contrast up, slight darkening, dark vignette and a dark band at the top.
- Numbers: one giant silver Anton figure (300+ px) top left with a 2 line Outfit label beside it and a thin silver rule.
- Captions: Anton caps, white, about 90 px, centred in the lower third; the key word in silver. No boxes, no glass cards.

## B · Studio White
- Footage fills the top ~60%; a white panel with 56 px rounded top corners slides up over the bottom.
- Title on the panel: Outfit 300 at ~110 px, charcoal, key words in Outfit 700. Series chip: silver 2 px outline pill.
- Captions: white pill with soft shadow over the footage, Outfit 600; key word with a silver highlighter underline.
- Widget: white card with a light grey border, giant Outfit 700 number, grey label, and a 5 segment progress bar
  (series part or step). Frame him so his face sits in the top half.

## D · Color Doc
- Warm colour grade (saturation up ~15%, slight warmth), light film grain, black cinema bars (~110 px) top and bottom,
  dark gradient at the bottom.
- Top left: "● CHAPTER 1 · <topic>" in letterspaced Outfit, the dot in sage. Series: a white outlined "1 of 5" pill top right.
- Lower third: white letterspaced kicker, Outfit 700 title (~100 px), light Outfit name line.
- Key lines as quotes in Outfit 600 with the key word in sage.

## E · Kinetic Type
- 3–4 stacked lines of Outfit 700 caps (~150 px) over dimmed footage, set in the lower half so his face stays clear;
  one line in sage, one outlined (white stroke, no fill).
- Between clips, a single word slams full screen in charcoal on a sage card, with a short white line under it.
- Fast cuts on the beat of his voice.

## F · Picture in Picture
- Soft white `#F6F7F9` screen: headline in Outfit 700 charcoal (key words sage), then a list or chart of white rounded
  rows (letter tile in charcoal, the one being explained in sage).
- His clip in a rounded bubble (~360×480, white 8 px border, shadow) bottom right, never covering a row.
- Alternate with full screen him + a white card at the top naming the current point.

## G · Notepad
- A lined off-white notepad card (rounded, shadow) in the top ~45%, his footage below fading into it.
- Title in Outfit 700 with a sage highlighter on the key words; items tick off in sage (box fills, line struck through)
  as he covers each one.
