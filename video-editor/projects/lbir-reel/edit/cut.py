"""LBIR Instagram reel (2026-12-15, illustrated), a-roll: one take, pauses squeezed to 0.22 s (silences found with silencedetect), frame-snapped, one
select/aselect pass. Output: ../work/main.mp4 (graded, 30 fps), ../work/vo.wav, ../work/map.json (kept intervals).
Also crops the three testimonial screenshots he composited at 22.3 s / 25.1 s / 41.0 s into stills for proof cards.
"""
import json, os, re, subprocess
E = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(E); W = os.path.join(R, "work"); A = os.path.join(R, "..", "lbir-ad"); SRC = os.path.join(A, "raw", "src.mp4")
FPS, GAP, EDGE = 30, 0.24, 0.12


def run(c):
    r = subprocess.run(c, capture_output=True, text=True)
    if r.returncode: raise SystemExit(r.stderr[-1500:])
    return r.stderr


err = run(["ffmpeg", "-hide_banner", "-i", SRC, "-af", "silencedetect=noise=-33dB:d=0.18", "-f", "null", "-"])
sil = list(zip(map(float, re.findall(r"silence_start: ([\d.]+)", err)), map(float, re.findall(r"silence_end: ([\d.]+)", err))))
END = float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", SRC]) or 0) if False else 79.56
words = json.load(open(os.path.join(A, "transcripts", "raw.json")))["words"]
S0, S1 = max(0.0, words[0]["start"] - 0.06), min(END, words[-1]["end"] + 0.25)
cuts = []
for a, b in sil:
    a, b = max(a, S0), min(b, S1)
    if b - a <= 0: continue
    if a <= S0 + 1e-3: cuts.append((S0, b - EDGE))
    elif b >= S1 - 1e-3: cuts.append((a + EDGE, S1))
    elif b - a > GAP: cuts.append((a + GAP / 2, b - GAP / 2))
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
json.dump(dict(total=round(dur, 3), iv=iv), open(os.path.join(W, "map.json"), "w"), indent=1)

# proof stills (crop boxes measured on the source frames)
for name, t, crop in [("amanda", 23.0, "506:778:512:134"), ("basim", 25.6, "600:775:432:172"), ("heather", 41.45, "460:795:498:205")]:
    run(["ffmpeg", "-y", "-ss", str(t), "-i", SRC, "-frames:v", "1", "-vf", f"crop={crop}", os.path.join(W, f"p_{name}.png")])
print(f"{len(iv)} pieces, {dur:.2f}s (from {S1 - S0:.2f}s)")
