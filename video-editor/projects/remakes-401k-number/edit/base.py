"""python base.py <reel>: picture base = his full-frame talking head, switching to the "cut-out" set on lines whose
layout is "cut" (MODNet matte; Hakeem at 60 % scale, bottom centre, on a charcoal set with a soft sage glow and a faint
grid; the top half is left free for the evidence / math cards). -> work/<reel>/base.mp4"""
import json, os, subprocess, sys, numpy as np
RK = sys.argv[1]; O = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "work", RK)
W, H, SC = 1080, 1920, 0.60
bg = os.path.join(O, "..", "set_bg.png")
if not os.path.exists(bg):
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    c0 = np.array([0x20, 0x25, 0x2D], np.float32); c1 = np.array([0x14, 0x18, 0x1E], np.float32); sage = np.array([0x5C, 0xA5, 0x81], np.float32)
    img = c0 + (c1 - c0) * (y / H)[..., None]
    g = np.exp(-(((x - W / 2) / 620) ** 2 + ((y - 560) / 520) ** 2))[..., None]
    img = img + (sage - img) * 0.16 * g
    grid = ((x % 90 < 1.5) | (y % 90 < 1.5)).astype(np.float32)[..., None] * (0.05 * (1 - y / H))[..., None]
    img = img + (255 - img) * grid
    v = np.exp(-(((x - W / 2) / 900) ** 2 + ((y - H * 0.55) / 1300) ** 2))[..., None]
    img = img * (0.75 + 0.25 * v)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-i", "-", bg],
                   input=np.clip(img, 0, 255).astype(np.uint8).tobytes(), check=True)
lines = json.load(open(os.path.join(O, "lines.json")))
en = "+".join(f"between(t,{l['start']:.3f},{l['end'] - 0.001:.3f})" for l in lines if l["layout"] == "cut") or "0"
fw, fh = round(W * SC / 2) * 2, round(H * SC / 2) * 2
fc = (f"[1:v]format=gray,scale={fw}:{fh},geq=lum='lum(X,Y)*min(1,min(X,W-1-X)/110)',split[m][m2];[0:v]split[a0][a1];[a1]scale={fw}:{fh},format=rgba[f0];[f0][m]alphamerge[fg];"
      f"[m2]boxblur=18:2,lutyuv=y=val*0.5[sa];color=c=black:s={fw}x{fh}:r=30,format=rgba[sb];[sb][sa]alphamerge[sh];"
      f"[2:v]loop=-1:1:0,fps=30,format=rgba[bg];"
      f"[bg][sh]overlay=x={(W - fw) // 2 + 14}:y={H - fh + 18}:shortest=1,format=rgba[bgs];"
      f"[bgs][fg]overlay=x={(W - fw) // 2}:y={H - fh}:shortest=1,format=yuv420p[comp];"
      f"[a0][comp]overlay=0:0:enable='{en}',format=yuv420p[v]")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(O, "aroll.mp4"), "-i", os.path.join(O, "matte.mp4"), "-i", bg,
                "-filter_complex", fc, "-map", "[v]", "-c:v", "libx264", "-crf", "17", "-preset", "medium", "-g", "30", "-pix_fmt", "yuv420p",
                "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", os.path.join(O, "base.mp4")], check=True)
print("base", RK)
