"""python cut.py <reel>: cut the lines from raw/<reel>.mp4 with Hakeem's 2026-12-10 rule (cuts <= 0.2 s from the words,
measured on speech energy; pauses > 0.4 s inside a line squeezed to 0.2 s each side). Writes
work/<reel>/aroll.mp4 (full-frame picture, graded), vo.wav (voice), words.json (edit times), lines.json, pieces.json."""
import json, os, subprocess, sys, numpy as np
from plan import REELS
RK = sys.argv[1]; R = REELS[RK]
D = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(D, "..", "raw", f"{RK}.mp4")
O = os.path.join(D, "..", "work", RK); os.makedirs(os.path.join(O, "seg"), exist_ok=True)
PAD, GAP, HOP, FPS = 0.20, 0.40, 0.01, 30
a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", RAW, "-f", "s16le", "-ac", "1", "-ar", "16000", "-"],
                                 capture_output=True).stdout, np.int16).astype(np.float32) / 32768
n = len(a) // 160; db = 20 * np.log10(np.sqrt((a[:n * 160].reshape(n, 160) ** 2).mean(1)) + 1e-9)
db = np.convolve(db, np.ones(3) / 3, "same"); thr = max(np.percentile(db, 10) + 14, db.max() - 42); voiced = db > thr
W = json.load(open(os.path.join(D, f"{RK}.words.json")))["words"]
pieces, words, lines, t = [], [], [], 0.0
for lid, s0, s1, cam, lay in R["lines"]:
    inl = [w for w in W if s0 - 0.3 <= w["start"] < s1]
    nxt = [w["start"] for w in W if w["start"] >= s1]
    s1 = min(nxt[0] - 0.08 if nxt else 1e9, inl[-1]["start"] + 1.3)   # let the last word ring out up to the next word
    seg = voiced[int(s0 / HOP):int(s1 / HOP)]
    runs, cur = [], None
    for j, x in enumerate(seg):
        if x and cur is None: cur = j
        if (not x or j == len(seg) - 1) and cur is not None:
            if j - cur >= 6: runs.append([cur, j])
            cur = None
    tt = lambda j: s0 + j * HOP
    ps, a0, e0 = [], runs[0][0], runs[0][1]
    for r in runs[1:]:
        if (r[0] - e0) * HOP > GAP: ps.append([tt(a0) - PAD, tt(e0) + PAD]); a0 = r[0]
        e0 = r[1]
    ps.append([tt(a0) - PAD, tt(e0) + PAD])
    ps = [[max(s0 - 0.05, round(x * FPS) / FPS), round(y * FPS) / FPS] for x, y in ps]
    l0 = t
    for k, (x, y) in enumerate(ps):
        f = os.path.join(O, "seg", f"{lid}_{k}.mp4")
        if not os.path.exists(f):
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{x:.3f}", "-i", RAW, "-t", f"{y - x:.3f}", "-vf", "fps=30,format=yuv420p",
                            "-c:v", "libx264", "-crf", "16", "-preset", "fast", "-g", "30", "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "1", f], check=True)
        nf = int(subprocess.run(["ffprobe", "-v", "error", "-count_packets", "-select_streams", "v:0", "-show_entries", "stream=nb_read_packets",
                                 "-of", "csv=p=0", f], capture_output=True, text=True).stdout.strip())
        dur = nf / FPS
        for w in W:
            if (x - (0.6 if k == 0 else 0.05)) <= w["start"] < y and w in inl:
                words.append({"text": w["text"], "start": round(t + max(0, w["start"] - x), 3), "end": round(t + min(w["end"], y) - x, 3), "line": lid})
        pieces.append({"file": f, "dur": dur, "start": round(t, 3), "line": lid, "k": k, "src": [x, y]}); t += dur
    lines.append({"id": lid, "cam": cam, "layout": lay, "start": round(l0, 3), "end": round(t, 3)})
    print(f"{lid:8s} {len(ps)}p {t - l0:5.2f}s  {' '.join(w['text'] for w in words if w['line'] == lid)}")
TOTAL = round(t, 3)
ins, fc, va = [], [], []
for i, p in enumerate(pieces):
    ins += ["-i", p["file"]]; d = p["dur"]
    fc.append(f"[{i}:v]setpts=PTS-STARTPTS,trim=duration={d:.4f}[v{i}];[{i}:a]asetpts=PTS-STARTPTS,atrim=duration={d:.4f},apad,atrim=duration={d:.4f}[a{i}]")
    va.append(f"[v{i}][a{i}]")
fc.append("".join(va) + f"concat=n={len(pieces)}:v=1:a=1[vc][ac]")
fc.append("[vc]eq=contrast=1.04:saturation=1.06:gamma=1.0,colorbalance=rs=0.015:bs=-0.015,format=yuv420p[v];[ac]highpass=f=80[a]")
subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", ";".join(fc), "-map", "[v]", "-an", "-r", "30", "-c:v", "libx264", "-crf", "17",
                "-preset", "medium", "-g", "30", "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
                os.path.join(O, "aroll.mp4"), "-map", "[a]", "-ac", "1", "-ar", "48000", os.path.join(O, "vo.wav")], check=True)
json.dump(words, open(os.path.join(O, "words.json"), "w"), indent=0)
json.dump(lines, open(os.path.join(O, "lines.json"), "w"), indent=1)
json.dump(pieces, open(os.path.join(O, "pieces.json"), "w"), indent=0)
print(RK, TOTAL, "s,", len(pieces), "pieces")
