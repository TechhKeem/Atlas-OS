#!/usr/bin/env python3
"""Make a copy of a finished reel small enough for Eddy to put in Drive himself.

The Drive connector takes files up to about 7 MB. This squeezes a reel under that at the same 1080x1920 size, in two
passes, and prints the file reference to pass to the connector. The full-quality final.mp4 is never changed.

Usage:
  python tools/drive_copy.py <final.mp4> [out.mp4]

Then call the Drive create_file tool with the printed base64Content, contentMimeType video/mp4 and
disableConversionToGoogleType true. Keep the file under /home/user: the connector refuses files in /tmp.
"""
import argparse, hashlib, os, subprocess, sys, tempfile

LIMIT = 6_900_000      # bytes; 6.8 MB went through on 2026-12-27, 22 MB was refused with "about 7 MB"
AUDIO = 96_000         # bits a second
FLOOR = 700_000        # below this picture rate the copy starts to look soft

ap = argparse.ArgumentParser()
ap.add_argument("src"); ap.add_argument("out", nargs="?")
a = ap.parse_args()
src = os.path.abspath(a.src)
out = os.path.abspath(a.out or os.path.splitext(src)[0] + "-drive.mp4")
if out == src: sys.exit("The copy can't replace the original.")
if out.startswith("/tmp/"): sys.exit("Save the copy under /home/user: the Drive connector refuses files in /tmp.")

if os.path.getsize(src) <= LIMIT:
    out = src
else:
    secs = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                          "-of", "csv=p=0", src]))
    rate = int(LIMIT * 8 * 0.97 / secs) - AUDIO
    if rate < FLOOR:
        sys.exit(f"{secs:.0f} s is too long to fit under 7 MB and still look good. Ask Hakeem to upload the original.")
    with tempfile.TemporaryDirectory() as tmp:
        enc = ["ffmpeg", "-v", "error", "-y", "-i", src, "-c:v", "libx264", "-preset", "slower", "-pix_fmt", "yuv420p",
               "-b:v", str(rate), "-passlogfile", os.path.join(tmp, "pass")]
        subprocess.run(enc + ["-pass", "1", "-an", "-f", "null", os.devnull], check=True)
        subprocess.run(enc + ["-pass", "2", "-c:a", "aac", "-b:a", str(AUDIO), "-movflags", "+faststart", out], check=True)
    if os.path.getsize(out) > LIMIT: sys.exit(f"The copy is still {os.path.getsize(out)} bytes; not small enough.")

digest = hashlib.sha256(open(out, "rb").read()).hexdigest()
print(f"{out} ({os.path.getsize(out) / 1e6:.1f} MB)\nbase64Content: sha256:{digest}:{out}")
