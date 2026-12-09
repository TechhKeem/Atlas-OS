"""Cut each library clip to its slot (muted, HLG -> bt709, one grade, 1080x1920 30 fps, H.264 -g 30) and join them into
work/main.mp4; graphic slots are charcoal (the HyperFrames graphics cover them)."""
import json, os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from plan import shots, END
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); W = os.path.join(R, "work"); RAW = os.path.join(R, "..", "clip-library", "raw")
os.makedirs(os.path.join(W, "shots"), exist_ok=True)
TONEMAP = "zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p"
GRADE = "eq=contrast=1.04:saturation=1.06:gamma=1.02,colorbalance=rs=0.02:bs=-0.02"
ENC = ["-c:v", "libx264", "-crf", "16", "-preset", "medium", "-g", "30", "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709"]
def src(k): return os.path.join(RAW, next(f for f in sorted(os.listdir(RAW)) if k in f.split("__", 1)[-1]))
def hlg(p): return "arib-std-b67" in subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=color_transfer", "-of", "csv=p=0", p], capture_output=True, text=True).stdout
parts = []
for s in shots():
    o = os.path.join(W, "shots", f"{s['i']:02d}_{s['key']}.mp4"); parts.append(o)
    if s["key"].startswith("G"):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"color=c=0x20252D:s=1080x1920:r=30:d={s['dur']}", *ENC, o], check=True); continue
    p = src(s["key"])
    vf = (TONEMAP + "," if hlg(p) else "") + f"scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,{GRADE},format=yuv420p"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(s["ss"]), "-i", p, "-t", str(s["dur"]), "-an", "-vf", vf, *ENC, o], check=True)
lst = os.path.join(W, "shots.txt"); open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-t", str(END), *ENC, os.path.join(W, "main.mp4")], check=True)
print("main.mp4", subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", os.path.join(W, "main.mp4")], capture_output=True, text=True).stdout.strip())
