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


if __name__ == "__main__":
    for n in (sys.argv[1:] or REELS): build(n)
