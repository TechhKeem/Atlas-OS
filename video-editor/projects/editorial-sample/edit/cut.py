"""Editorial sample: 4 bank lines cut tight (0.2 s from speech), one pass, light grade. -> work/main.mp4, work/vo.wav, work/map.json"""
import json, os, subprocess
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PIECES = [("truths", 7.44, 11.87, "TRUTH-01"), ("truths", 81.63, 86.57, "TRUTH-07"), ("truths", 62.90, 66.04, "TRUTH-05"), ("close", 53.69, 56.32, "CLOSE-04")]
snap = lambda t: round(round(t * 30) / 30, 4)
ins, fc, iv, off = [], [], [], 0.0
for k, (f, a, b, _) in enumerate(PIECES):
    a, b = snap(a), snap(b); ins += ["-i", os.path.join(R, "raw", f + ".mov")]
    fc.append(f"[{k}:v]trim={a}:{b},setpts=PTS-STARTPTS,eq=contrast=1.04:saturation=1.06,colorbalance=rs=0.02:bs=-0.02[v{k}];"
              f"[{k}:a]atrim={a}:{b},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={b-a-0.03:.3f}:d=0.03[a{k}];")
    iv.append([round(off, 4), round(off + b - a, 4)]); off += b - a
n = len(PIECES); fc.append("".join(f"[v{k}][a{k}]" for k in range(n)) + f"concat=n={n}:v=1:a=1[v][a]")
W = os.path.join(R, "work"); os.makedirs(W, exist_ok=True)
subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", "".join(fc), "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "16",
                "-g", "30", "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-c:a", "pcm_s16le",
                os.path.join(W, "main.mov")], check=True)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(W, "main.mov"), "-c:v", "copy", "-an", os.path.join(W, "main.mp4")], check=True)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(W, "main.mov"), "-vn", "-ac", "1", "-ar", "48000", os.path.join(W, "vo.wav")], check=True)
json.dump({"total": round(off, 3), "pieces": iv, "ids": [p[3] for p in PIECES]}, open(os.path.join(W, "map.json"), "w"))
print("total", round(off, 3), iv)
