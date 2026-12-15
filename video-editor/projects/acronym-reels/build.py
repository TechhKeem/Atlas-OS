"""Acronym reels (format: fk-reel §4c acronym variant). Three ~7 s reels: candid silent shots, one vertical acronym
held from frame 1 (sage initials spell the word), soft instrumental bed, b-roll muted.
Usage: python build.py [name ...]   -> out/<name>.mp4
"""
import os, subprocess, sys, json
D = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(D, "..", "clip-library", "raw")
TOOLS = os.path.join(D, "..", "..", "tools")
W = os.path.join(D, "work"); os.makedirs(W, exist_ok=True); os.makedirs(os.path.join(D, "out"), exist_ok=True)
DUR = 7.0
SIZE = 96  # starting size; overlay.js --fit scales the block to fill ~75% of the frame, centred (Hakeem, 2026-12-07)
FIT = 0.75
# The motivational intro (fk-edit-motivational, "The intro"): a thin band of footage on the first line opens to the
# full frame by OPEN_S; the lines build one at a time underneath.
OPEN_S, BAND = 3.8, 60

REELS = {
    "wealth": dict(words="Wake Early Act Learn Trust Habits".split(),
                   top=0, size=SIZE,
                   shots=[("IMG_7083", 5.0, 4.2), ("IMG_8830", 3.0, 2.8)]),
    "freedom": dict(words="Fear Robs Everyone Except Disciplined Obsessed Minds".split(),
                    top=0, size=SIZE,
                    shots=[("IMG_1998", 8.5, 4.2), ("IMG_2857", 4.0, 2.8)]),
    "protection": dict(words="Put Responsibility Over Temporary Excitement Cover The Important Ones Now".split(),
                       top=0, size=SIZE,
                       shots=[("copy_74723B0B", 1.0, 4.2), ("IMG_2881", 12.0, 2.8)]),
    "retire": dict(words="Refuse Everyone's Timeline Invest Rest Early".split(),
                   top=0, size=SIZE,
                   shots=[("IMG_2990", 6.0, 7.0)]),
    "abundance": dict(words="Ambition Beats Uncertainty Never Doubt Action Now Creates Everything".split(),
                      top=0, size=SIZE,
                      shots=[("IMG_8813", 0.3, 4.2), ("copy_8A2EAFA9", 70.0, 2.8)]),
    "impact": dict(words="Invest More Protect And Cherish Tomorrow".split(),
                   top=0, size=SIZE,
                   shots=[("IMG_2211", 4.0, 4.2), ("copy_3E093F54", 6.0, 2.8)]),
    # 2026-12-10 batch (Hakeem's words: Faith, Money, Belief, Power, Purpose)
    "faith": dict(words="Fearless Action In Trusting Him".split(),
                  top=0, size=SIZE,
                  shots=[("IMG_3172", 0.5, 4.2), ("667FF3E9", 0.1, 2.8)]),
    "money": dict(words="Mindset Over Noise Every Year".split(),
                  top=0, size=SIZE,
                  shots=[("IMG_8837", 0.2, 4.2), ("a410c7cc", 1.0, 2.8)]),
    "belief": dict(words="Bold Expectation Leads Into Extraordinary Futures".split(),
                   top=0, size=SIZE,
                   shots=[("IMG_0641", 0.3, 4.2), ("IMG_5659", 1.0, 2.8)]),
    "power": dict(words="Patience Outlasts What Everyone Rushes".split(),
                  top=0, size=SIZE,
                  shots=[("cb891ef8", 0.0, 3.9), ("copy_E643F530", 2.5, 3.1)]),
    "purpose": dict(words="Pray Understand Rise Plan Own Serve Elevate".split(),
                    top=0, size=SIZE,
                    shots=[("IMG_8829", 0.2, 4.2), ("IMG_2191", 0.5, 2.8)]),
}
TONEMAP = "zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p"
GRADE = "eq=contrast=1.04:saturation=1.06:gamma=1.02,colorbalance=rs=0.02:bs=-0.02"
# Acronym format: dim the footage so the words stand out (Hakeem, 2026-11-30), then 10% darker again (2026-12-07).
# Pulls highlights down ~35% and adds a light vignette; faces stay readable.
DIM = "curves=all='0/0 0.5/0.324 1/0.648',vignette=angle=PI/5"


def run(cmd): subprocess.run(cmd, check=True)


def src(key): return os.path.join(RAW, next(f for f in sorted(os.listdir(RAW)) if f.split("__", 1)[1].lstrip("_").startswith(key)))


def is_hlg(p):
    t = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=color_transfer",
                        "-of", "csv=p=0", p], capture_output=True, text=True).stdout.strip().strip(",")
    return t == "arib-std-b67"


def prep_shot(key, ss, dur, out, zoom=1.0):
    """zoom > 1 punches in with the crop anchored to the bottom, which lifts his face clear of the text block."""
    p = src(key)
    zw, zh = round(1080 * zoom / 2) * 2, round(1920 * zoom / 2) * 2
    vf = (TONEMAP + "," if is_hlg(p) else "") + \
        f"scale={zw}:{zh}:force_original_aspect_ratio=increase,crop=1080:1920:(iw-1080)/2:ih-1920,fps=30,{GRADE},format=yuv420p"
    run(["ffmpeg", "-v", "error", "-y", "-ss", str(ss), "-i", p, "-t", str(dur), "-an", "-vf", vf,
         "-c:v", "libx264", "-crf", "16", "-preset", "medium", "-g", "30", "-pix_fmt", "yuv420p",
         "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", out])


def music(out):
    if os.path.exists(out): return
    raw = os.path.join(W, "piano_raw.wav")
    run([sys.executable, os.path.join(TOOLS, "soft_piano.py"), raw, str(DUR + 2), "72"])
    run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af",
         f"lowpass=f=5200,aecho=0.8:0.6:60|120:0.25|0.15,afade=t=in:d=0.15,afade=t=out:st={DUR-0.6}:d=0.6,atrim=0:{DUR}",
         out])


def loudnorm_gain(p):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", p, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    i = [l for l in r.splitlines() if l.strip().startswith("I:")][-1]
    return -14.0 - float(i.split()[1])


def build(name):
    c = REELS[name]
    parts = []
    for k, (key, ss, dur, *z) in enumerate(c["shots"]):
        o = os.path.join(W, f"{name}_{k}.mp4"); prep_shot(key, ss, dur, o, *z); parts.append(o)
    lst = os.path.join(W, f"{name}.txt"); open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
    out = os.path.join(D, "out", f"{name}.mp4")
    mus = os.path.join(W, "music.wav"); music(mus)
    gain = loudnorm_gain(mus)
    run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-i", mus,
         "-filter_complex", f"[1:a]volume={gain:.2f}dB,alimiter=limit=0.84:level=false[a]", "-map", "0:v", "-map", "[a]",
         "-t", str(DUR), "-c:v", "copy", "-c:a", "pcm_s16le", os.path.join(W, f"{name}_base.mkv")])
    intro(os.path.join(W, f"{name}_base.mkv"), c["words"], c["size"], name, out)
    print("wrote", out)


def overlay_png(words, size, png, show=None):
    args = ["node", os.path.join(D, "overlay.js"), png, "0", str(size), f"--fit={FIT}"] + ([f"--show={show}"] if show else []) + list(words)
    return json.loads(subprocess.run(args, check=True, capture_output=True, text=True).stdout.strip().splitlines()[-1])


def intro(base, words, size, name, out, dur=DUR):
    """Dims the footage, opens it from a thin band on the first line, and builds the lines one at a time.
    base: video (any length >= dur) with its audio already mixed. Reusable for any motivational reel."""
    n = len(words)
    pngs, geo = [], None
    for k in range(1, n + 1):
        png = os.path.join(W, f"{name}_l{k}.png"); g = overlay_png(words, size, png, k); geo = geo or g; pngs.append(png)
    cy = geo["lines"][0]
    top0, bot0 = cy - BAND // 2, cy + BAND // 2
    # Line k (0-based) appears at step*k: the whole block is in before the last second.
    step = min(1.0, max(0.25, (dur - 1.5) / max(1, n - 1)))
    ins, chain, prev = ["-i", base], [f"[0:v]{DIM},format=yuv420p[v0]"], "v0"
    ins += ["-f", "lavfi", "-i", f"color=black:s=1080x1920:r=30:d={dur}"] * 2
    chain.append(f"[{prev}][1:v]overlay=x=0:y='{top0}*max(0,1-t/{OPEN_S})-1920':eval=frame[m1]")
    chain.append(f"[m1][2:v]overlay=x=0:y='{bot0}+({1920 - bot0})*min(1,t/{OPEN_S})':eval=frame[m2]")
    prev = "m2"
    for k, png in enumerate(pngs):
        ins += ["-loop", "1", "-t", str(dur), "-i", png]
        end = step * (k + 1) if k < n - 1 else dur + 1
        chain.append(f"[{prev}][{k + 3}:v]overlay=0:0:enable='between(t,{step * k:.3f},{end:.3f})'[t{k}]")
        prev = f"t{k}"
    run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", ";".join(chain) + f";[{prev}]format=yuv420p[v]",
         "-map", "[v]", "-map", "0:a?", "-t", str(dur), "-c:v", "libx264", "-crf", "18", "-preset", "slow", "-g", "30",
         "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
         "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out])


# ---- 2026-12-10 standard (Hakeem): split-black open, acronym ~80% of the frame, words one at a time ----
OPEN0, OPEN1 = 0.25, 1.55      # black doors (left/right halves) slide apart, revealing the footage little by little
W0, W_END = 1.15, 4.6          # first word appears / last word appears; then the full acronym holds to the end
TINT = "drawbox=x=0:y=0:w=iw:h=ih:color=black@0.30:t=fill"   # 30% black tint over the footage (2026-12-10)
NEW = {"faith", "money", "belief", "power", "purpose"}


def build2(name):
    c = REELS[name]; words = c["words"]
    parts = []
    for k, (key, ss, dur, *z) in enumerate(c["shots"]):
        o = os.path.join(W, f"{name}_{k}.mp4"); prep_shot(key, ss, dur, o, *z); parts.append(o)
    lst = os.path.join(W, f"{name}.txt"); open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
    pre = os.path.join(W, f"{name}2")
    run(["node", os.path.join(D, "overlay2.js"), pre, *words])
    mus = os.path.join(W, "music.wav"); music(mus); gain = loudnorm_gain(mus)
    n = len(words); step = (W_END - W0) / max(1, n - 1)
    ins = ["-f", "concat", "-safe", "0", "-i", lst, "-i", mus]
    layers = [f"{pre}_scrim.png"] + [f"{pre}_w{k}.png" for k in range(n)] + [f"{pre}_init.png"]
    for L in layers: ins += ["-loop", "1", "-t", str(DUR), "-framerate", "30", "-i", L]
    ease = lambda T0, T1: f"(1-cos(PI*min(1,max(0,(t-{T0})/{T1 - T0}))))/2"
    fc = [f"[0:v]{TINT}[d]"]
    # scrim fades in with the doors; words fade in one at a time (0.18 s each)
    fc.append(f"[2:v]format=rgba,fade=t=in:st={OPEN0}:d=0.6:alpha=1[l0]")
    cur = "d"; idx = 0
    fc.append(f"[{cur}][l0]overlay=0:0[o0]"); cur = "o0"
    for k in range(n):
        t = W0 + k * step
        fc.append(f"[{3 + k}:v]format=rgba,fade=t=in:st={t:.3f}:d=0.18:alpha=1[w{k}]")
        fc.append(f"[{cur}][w{k}]overlay=0:0[o{k + 1}]"); cur = f"o{k + 1}"
    # black doors: two half-frame panels that slide out left and right
    fc.append(f"color=c=black:s=540x1920:r=30:d={DUR}[dl];color=c=black:s=540x1920:r=30:d={DUR}[dr]")
    fc.append(f"[{cur}][dl]overlay=x='-540*{ease(OPEN0, OPEN1)}':y=0[dd];[dd][dr]overlay=x='540+540*{ease(OPEN0, OPEN1)}':y=0[ee]")
    # sage initials sit on top of everything from frame 0 (the hidden word reads on the black cover)
    fc.append(f"[ee][{3 + n}:v]overlay=0:0,format=yuv420p[v]")
    fc.append(f"[1:a]volume={gain:.2f}dB,alimiter=limit=0.84:level=false[a]")
    out = os.path.join(D, "out", f"{name}.mp4")
    run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", ";".join(fc), "-map", "[v]", "-map", "[a]", "-t", str(DUR),
         "-c:v", "libx264", "-crf", "18", "-preset", "slow", "-g", "30", "-pix_fmt", "yuv420p", "-color_primaries", "bt709",
         "-color_trc", "bt709", "-colorspace", "bt709", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out])
    print("wrote", out)

# ---- v3: Hakeem's posted LEGACY acronym is the model (2026-12-10) ----
DUR3 = 8.0
STEP3 = 1.0          # one line per second, hard cut, line 1 on screen from frame 0
OPEN3 = 3.8          # window opens from the first word out to the full frame (linear), like LEGACY
SHOTS3 = {           # 8 s versions of the v1/v2 shot lists (same clips, same in-points)
    "faith":   [("IMG_3172", 0.5, 5.2), ("667FF3E9", 0.1, 2.8)],
    "money":   [("IMG_8837", 0.2, 5.2), ("a410c7cc", 1.0, 2.8)],
    "belief":  [("IMG_0641", 0.3, 4.2), ("IMG_5659", 1.0, 3.8)],
    "power":   [("cb891ef8", 0.0, 4.8), ("copy_E643F530", 2.5, 3.2)],
    "purpose": [("IMG_8829", 0.2, 5.2), ("IMG_2191", 0.5, 2.8)],
}


def build3(name):
    import json
    c = REELS[name]; words = c["words"]; n = len(words)
    parts = []
    for k, (key, ss, dur, *z) in enumerate(SHOTS3[name]):
        o = os.path.join(W, f"{name}_3_{k}.mp4"); prep_shot(key, ss, dur, o, *z); parts.append(o)
    lst = os.path.join(W, f"{name}3.txt"); open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
    pre = os.path.join(W, f"{name}3")
    info = json.loads(subprocess.run(["node", os.path.join(D, "overlay3.js"), pre, *words], check=True,
                                     capture_output=True, text=True).stdout.strip().splitlines()[-1])
    x0, y0, x1, y1 = info["box"]; x0 -= 4; x1 += 24
    mus = os.path.join(W, "music8.wav"); music8(mus); gain = loudnorm_gain(mus)
    ins = ["-f", "concat", "-safe", "0", "-i", lst, "-i", mus]
    for k in range(n): ins += ["-loop", "1", "-t", str(DUR3), "-framerate", "30", "-i", f"{pre}_l{k}.png"]
    p = f"min(1,T/{OPEN3})"
    # black frame with a window that grows from the first word's box to the full frame
    top, bot = f"{y0}*(1-{p})", f"{y1}+{1920 - y1}*{p}"
    left, right = f"{x0}*(1-{p})", f"{x1}+{1080 - x1}*{p}"
    win = f"between(X,{left},{right})*between(Y,{top},{bot})"
    fc = [f"[0:v]{TINT},hue=s=0:enable='lt(t,0.034)',format=rgba[f]",
          f"color=c=black:s=1080x1920:r=30:d={DUR3},format=gray,geq=lum='255*{win}'[m]",
          "[f][m]alphamerge[fa]",
          f"color=c=black:s=1080x1920:r=30:d={DUR3}[bk]",
          "[bk][fa]overlay=0:0:shortest=1[d]"]
    cur = "d"
    for k in range(n):
        t = k * STEP3
        fc.append(f"[{cur}][{2 + k}:v]overlay=0:0:enable='gte(t,{t:.3f})'[o{k}]"); cur = f"o{k}"
    fc.append(f"[{cur}]format=yuv420p[v]")
    fc.append(f"[1:a]volume={gain:.2f}dB,alimiter=limit=0.84:level=false[a]")
    out = os.path.join(D, "out", f"{name}.mp4")
    run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", ";".join(fc), "-map", "[v]", "-map", "[a]", "-t", str(DUR3),
         "-c:v", "libx264", "-crf", "18", "-preset", "slow", "-g", "30", "-pix_fmt", "yuv420p", "-color_primaries", "bt709",
         "-color_trc", "bt709", "-colorspace", "bt709", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out])
    print("wrote", out, info)


def music8(out):
    if os.path.exists(out): return
    raw = os.path.join(W, "piano_raw8.wav")
    run([sys.executable, os.path.join(TOOLS, "soft_piano.py"), raw, str(DUR3 + 2), "72"])
    run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af",
         f"lowpass=f=5200,aecho=0.8:0.6:60|120:0.25|0.15,afade=t=in:d=0.15,afade=t=out:st={DUR3-0.8}:d=0.8,atrim=0:{DUR3}",
         out])


if __name__ == "__main__":
    if sys.argv[1:2] == ["--v3"]:
        for n in (sys.argv[2:] or sorted(NEW)): build3(n)
        sys.exit()
    if sys.argv[1:2] == ["--v2"]:
        for n in (sys.argv[2:] or sorted(NEW)): build2(n)
        sys.exit()
    for n in (sys.argv[1:] or REELS): build(n)
