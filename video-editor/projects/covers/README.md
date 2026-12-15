# Reel covers (black-and-white footage, bold brand title)

1080x1920 covers for Instagram's "Add cover from camera roll". Footage frame in greyscale; title in a charcoal
`#20252D` box, Outfit 800, white, keyword in sage `#8FD6AE`; box at y 240-250 (inside the 3:4 grid crop), face clear.

**Title size (Hakeem, 2026-12-13, standard):** big like the 4% Rule cover: Outfit 800 at **~90 px** (never under 80 px),
box about 2/3 of the frame width. Long titles wrap onto 3-4 short lines instead of shrinking; if the box then reaches his
head, shift the frame down (fill the top with a blurred mirror of the backdrop/sky) rather than shrink the text.

| Cover | Frame source |
|---|---|
| The 4% Rule Has a Catch | B Roll `IMG_2891.MOV` @ 38 s (hotel room, blazer) |
| Leaving Federal Service? What Happens to Your TSP | Authority `IMG_8802.mov` @ 3 s (rooftop interview), HLG tone-mapped; shifted down 260 px (top filled with mirrored sky) for the 4-line title |
| The Fed Can Shrink Your Retirement Account | B Roll `IMG_7983.mov` @ 1.5 s (Wealth Summit booth), HLG tone-mapped; shifted down 300 px (top filled with mirrored backdrop) so the title clears his head |

**Standard cover art for every reel (2026-12-13).** New covers: `python video-editor/tools/cover.py` (same look, one
command). Upload each to Finished Reels as `<Title> - cover.jpg`.

Rebuild these three by hand: put `bg_<key>.png` + `outfit-latin-800-normal.woff2` next to `c_<key>.html`, run `node shot.js`.
