# Editorial style sample (2026-12-17)

Hakeem asked for a sample reel in the "Editorial" edit style. Reference: Content Examples "Whatnot" (2026 MENS FASHION ad):
magazine-cover type, huge stacked caps, staggered lines, no box, set into the scene's empty space.

FK version: Outfit 800 squeezed to 78 % width (condensed look, still Outfit), white with one light-sage word, stacked
and staggered; small section kicker ("01 · THE RETIREMENT ISSUE") with a sage rule; the spoken sentence as a small
Outfit 400 line under the headline (the captions). Charcoal fade over the top of the frame for contrast. The selfie is
shifted down 400 px with the wall mirrored + blurred above so the type has room and never touches his face.
Headline lines wipe up on the spoken word; the first headline is fully on screen at frame 0 (it is the title);
black-and-white open via bw_open.py; slow zoom + riser over 0-3 s; hard cuts 1.0/1.08 per line.

Audio: bank lines TRUTH-01, TRUTH-07, TRUTH-05 (Retirement truths) + CLOSE-04, cut 0.2 s from speech. 15.1 s, -13.4 LUFS.
Pipeline: `python edit/cut.py` → ffmpeg shift (see render notes in build_hf.py docstring) → `edit/render.sh`.
Sample only: not in rotation, not uploaded, bank usage not logged until Hakeem approves it as a format.
