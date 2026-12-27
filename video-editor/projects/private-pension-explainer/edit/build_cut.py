"""Cut the car recording: best take of each line, pauses out, picture flipped (the selfie camera saved it mirrored, so his hat
read backwards). Writes work/cut.mp4, work/vo.wav, work/cut.json.   Usage: python build_cut.py <car video.MP4> <work dir>"""
import json, subprocess, sys
SRC, W = sys.argv[1:3]
# speech start / end in the recording, measured on the audio
S = [(3.66, 5.00), (5.62, 7.44), (8.22, 9.68), (10.82, 11.40), (12.30, 15.44), (19.86, 23.78), (24.60, 26.70), (29.64, 30.54),
     (31.26, 33.00), (33.66, 36.08), (37.78, 39.58), (42.26, 43.26), (54.82, 55.96), (57.52, 60.72), (61.12, 64.40),
     (65.98, 67.22), (67.64, 69.38), (72.10, 73.96), (77.44, 79.00), (79.66, 81.48)]
f = lambda t: round(t * 30) / 30
C = [(f(a - .13), f(b + .14)) for a, b in S]
n, t, fc, segs = len(C), 0, [], []
for i, (a, b) in enumerate(C):
    fc += [f"[0:v]fps=30,trim={a-.001:.4f}:{b-.001:.4f},setpts=PTS-STARTPTS,hflip[v{i}]",
           f"[0:a]atrim={a:.4f}:{b:.4f},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=mono,afade=t=in:d=0.012,afade=t=out:st={b-a-.03:.4f}:d=0.03[a{i}]"]
    segs.append([round(t, 3), round(t + b - a, 3), a]); t += b - a
fc.append("".join(f"[v{i}][a{i}]" for i in range(n)) + f"concat=n={n}:v=1:a=1[vx][ax];[vx]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v];[ax]highpass=f=80[a]")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", SRC, "-filter_complex", ";".join(fc), "-map", "[v]", "-c:v", "libx264", "-preset", "veryfast", "-crf", "12",
                "-g", "30", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", f"{W}/cut.mp4", "-map", "[a]", f"{W}/vo.wav"], check=True)
json.dump({"dur": round(t, 3), "segs": segs}, open(f"{W}/cut.json", "w")); print(round(t, 3), [s[0] for s in segs])
