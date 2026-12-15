#!/usr/bin/env python3
"""Make a reel cover image in Hakeem's standard cover-art look (2026-12-13 standard).

Look: one frame of the reel's footage in black and white, with the bold brand title in a charcoal #20252D rounded box,
white Outfit 800, *keyword* in sage #8FD6AE, title ~90 px (never under 80), box top at y 245 (inside the 3:4 profile-grid
crop), face clear. Long titles wrap to 3-4 short lines ("|" between lines) instead of shrinking; if the box reaches his
face, pass --shift to move the shot down (the top is filled with a blurred mirror of the backdrop).

Usage:
  python tools/cover.py <video-or-image> <out.jpg> "THE *4%* RULE|HAS A CATCH" [--at 38] [--size 92] [--shift 0]
         [--zoom 1.0] [--x 0.5]

Check the printed box bottom against his head (look at the output) and re-run with --shift until it clears.
"""
import argparse, json, os, subprocess, tempfile

T = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
ap.add_argument("src"); ap.add_argument("out"); ap.add_argument("title")
ap.add_argument("--at", type=float, default=0.0, help="seconds into the video for the frame")
ap.add_argument("--size", type=int, default=90)
ap.add_argument("--top", type=int, default=245, help="top edge of the title box")
ap.add_argument("--shift", type=int, default=0, help="move the shot down by N px (mirrored fill on top)")
ap.add_argument("--fill", choices=["mirror", "smear"], default="mirror", help="how to fill the top when shifting: mirror the backdrop, or smear the top rows (use when his head is near the top)")
ap.add_argument("--zoom", type=float, default=1.0, help=">1 crops in")
ap.add_argument("--x", type=float, default=0.5, help="horizontal focus 0-1 when zooming")
a = ap.parse_args()
if a.size < 80: print("WARNING: cover titles are never under 80 px (Hakeem's standard); wrap to more lines instead")

tmp = tempfile.mkdtemp()
probe = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=color_transfer",
                        "-of", "csv=p=0", a.src], capture_output=True, text=True).stdout.strip()
tm = ("zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,"
      "zscale=t=bt709:m=bt709:r=tv,format=yuv420p," if probe in ("arib-std-b67", "smpte2084") else "")
z = a.zoom
crop = (f"scale=1080*{z}:1920*{z},crop=1080:1920:(iw-1080)*{a.x}:(ih-1920)*0.5," if z > 1 else "")
grade = "format=gray,eq=contrast=1.1:brightness=0.01"
base = os.path.join(tmp, "bg.png")
fc = f"[0]{tm}scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,{crop}{grade}"
if a.shift > 0:
    top = (f"crop=1080:{a.shift}:0:0,vflip,boxblur=8" if a.fill == "mirror" else
           f"crop=1080:12:0:0,scale=1080:{a.shift},boxblur=20")
    fc += f",split[a][b];[b]{top}[t];[a]crop=1080:{1920 - a.shift}:0:0[m];[t][m]vstack,setsar=1"
subprocess.run(["ffmpeg", "-v", "error", "-y"] + (["-ss", str(a.at)] if a.at else []) + ["-i", a.src, "-frames:v", "1",
               "-filter_complex", fc, base], check=True)

# Render once to measure the box, then again with the box top at --top.
png = os.path.join(tmp, "title.png")
lines = a.title.split("|")
r = json.loads(subprocess.run(["node", os.path.join(T, "title_card.js"), png, "960", str(a.size), *lines],
                              capture_output=True, text=True, check=True).stdout)
h = r["box"][3] - r["box"][1]
r = json.loads(subprocess.run(["node", os.path.join(T, "title_card.js"), png, str(a.top + h // 2), str(a.size), *lines],
                              capture_output=True, text=True, check=True).stdout)
x0, y0, x1, y1 = r["box"]
if x0 < 135 or y0 < 240 or x1 > 945 or y1 > 1680:  # centre 75% of the frame (Hakeem, 2026-12-15; fk-reel rule 18)
    raise SystemExit(f"Cover title box {x0},{y0}-{x1},{y1} leaves the centre-75% safe area (x 135-945, y 240-1680): "
                     "wrap onto more, shorter lines (never under 80 px) and --shift the shot if it reaches his head.")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", base, "-i", png, "-filter_complex", "[0][1]overlay=0:0",
                "-q:v", "2", a.out], check=True)
print(json.dumps({"out": a.out, "box": [x0, y0, x1, y1], "box_width_pct": round((x1 - x0) / 10.8)}))
