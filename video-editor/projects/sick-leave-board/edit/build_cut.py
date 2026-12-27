"""Cut the recording (his words only, pauses out) -> hf/assets/aroll.mp4, vo.wav, words.json (reel time).
The closing line (Comment PLAN) comes from his "Raise Already Spent" recording: voice only, the board covers the frame."""
import json, os, subprocess
E = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(E)
S = [(3.20, 6.50), (6.67, 7.47), (7.97, 8.80), (9.03, 13.77), (15.60, 19.70), (25.33, 27.97), (30.43, 33.17), (33.87, 35.77),
     (38.70, 39.80), (42.77, 47.43), (48.33, 50.70), (51.23, 53.10), (59.00, 62.33), (62.87, 64.13), (64.43, 65.53), (65.80, 67.60)]
CTA = (30.40, 34.30)
f = lambda t: round(t * 30) / 30
cuts = [("sick", f(a), f(b)) for a, b in S] + [("raise", f(CTA[0]), f(CTA[1]))]
asr = {k: json.load(open(f"{E}/transcripts/{k}.json")) for k in ("sick", "raise")}
words, t, inp, fc, segs = [], 0, ["-i", f"{R}/raw/sick.mp4", "-i", f"{R}/raw/raise.mp4"], [], []
for i, (n, a, b) in enumerate(cuts):
    for w, s, _ in asr[n]:
        if a - 0.35 <= s < b - 0.12: words.append([w, round(t + max(0.03, s + 0.05 - a), 3)])
    k = 0 if n == "sick" else 1
    va, vb = (a, b) if k == 0 else (cuts[i-1][2], cuts[i-1][2] + b - a)  # picture stays on the same take while the card drops away
    fc.append(f"[0:v]trim={va}:{vb},setpts=PTS-STARTPTS,fps=30[v{i}]")
    g = 0 if n == "sick" else GAIN if (GAIN := float(os.environ.get("CTA_GAIN", 0))) else 0
    fc.append(f"[{k}:a]atrim={a}:{b},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=mono,volume={g}dB,"
              f"afade=t=in:d=0.012,afade=t=out:st={b-a-0.03}:d=0.03[a{i}]")
    segs.append([round(t, 3), round(t + b - a, 3)]); t += b - a
n = len(cuts)
fc.append("".join(f"[v{i}][a{i}]" for i in range(n)) + f"concat=n={n}:v=1:a=1[v0x][ax];[v0x]eq=contrast=1.04:saturation=1.04,format=yuv420p[v];[ax]highpass=f=80[a]")
subprocess.run(["ffmpeg", "-v", "error", "-y", *inp, "-filter_complex", ";".join(fc), "-map", "[v]", "-c:v", "libx264", "-crf", "17", "-g", "30",
                "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", f"{E}/hf/assets/aroll.mp4", "-map", "[a]", f"{E}/vo.wav"], check=True)
json.dump({"dur": round(t, 3), "segs": segs, "words": words}, open(f"{E}/words.json", "w"))
for i, s in enumerate(segs): print(i, s, " ".join(f"{w[0]}@{w[1]:.2f}" for w in words if s[0] <= w[1] < s[1]))
