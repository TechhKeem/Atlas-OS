"""Cut one variant: python build_aroll.py v1
Each segment loses its pauses (silences > 0.2 s squeezed to 0.2 s, frame-snapped), gets its own gain to -16 LUFS, and is
encoded to 1080x1920/30 fps. "ovl" segments put the src clip in a rounded card bottom-left over t2 (his silent reaction,
ping-ponged so it never runs out). Output: work/<v>/main.mp4 (picture), vo.wav (audio), map.json (time mapping).
"""
import json, os, re, subprocess, sys
from variants import VARIANTS, R

V = sys.argv[1]; OUT = os.path.join(R, "work", V); os.makedirs(OUT, exist_ok=True)
FPS = 30
SRC = {"src": f"{R}/raw/src.mp4", "t1": f"{R}/raw/t1.mov", "t3": f"{R}/raw/t3.mov", "t2": f"{R}/raw/t2.mov",
       "tsp": f"{R}/../tsp-reel/raw/tsp.mp4"}
CW, CH, CX, CY = 560, 996, 40, 860      # overlay card: bottom-left, clear of his face (right side of t2)
GRADE = "eq=contrast=1.03:saturation=1.05"


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode: sys.exit(r.stderr[-2000:])
    return r.stderr


def silences(src):
    cache = os.path.join(R, "work", f"sil_{src}.json")
    if os.path.exists(cache): return json.load(open(cache))
    err = run(["ffmpeg", "-hide_banner", "-i", SRC[src], "-map", "0:a:0", "-af", "silencedetect=noise=-34dB:d=0.2", "-f", "null", "-"])
    st = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", err)]
    en = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
    sil = list(zip(st, en)); json.dump(sil, open(cache, "w")); return sil


def keep(src, s, e, edge=0.06, gap=0.2):
    """Intervals of [s, e] to keep: inner silences shrink to `gap`, silence at the edges to `edge`."""
    cuts = []
    for a, b in silences(src):
        a, b = max(a, s), min(b, e)
        if b - a <= 0: continue
        if a <= s + 1e-3: cuts.append((s, b - edge))
        elif b >= e - 1e-3: cuts.append((a + edge, e))
        elif b - a > gap: cuts.append((a + gap / 2, b - gap / 2))
    iv, t = [], s
    for a, b in sorted(cuts):
        if a > t: iv.append((t, a))
        t = max(t, b)
    if e > t: iv.append((t, e))
    snap = lambda x: round(x * FPS) / FPS
    iv = [(snap(a), snap(b)) for a, b in iv if snap(b) - snap(a) >= 2 / FPS]
    return iv


def lufs(path):
    err = run(["ffmpeg", "-hide_banner", "-i", path, "-af", "ebur128", "-f", "null", "-"])
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", err)[-1])


# rounded mask + hairline plate for the card (made once)
MASK, PLATE = os.path.join(R, "work", "mask.png"), os.path.join(R, "work", "plate.png")
def rr(w, h, r): return f"geq=lum='if(gt(abs(X-{w}/2),{w}/2-{r})*gt(abs(Y-{h}/2),{h}/2-{r}),if(lte(hypot(abs(X-{w}/2)-({w}/2-{r}),abs(Y-{h}/2)-({h}/2-{r})),{r}),255,0),255)'"
if not os.path.exists(MASK):
    run(["ffmpeg", "-y", "-f", "lavfi", "-i", f"color=white:s={CW}x{CH}", "-vf", f"format=gray,{rr(CW, CH, 34)}", "-frames:v", "1", MASK])
    run(["ffmpeg", "-y", "-f", "lavfi", "-i", f"color=white:s={CW + 8}x{CH + 8}", "-vf", f"format=gray,{rr(CW + 8, CH + 8, 38)}", "-frames:v", "1", PLATE])
# t2 ping-pong (forward, reversed, forward...) so the reaction never runs out
T2PP = os.path.join(R, "work", "t2pp.mp4")
if not os.path.exists(T2PP):
    run(["ffmpeg", "-y", "-i", SRC["t2"], "-filter_complex", f"[0:v]fps={FPS},scale=1080:1920,{GRADE},split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1:a=0,loop=2:32767:0[v]",
         "-map", "[v]", "-an", "-c:v", "libx264", "-crf", "17", "-preset", "fast", "-pix_fmt", "yuv420p", T2PP])

segs, parts, t_out, bg_off = [], [], 0.0, 0.0
for k, (kind, src, s, e) in enumerate(VARIANTS[V]["segs"]):
    iv = keep(src, s, e) if kind != "walk" else [(round(s * FPS) / FPS, round(e * FPS) / FPS)]
    sel = "+".join(f"between(t,{a - s:.4f},{b - s:.4f})" for a, b in iv)
    dur = sum(b - a for a, b in iv)
    part = os.path.join(OUT, f"p{k:02d}.mp4"); raw_a = os.path.join(OUT, f"p{k:02d}.wav")
    trim = ["-ss", f"{s:.3f}", "-t", f"{e - s + 0.1:.3f}", "-i", SRC[src]]
    afil = f"[0:a:0]aselect='{sel}',asetpts=N/SR/TB,aresample=48000,aformat=channel_layouts=stereo,atrim=0:{dur:.4f}[a]"
    run(["ffmpeg", "-y", *trim, "-filter_complex", afil, "-map", "[a]", raw_a])
    g = -16.0 - lufs(raw_a) if kind != "walk" else 3.0
    if kind in ("face", "walk"):
        vfil = f"[0:v]fps={FPS},select='{sel}',setpts=N/{FPS}/TB,scale=1080:1920,{GRADE},trim=0:{dur:.4f}[v]"
        run(["ffmpeg", "-y", *trim, "-i", raw_a, "-filter_complex", vfil + f";[1:a]volume={g:.2f}dB[a]", "-map", "[v]", "-map", "[a]",
             "-c:v", "libx264", "-crf", "17", "-preset", "fast", "-pix_fmt", "yuv420p", "-r", str(FPS), "-c:a", "pcm_s16le", part])
    else:
        vfil = (f"[0:v]fps={FPS},select='{sel}',setpts=N/{FPS}/TB,scale={CW}:{CH},trim=0:{dur:.4f}[c];[2:v]format=gray[m];[c][m]alphamerge[cm];"
                f"[1:v]trim={bg_off:.4f}:{bg_off + dur:.4f},setpts=PTS-STARTPTS[bg];[3:v]format=gray,lut=y=val*0.55[pl0];"
                f"color=white:s={CW + 8}x{CH + 8}:r={FPS}[wh];[wh][pl0]alphamerge[pl];[bg][pl]overlay={CX - 4}:{CY - 4}[b1];[b1][cm]overlay={CX}:{CY},format=yuv420p[v]")
        run(["ffmpeg", "-y", *trim, "-i", T2PP, "-loop", "1", "-i", MASK, "-loop", "1", "-i", PLATE, "-i", raw_a,
             "-filter_complex", vfil + f";[4:a]volume={g:.2f}dB[a]", "-map", "[v]", "-map", "[a]", "-t", f"{dur:.4f}",
             "-c:v", "libx264", "-crf", "17", "-preset", "fast", "-pix_fmt", "yuv420p", "-r", str(FPS), "-c:a", "pcm_s16le", part])
        bg_off += dur
    segs.append(dict(kind=kind, src=src, s=s, e=e, t0=round(t_out, 4), dur=round(dur, 4), iv=iv, gain=round(g, 2)))
    parts.append(part); t_out += dur
    print(f"{k:2d} {kind:4s} {src:4s} {s:7.2f}-{e:7.2f} -> {dur:6.2f}s  (gain {g:+.1f} dB)")

lst = os.path.join(OUT, "parts.txt"); open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-map", "0:v", "-c:v", "copy", os.path.join(OUT, "main.mp4")])
run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-map", "0:a", "-c:a", "pcm_s16le", os.path.join(OUT, "vo.wav")])
json.dump(dict(total=round(t_out, 3), segs=segs), open(os.path.join(OUT, "map.json"), "w"), indent=1)
print(f"{V}: {t_out:.2f}s, {len(parts)} segments")
