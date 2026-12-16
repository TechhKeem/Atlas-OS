"""Moms LIBR (2026-12-16): one take, two CTA endings. A = "link in bio" (raw/a.mp4), B = "Comment LIFE" (raw/b.mp4).
Tight cut (Hakeem's rule 14): pauses > 0.4 s squeezed to 0.2 s each side, head/tail 0.2 s from the words, frame-snapped,
one select/aselect pass. Output per version: work/<v>/main.mp4 (graded), vo.wav, map.json.
Usage: python edit/cut.py a|b
"""
import json, os, re, subprocess, sys
E = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(E)
V = sys.argv[1]; SRC = os.path.join(R, "raw", f"{V}.mp4"); W = os.path.join(R, "work", V); os.makedirs(W, exist_ok=True)
FPS, PAD = 30, 0.2


def run(c):
    r = subprocess.run(c, capture_output=True, text=True)
    if r.returncode: raise SystemExit(r.stderr[-1500:])
    return r.stderr


words = [w for w in json.load(open(os.path.join(R, "transcripts", f"{V}.json")))["words"] if w["type"] == "word"]
END = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", SRC], capture_output=True, text=True).stdout)
err = run(["ffmpeg", "-hide_banner", "-i", SRC, "-af", "silencedetect=noise=-32dB:d=0.4", "-f", "null", "-"])
sil = list(zip(map(float, re.findall(r"silence_start: ([\d.]+)", err)), map(float, re.findall(r"silence_end: ([\d.]+)", err))))
S0 = max(0.0, words[0]["start"] - 0.05); S1 = min(END, words[-1]["end"] + PAD)
cuts = []
for a, b in sil:
    a, b = max(a, S0), min(b, S1)
    if b - a > 2 * PAD: cuts.append((a + PAD, b - PAD))
iv, t = [], S0
for a, b in sorted(cuts):
    if a > t: iv.append((t, a))
    t = max(t, b)
if S1 > t: iv.append((t, S1))
snap = lambda x: round(x * FPS) / FPS
iv = [(snap(a), snap(b)) for a, b in iv if snap(b) - snap(a) >= 2 / FPS]
dur = sum(b - a for a, b in iv)
sel = "+".join(f"between(t,{a:.4f},{b:.4f})" for a, b in iv)
run(["ffmpeg", "-y", "-i", SRC, "-filter_complex",
     f"[0:v]select='{sel}',setpts=N/{FPS}/TB,eq=contrast=1.04:saturation=1.06,colorbalance=rs=0.02:bs=-0.02,format=yuv420p[v];"
     f"[0:a]aselect='{sel}',asetpts=N/SR/TB,aresample=48000,aformat=channel_layouts=stereo[a]",
     "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "17", "-preset", "fast", "-g", "30", "-r", str(FPS), "-c:a", "pcm_s16le",
     os.path.join(W, "cut.mov")])
run(["ffmpeg", "-y", "-i", os.path.join(W, "cut.mov"), "-map", "0:v", "-c", "copy", os.path.join(W, "main.mp4")])
run(["ffmpeg", "-y", "-i", os.path.join(W, "cut.mov"), "-map", "0:a", "-c", "copy", os.path.join(W, "vo.wav")])
os.remove(os.path.join(W, "cut.mov"))
json.dump(dict(total=round(dur, 3), iv=iv), open(os.path.join(W, "map.json"), "w"), indent=1)
print(f"{V}: {len(iv)} pieces, {dur:.2f}s (from {S1 - S0:.2f}s)")
