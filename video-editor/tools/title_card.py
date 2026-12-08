"""Stamp Hakeem's opening title onto a finished reel: visible from frame 0 (no entrance animation), held through the
hook, then a 0.2 s fade. Look matches his manual posts: solid black box, square corners, white Outfit 300, title case.

Usage: python tools/title_card.py in.mp4 out.mp4 "Line one|Line two" [--y 1330] [--size 76] [--hold 3.0]
--y is the box centre. Default sits at chest height, just under his chin, and inside the 3:4 crop the Instagram
profile grid shows (y 240-1680), so the title also reads on the grid. Move it if it would touch his face.
Audio is copied untouched.
"""
import argparse, json, os, subprocess, tempfile
T = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
ap.add_argument("src"); ap.add_argument("out"); ap.add_argument("title")
ap.add_argument("--y", type=int, default=1330); ap.add_argument("--size", type=int, default=76)
ap.add_argument("--hold", type=float, default=3.0)
a = ap.parse_args()
png = os.path.join(tempfile.mkdtemp(), "title.png")
r = subprocess.run(["node", os.path.join(T, "title_card.js"), png, str(a.y), str(a.size), *a.title.split("|")],
                   check=True, capture_output=True, text=True).stdout
x0, y0, x1, y1 = json.loads(r.strip().splitlines()[-1])["box"]
print("title box", x0, y0, x1, y1)
if y0 < 240 or y1 > 1680: print("WARNING: box leaves the profile-grid crop (y 240-1680)")
if x0 < 40 or x1 > 1040: print("WARNING: box is wider than the frame margins; shorten the line or lower --size")
fo = a.hold - 0.2
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.src, "-loop", "1", "-t", str(a.hold), "-i", png, "-filter_complex",
                f"[1:v]format=rgba,fade=t=out:st={fo}:d=0.2:alpha=1[t];[0:v][t]overlay=0:0:eof_action=pass,format=yuv420p[v]",
                "-map", "[v]", "-map", "0:a?", "-c:v", "libx264", "-crf", "19", "-preset", "slow", "-g", "30",
                "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
                "-c:a", "copy", "-movflags", "+faststart", a.out], check=True)
print("wrote", a.out)
