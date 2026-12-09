#!/usr/bin/env python3
"""Mix the 3 s opening riser under a finished reel's voice (Hakeem's talking-head brand edit, 2026-12-09).

    python tools/opening_riser.py in.mp4 out.mp4 [--gain -15] [--start 0]

The riser (tools/sfx/riser-3s.mp3) builds over the first 3 s while the picture slowly zooms in, and is cut off by a
0.2 s fade at 3.0 s. Default gain -15 dB puts it well under the voice (voice ~ -14 LUFS). Video is stream-copied.
Run it after finish.sh and before tools/title_card.py (or after; it only touches audio).
"""
import argparse, os, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
ap.add_argument("inp"); ap.add_argument("out")
ap.add_argument("--gain", type=float, default=-15.0, help="riser gain in dB")
ap.add_argument("--start", type=float, default=0.0, help="when the riser starts, seconds")
a = ap.parse_args()

riser = os.path.join(HERE, "sfx", "riser-3s.mp3")
ms = int(a.start * 1000)
fc = (f"[1:a]volume={a.gain}dB,adelay={ms}|{ms},aresample=48000[r];"
      f"[0:a]aresample=48000[v];[v][r]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.89[a]")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.inp, "-i", riser, "-filter_complex", fc,
                "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                "-movflags", "+faststart", a.out], check=True)
print("wrote", a.out)
