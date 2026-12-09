#!/usr/bin/env python3
"""Black-and-white opening for a finished reel (Hakeem's grid look, 2026-12-09).

    python tools/bw_open.py in.mp4 out.mp4 [--dur 0.02]

The footage is black and white at frame 0 and fades to full colour by --dur seconds (0.02 s; at 30 fps that is frame
0 grey, frame 1 full colour), so every reel's first frame matches on the Instagram grid. The title keeps its brand
colours: on frame 0, pixels in the sage family (#5CA581 / #8FD6AE, hue ~130-170 deg, clearly saturated) keep their
colour; white text and charcoal/black boxes are neutral already. Audio is copied.

Reels stamped with tools/title_card.py already get this (the grey is applied under the title), so use this only for
reels whose title is baked into the render (HyperFrames titles, acronym/quote text).
"""
import argparse, os, subprocess, tempfile
import numpy as np
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument("inp"); ap.add_argument("out")
ap.add_argument("--dur", type=float, default=0.02)
a = ap.parse_args()

tmp = tempfile.mkdtemp()
f0 = os.path.join(tmp, "f0.png")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.inp, "-vf", "select=eq(n\\,0)", "-frames:v", "1", f0], check=True)
rgb = np.asarray(Image.open(f0).convert("RGB")).astype(np.float32) / 255
mx, mn = rgb.max(2), rgb.min(2)
sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
d = np.maximum(mx - mn, 1e-6)
h = np.where(mx == r, (g - b) / d % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
# Sage text/accents: pixels within a tight RGB distance of the brand sages (flat-coloured text, not footage).
SAGES = np.array([[0x5C, 0xA5, 0x81], [0x8F, 0xD6, 0xAE]], np.float32) / 255
dist = np.min(np.linalg.norm(rgb[..., None, :] - SAGES, axis=-1), axis=-1)
keep = dist < 0.09
grey = (0.2126 * r + 0.7152 * g + 0.0722 * b)[..., None].repeat(3, 2)
out = np.where(keep[..., None], rgb, grey)
Image.fromarray((out * 255 + 0.5).astype(np.uint8)).save(os.path.join(tmp, "bw.png"))
print(f"kept {keep.mean() * 100:.2f}% of pixels in colour (sage)")

# Grey frame laid over the video for the first --dur seconds, fading out across it.
fps = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=r_frame_rate",
                      "-of", "csv=p=0", a.inp], capture_output=True, text=True, check=True).stdout.strip()
num, den = (int(x) for x in fps.split("/"))
fd = den / num
alpha = f"if(lt(T,{fd / 2}),1,max(0,1-T/{a.dur}))"   # frame 0 fully grey, then fade over --dur
fc = (f"[1:v]format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='255*{alpha}'[g];"
      f"[0:v][g]overlay=0:0:eof_action=pass,format=yuv420p[v]")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.inp, "-loop", "1", "-framerate", fps, "-t", str(max(a.dur, fd) + fd),
                "-i", os.path.join(tmp, "bw.png"), "-filter_complex", fc, "-map", "[v]", "-map", "0:a?",
                "-c:v", "libx264", "-crf", "18", "-preset", "slow", "-g", "30", "-pix_fmt", "yuv420p",
                "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
                "-c:a", "copy", "-movflags", "+faststart", a.out], check=True)
print("wrote", a.out)
