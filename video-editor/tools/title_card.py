"""Stamp Hakeem's opening title onto a finished reel: visible from frame 0 (no entrance animation), held through the
hook, then a 0.2 s fade. Look (2026-12-10 standard): bold brand title, charcoal rounded box, white Outfit 800, *word* in
sage; it stays in colour over the black-and-white first frame. TITLE_STYLE=light = old black box / Outfit 300.

Usage: python tools/title_card.py in.mp4 out.mp4 "Line one|Line two" [--y 1330] [--size 90] [--hold 3.0]
--y is the box centre. Default sits at chest height, just under his chin, and inside the 3:4 crop the Instagram
profile grid shows (y 240-1680), so the title also reads on the grid. Move it if it would touch his face.
Audio is copied untouched.
Black-and-white open (2026-12-09): the footage under the title is black and white at frame 0 and back to full colour
by 0.02 s (frame 1 at 30 fps), so the grid looks cohesive; the title itself keeps its colours. --no-bw turns it off.
"""
import argparse, json, os, subprocess, tempfile
T = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
ap.add_argument("src"); ap.add_argument("out"); ap.add_argument("title")
ap.add_argument("--y", type=int, default=1330); ap.add_argument("--size", type=int, default=90)
ap.add_argument("--hold", type=float, default=3.0)
ap.add_argument("--bw", type=float, default=0.02, help="black-and-white open length, s")
ap.add_argument("--no-bw", action="store_true")
a = ap.parse_args()
png = os.path.join(tempfile.mkdtemp(), "title.png")
r = subprocess.run(["node", os.path.join(T, "title_card.js"), png, str(a.y), str(a.size), *a.title.split("|")],
                   check=True, capture_output=True, text=True).stdout
x0, y0, x1, y1 = json.loads(r.strip().splitlines()[-1])["box"]
print("title box", x0, y0, x1, y1)
SAFE = (135, 240, 945, 1680)  # centre 75% of the frame (Hakeem, 2026-12-15; fk-reel hard rule 18)
if x0 < SAFE[0] or y0 < SAFE[1] or x1 > SAFE[2] or y1 > SAFE[3]:
    raise SystemExit(f"Title box {x0},{y0}-{x1},{y1} leaves the centre-75% safe area (x 135-945, y 240-1680). "
                     "Wrap it onto more, shorter lines (never under 80 px) or move --y; keep it off his face.")
fo = a.hold - 0.2
# frame 0 grey (t < half a frame), then saturation ramps to 1 by --bw seconds
bw = "null" if a.no_bw else f"hue=s='if(lt(t,0.016),0,min(1,t/{a.bw}))'"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.src, "-loop", "1", "-t", str(a.hold), "-i", png, "-filter_complex",
                f"[1:v]format=rgba,fade=t=out:st={fo}:d=0.2:alpha=1[t];[0:v]{bw}[b];[b][t]overlay=0:0:eof_action=pass,format=yuv420p[v]",
                "-map", "[v]", "-map", "0:a?", "-c:v", "libx264", "-crf", "19", "-preset", "slow", "-g", "30",
                "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
                "-c:a", "copy", "-movflags", "+faststart", a.out], check=True)
print("wrote", a.out)
