"""Q&A voiceover reel: cut the voice from raw/qa.mov (retakes, the 'grill' slip and the DM line removed).
Intervals are source seconds, set from the silence map (whisper word starts run early). '|' = sentence break,
which gets GAP seconds of room tone; other joins butt together. Writes work/vo.wav (48 kHz mono) + work/map.json."""
import json, os, subprocess
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); W = os.path.join(R, "work")
GAP = 0.12
K = [  # (start, end, sentence_break_after)
    (2.42, 4.28, 0), (4.60, 6.48, 1),                     # What does retirement actually feel like / when you never have to worry about money?
    (7.44, 8.60, 0),                                      # It feels like sleeping with  (cut: "out a grill") -> "sleeping with no alarm"
    (9.66, 10.44, 1),                                     # No alarm.
    (10.97, 11.40, 0), (11.69, 13.15, 1),                 # No, can I afford this this month?
    (15.97, 18.06, 1),                                    # But how do most people actually get there?
    (20.68, 22.47, 0), (22.99, 24.07, 0), (24.28, 24.68, 0), (24.80, 26.03, 0), (26.36, 27.44, 1),  # private pension ... rest of your life.
    (28.53, 30.40, 1),                                    # So what happens when the market crashes?
    (38.62, 40.30, 0), (40.43, 41.53, 0), (41.92, 43.67, 1),  # (2nd take) Absolutely nothing. Your check still comes. The market is irrelevant to you now.
    (45.23, 46.70, 1),                                    # But what if you live longer than expected?
    (47.72, 48.58, 1),                                    # That's the whole point.
    (53.57, 54.53, 0), (54.90, 55.70, 1),                 # The longer you live, the more you collect.
    (56.14, 56.76, 0), (56.83, 57.90, 1),                 # You literally cannot outlive it.
    (58.95, 61.24, 1),                                    # So what does that do to your day to day?
    (62.32, 64.18, 1), (64.64, 65.37, 1), (66.81, 67.98, 1), (68.24, 69.02, 1),  # fear / trip / grandkids / live
    (71.33, 72.52, 1),                                    # How do you set one up?   (cut: "DM me the word pension")
    (76.15, 77.21, 0), (77.68, 78.70, 0),                 # Comment the word plan and let's build yours.
]
src = os.path.join(R, "raw", "qa.mov")
parts, t, segs = [], 0.0, []
for i, (a, b, br) in enumerate(K):
    parts.append(f"[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS,afade=t=in:d=0.015,afade=t=out:st={b-a-0.02:.3f}:d=0.02[s{i}]")
    segs.append(dict(src=[a, b], out=[round(t, 3), round(t + b - a, 3)])); t += b - a
    if br and i < len(K) - 1:
        parts.append(f"anullsrc=r=48000:cl=mono,atrim=0:{GAP}[g{i}]"); t += GAP
order = "".join(f"[s{i}]" + (f"[g{i}]" if br and i < len(K) - 1 else "") for i, (_, _, br) in enumerate(K))
n = order.count("[")
fc = ";".join(parts) + f";{order}concat=n={n}:v=0:a=1,aformat=sample_rates=48000:channel_layouts=mono[a]"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-filter_complex", fc.replace("[0:a]", "[0:a]aformat=sample_rates=48000:channel_layouts=mono,"),
                "-map", "[a]", os.path.join(W, "vo.wav")], check=True)
json.dump(dict(total=round(t, 3), segs=segs), open(os.path.join(W, "map.json"), "w"), indent=1)
print("vo.wav", round(t, 2), "s")
