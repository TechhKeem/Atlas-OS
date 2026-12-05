"""Deal-close reel: five slow-motion shots (0.7x), HLG tone-mapped, house grade, muted (b-roll is always muted)."""
import os, subprocess
E = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(E, "..", "..", "clip-library", "raw"); A = os.path.join(E, "hf", "assets")
SLOT = 2.4; SPEED = 0.7
SHOTS = [("IMG_8833", 1.0), ("IMG_8838", 2.0), ("ee82626", 2.0), ("IMG_6762", 3.0), ("IMG_0634", 0.4)]
TM = "zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,"
for i, (key, ms) in enumerate(SHOTS):
    f = [os.path.join(RAW, x) for x in os.listdir(RAW) if key in x]
    f = f[0] if f else os.path.join(E, "..", "..", "clip-library", "5362_cornhole.mov")
    trc = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=color_transfer", "-of", "csv=p=0", f], capture_output=True, text=True).stdout.strip().strip(",")
    tm = TM if trc in ("arib-std-b67", "smpte2084") else ""
    d = SLOT + 0.2
    vf = f"{tm}setpts=PTS/{SPEED},scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,eq=contrast=1.08:saturation=1.04:gamma=0.98,colorbalance=rs=0.03:bs=-0.03:rh=0.02:bh=-0.02,fps=30"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(ms), "-t", f"{d * SPEED + 0.1:.2f}", "-i", f, "-vf", vf, "-an", "-t", f"{d:.2f}", "-c:v", "libx264", "-crf", "17",
                    "-g", "30", "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", os.path.join(A, f"s{i}.mp4")], check=True)
    print(f"s{i}", key, trc or "sdr")
