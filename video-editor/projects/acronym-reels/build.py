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
SIZE = 96  # same text size as the original Acronym reel (line pitch ~101px at 1080x1920); block centred, may cover the face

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
# Acronym format: dim the footage so the words stand out (Hakeem, 2026-11-30). Pulls highlights down ~30%
# and adds a light vignette; faces stay readable.
DIM = "curves=all='0/0 0.5/0.36 1/0.72',vignette=angle=PI/5"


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
    png = os.path.join(W, f"{name}.png")
    run(["node", os.path.join(D, "overlay.js"), png, str(c["top"]), str(c["size"]), *c["words"]])
    mus = os.path.join(W, "music.wav"); music(mus)
    gain = loudnorm_gain(mus)
    out = os.path.join(D, "out", f"{name}.mp4")
    run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-loop", "1", "-i", png, "-i", mus,
         "-filter_complex", f"[0:v]{DIM}[d];[d][1:v]overlay=0:0:shortest=1,format=yuv420p[v];[2:a]volume={gain:.2f}dB,alimiter=limit=0.84:level=false[a]",
         "-map", "[v]", "-map", "[a]", "-t", str(DUR), "-c:v", "libx264", "-crf", "18", "-preset", "slow", "-g", "30",
         "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
         "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out])
    print("wrote", out)


if __name__ == "__main__":
    for n in (sys.argv[1:] or REELS): build(n)
