"""Download each source once, cut every needed piece (frame-snapped) to work/seg/, delete the raw file.
Bank pieces: H.264 CRF 16 + PCM 48k (picture + voice from the same file, cut together so they stay in sync).
CTA pieces: audio only (those recordings point at the ceiling)."""
import json, os, subprocess, sys
from spec import SRC, CTA_SRC
S = json.load(open("work/spans.json")); os.makedirs("work/seg", exist_ok=True)
URL = "https://drive.usercontent.google.com/download?id={}&export=download&confirm=t"
for src, fid in list(SRC.items()) + list(CTA_SRC.items()):
    need = [(k, i, p) for k, v in S.items() if v["src"] == src for i, p in enumerate(v["pieces"])]
    if all(os.path.exists(f"work/seg/{k}_{i}.{'wav' if k.startswith('CTA') else 'mp4'}") for k, i, _ in need): continue
    raw = f"raw/{src}.mov"
    if not os.path.exists(raw):
        subprocess.run(["curl", "-sL", "-o", raw, URL.format(fid)], check=True)
    for k, i, (a, b) in need:
        a = round(a * 30) / 30; b = round(b * 30) / 30
        if k.startswith("CTA"):
            cmd = ["ffmpeg", "-v", "error", "-y", "-ss", f"{a:.3f}", "-t", f"{b - a:.3f}", "-i", raw, "-vn", "-ac", "1", "-ar", "48000", f"work/seg/{k}_{i}.wav"]
        else:
            cmd = ["ffmpeg", "-v", "error", "-y", "-ss", f"{a:.3f}", "-i", raw, "-t", f"{b - a:.3f}", "-vf", "fps=30,format=yuv420p",
                   "-c:v", "libx264", "-crf", "16", "-preset", "fast", "-g", "30", "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "1", f"work/seg/{k}_{i}.mp4"]
        subprocess.run(cmd, check=True)
    os.remove(raw); print("done", src, len(need), flush=True)
