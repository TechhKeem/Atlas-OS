#!/usr/bin/env python3
"""Template H: "Short reel + text" (Hakeem, 2026-12-13; ref Content Examples "Short Reel & Text").

One candid clip of Hakeem doing something ordinary (wide shot, then a closer punch-in), 10-12 s, with a lot of text on
screen so viewers stay to read: a controversial opener at frame 0, then the value beat. Soft music, no voice.
Brand: Outfit 600 white sentence case in a charcoal box, one sage keyword, text in the chest band (face clear, above
the bottom 700 px Reels UI). Frame 0 black-and-white (bw_open.py), cover via tools/cover.py.

Usage: python build.py <key> [<key> ...]   (keys in REELS)
"""
import json, os, subprocess, sys

H = os.path.dirname(os.path.abspath(__file__))
VE = os.path.abspath(os.path.join(H, "..", ".."))
RAW = os.path.join(VE, "projects", "clip-library", "raw")

REELS = {
    "401k-million": dict(
        title="Your 401(k) Isn't a Retirement Plan",
        cover="YOUR *401(K)* ISN'T A|RETIREMENT PLAN",
        clip="1J7qPpXQE7pEZvR1WFM8pP8-Qu7Mbihq7__copy_813EE23A-906E-42C7-8096-AE288D1862A7.mov",
        key="copy_813EE23A",
        # (src_start, src_end, zoom, focus_y) shots: wide then a closer punch-in, like the reference
        shots=[(0.0, 5.0, 1.0, 0.5), (6.0, 11.0, 1.18, 0.38)],
        cover_at=1.0,
        beats=[
            (0.0, 4.6, "Unpopular opinion:|a *$1 million* 401(k) doesn't|mean you can retire"),
            (4.6, 10.0, "Retirement isn't a balance.|It's a *paycheck*.|Know what your money pays you|every month, after taxes,|for as long as you live."),
        ],
        text_y=1010, size=58,
    ),
}


def run(cmd, **kw):
    return subprocess.run(cmd, check=True, **kw)


def build(k):
    R = REELS[k]
    w = os.path.join(H, "work", k); os.makedirs(w, exist_ok=True)
    out = os.path.join(H, "out"); os.makedirs(out, exist_ok=True)
    src = os.path.join(RAW, R["clip"])
    dur = sum(b - a for a, b, _, _ in R["shots"])
    # 1) picture: shots, light grade
    parts = []
    for i, (a, b, z, fy) in enumerate(R["shots"]):
        p = os.path.join(w, f"s{i}.mp4"); parts.append(p)
        zf = (f",scale=iw*{z}:ih*{z},crop=1080:1920:(iw-1080)/2:(ih-1920)*{fy}" if z > 1 else "")
        run(["ffmpeg", "-v", "error", "-y", "-ss", str(a), "-t", str(b - a), "-i", src, "-an", "-vf",
             f"scale=1080:1920,setsar=1{zf},eq=contrast=1.04:saturation=1.06,fps=30", "-c:v", "libx264", "-crf", "16",
             "-pix_fmt", "yuv420p", p])
    lst = os.path.join(w, "list.txt")
    open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
    pic = os.path.join(w, "pic.mp4")
    run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", pic])
    # 2) text beats
    pngs, boxes = [], []
    for i, (t0, t1, txt) in enumerate(R["beats"]):
        p = os.path.join(w, f"t{i}.png"); pngs.append((p, t0, t1))
        r = run(["node", os.path.join(H, "text.js"), p, str(R["text_y"]), str(R["size"]), txt], capture_output=True, text=True)
        boxes.append(json.loads(r.stdout))
    for b in boxes:
        if b[0] < 40 or b[2] > 1040 or b[3] > 1220:
            print("WARNING text box outside the safe area", b)
    # 3) music: soft piano bed, the only audio
    mus = os.path.join(w, "music.wav")
    run([sys.executable, os.path.join(VE, "tools", "soft_piano.py"), mus, str(dur + 0.5)])
    # 4) composite + mix (-14 LUFS)
    ins = ["-i", pic] + sum([["-loop", "1", "-t", str(dur), "-i", p] for p, _, _ in pngs], []) + ["-i", mus]
    fc, last = "", "[0:v]"
    for i, (_, t0, t1) in enumerate(pngs):
        fc += f"{last}[{i + 1}:v]overlay=0:0:enable='between(t,{t0},{t1 - 0.001})'[v{i}];"; last = f"[v{i}]"
    na = len(pngs) + 1
    fc += (f"[{na}:a]atrim=0:{dur},afade=t=in:d=0.3,afade=t=out:st={dur - 0.8}:d=0.8,"
           f"loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]")
    comp = os.path.join(w, "comp.mp4")
    run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", fc, "-map", last, "-map", "[a]", "-t", str(dur),
         "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", comp])
    # 5) black-and-white first frame (text keeps its colour), phone copy, cover
    final = os.path.join(out, f"{k}.mp4")
    run([sys.executable, os.path.join(VE, "tools", "bw_open.py"), comp, final])
    run(["ffmpeg", "-v", "error", "-y", "-i", final, "-vf", "scale=720:-2", "-c:v", "libx264", "-crf", "23",
         "-c:a", "copy", os.path.join(out, f"{k}_phone.mp4")])
    cov = os.path.join(VE, "projects", "covers", f"{R['title']} - cover.jpg")
    run([sys.executable, os.path.join(VE, "tools", "cover.py"), src, cov, R["cover"], "--at", str(R["cover_at"])])
    print("DONE", k, final, round(dur, 2), "s; cover", cov)


if __name__ == "__main__":
    for k in sys.argv[1:] or REELS:
        build(k)
