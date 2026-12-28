"""Cut the story from three of his recordings (Drive, Launch Video): 2 Neighbors, Numbers Nobody Gave You (same kitchen, same shirt)
and Simple Retirement Formula. Pauses out, picture flipped (the selfie camera saved it mirrored).
Writes work/cut.mp4, work/vo.wav, work/cut.json.   Usage: python build_cut.py <raw dir> <work dir>"""
import json, subprocess, sys
RAW, W = sys.argv[1:3]
S = [("neighbors", 5.80, 9.68), ("neighbors", 10.19, 11.94), ("neighbors", 12.45, 13.49), ("neighbors", 18.85, 20.21), ("neighbors", 20.57, 23.02),
     ("numbers", 1.40, 4.61), ("numbers", 5.26, 6.39), ("numbers", 6.90, 8.91), ("numbers", 15.74, 18.45),
     ("formula", 8.86, 10.02), ("formula", 10.83, 13.53), ("formula", 14.02, 14.41), ("formula", 20.23, 22.55), ("formula", 32.39, 35.35), ("formula", 35.93, 36.62),
     ("neighbors", 23.74, 26.40), ("neighbors", 26.76, 29.67), ("neighbors", 30.04, 30.42), ("neighbors", 30.62, 31.46)]
A = {8.86: .02}                                                      # starts mid sentence: no lead-in
names = ["neighbors", "numbers", "formula"]; f = lambda t: round(t * 30) / 30
GAIN = {"neighbors": 0, "numbers": 0, "formula": 0}
def loud(n):
    e = subprocess.run(["ffmpeg", "-hide_banner", "-i", f"{RAW}/{n}.mp4", "-af", "highpass=f=80,ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float([l.split()[1] for l in e.splitlines() if l.strip().startswith("I:")][-1])
L = {n: loud(n) for n in names}; print(L)
C = [(n, f(a - A.get(a, .10)), f(b + .12)) for n, a, b in S]
t, fc, segs, va, aa = 0, [], [], "", ""
nv = 0
for i, (n, a, b) in enumerate(C):
    k = names.index(n); face = True
    if face:
        fc.append(f"[{k}:v]fps=30,trim={a-.001:.4f}:{b-.001:.4f},setpts=PTS-STARTPTS,hflip[v{i}]"); va += f"[v{i}]"; nv += 1
    fc.append(f"[{k}:a]atrim={a:.4f}:{b:.4f},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=mono,volume={-18-L[n]:.2f}dB,afade=t=in:d=0.012,afade=t=out:st={b-a-.03:.4f}:d=0.03[a{i}]"); aa += f"[a{i}]"
    segs.append(dict(src=n, a=a, t=round(t, 4), end=round(t + b - a, 4), face=face)); t += b - a
fc.append(f"{va}concat=n={nv}:v=1:a=0,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]"); fc.append(f"{aa}concat=n={len(C)}:v=0:a=1,highpass=f=80[a]")
subprocess.run(["ffmpeg", "-v", "error", "-y"] + sum([["-i", f"{RAW}/{n}.mp4"] for n in names], []) + ["-filter_complex", ";".join(fc), "-map", "[v]", "-c:v", "libx264", "-preset", "veryfast", "-crf", "12",
     "-g", "30", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", f"{W}/cut.mp4", "-map", "[a]", f"{W}/vo.wav"], check=True)
json.dump(dict(dur=round(t, 4), segs=segs), open(f"{W}/cut.json", "w"))
for s in segs: print(s)
