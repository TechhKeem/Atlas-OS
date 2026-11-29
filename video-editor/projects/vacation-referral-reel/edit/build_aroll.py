"""A-roll: Hakeem's 'Rewards Program' take (vacation referral), tight word-boundary cuts; drops the repeated hook line.
Writes hf/assets/aroll.mp4 (light house grade), vo.wav, words_out.json (output timeline, labelled)."""
import json, os, subprocess
E = os.path.dirname(os.path.abspath(__file__)); PR = os.path.dirname(os.path.dirname(E)); A = os.path.join(E, "hf", "assets")
SRC = os.path.join(PR, "rewards-program", "rewards_program.mp4")
TR = [w for w in json.load(open(os.path.join(PR, "rewards-program", "edit", "transcripts", "rewards_program.json")))["words"] if w["type"] == "word"]
SEGS = [(1.10, 5.70, "hook"), (8.74, 11.62, "name"), (11.80, 16.90, "goal"), (17.12, 22.70, "sent"), (22.86, 25.76, "secret"),
        (25.90, 29.78, "help"), (29.96, 35.48, "refer"), (35.62, 40.78, "reach"), (41.08, 42.80, "simple"), (42.90, 48.88, "outro"),
        (49.38, 51.00, "bye")]
pieces = []
for a, b, lab in SEGS:
    ws = [w for w in TR if a - 0.01 <= w["start"] < b]; cur = a
    for w0, w1 in zip(ws, ws[1:]):
        if w1["start"] - w0["end"] > 0.35:
            pieces.append((cur, min(w0["end"] + 0.10, b), lab)); cur = max(w1["start"] - 0.10, a)
    pieces.append((cur, b, lab))
words, t, vf, af, srcmap = [], 0.0, [], [], []
for i, (a, b, lab) in enumerate(pieces):
    for w in TR:
        if a - 0.01 <= w["start"] < b:
            words.append({"text": w["text"], "start": round(t + w["start"] - a, 3), "end": round(t + min(w["end"], b) - a, 3), "label": lab, "src": w["start"]})
    vf.append(f"[0:v]trim={a}:{b},setpts=PTS-STARTPTS[v{i}]")
    af.append(f"[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st={b - a - 0.02:.3f}:d=0.02[a{i}]")
    srcmap.append([round(t, 3), a, b]); t += b - a
n = len(pieces)
g = ";".join(vf + af) + ";" + "".join(f"[v{i}][a{i}]" for i in range(n)) + f"concat=n={n}:v=1:a=1[v][a];[v]eq=contrast=1.04:saturation=1.06:gamma=1.02,colorbalance=rs=0.02:bs=-0.02,fps=30[vg];[a]apad=pad_dur=6[ap]"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", SRC, "-filter_complex", g, "-map", "[vg]", "-c:v", "libx264", "-crf", "17", "-g", "30",
                "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-an", os.path.join(A, "aroll.mp4"),
                "-map", "[ap]", "-ac", "1", "-ar", "48000", os.path.join(E, "vo.wav")], check=True)
for w in words:
    if w["label"] == "hook" and w["src"] < 2.7:
        w["text"] = {"A": "Hey", ".U.": "you,", "Yeah,": "yeah", "U.": "you."}.get(w["text"], w["text"])
json.dump({"aroll_end": round(t, 3), "srcmap": srcmap, "words": words}, open(os.path.join(E, "words_out.json"), "w"), indent=0)
print(f"{n} pieces, A-roll {t:.2f}s")
