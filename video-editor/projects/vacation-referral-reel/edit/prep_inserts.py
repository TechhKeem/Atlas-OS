"""Cut library inserts (HLG tone-map, 1080x1920 cover crop, house grade, keep natural audio) and prep stills."""
import os, subprocess, sys
from PIL import Image, ImageOps
E = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, E); from plan import PIC
LIB = os.path.join(os.path.dirname(os.path.dirname(E)), "clip-library"); RAW = os.path.join(LIB, "raw"); A = os.path.join(E, "hf", "assets")
PH = os.path.join(os.path.dirname(E), "photos")
TM = "zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,"
GRADE = "eq=contrast=1.04:saturation=1.06:gamma=1.02,colorbalance=rs=0.02:bs=-0.02,fps=30"
FOCUS = {"IMG_1734": 0.6, "IMG_1733": 0.42}
for i, (kind, key, a, b, ms, vol) in enumerate(PIC):
    if kind in ("photo", "end"):
        im = ImageOps.exif_transpose(Image.open(os.path.join(PH, key + ".jpg"))).convert("RGB")
        w, h = im.size; cw = min(w, round(h * 9 / 16)); ch = round(cw * 16 / 9)
        x = min(max(0, round(FOCUS.get(key, 0.5) * w - cw / 2)), w - cw); y = (h - ch) // 2
        im.crop((x, y, x + cw, y + ch)).resize((1350, 2400), Image.LANCZOS)
        im2 = im.crop((x, y, x + cw, y + ch)).resize((1350, 2400), Image.LANCZOS)
        from PIL import ImageEnhance
        im2 = ImageEnhance.Contrast(ImageEnhance.Color(im2).enhance(1.06)).enhance(1.04)
        im2.save(os.path.join(A, f"ins{i:02d}.jpg"), quality=90); print(f"ins{i:02d}", key, "still"); continue
    if kind != "clip": continue
    hits = [os.path.join(RAW, x) for x in os.listdir(RAW) if key in x] + [os.path.join(LIB, x) for x in os.listdir(LIB) if key in x and x.endswith(".mov")]
    f = hits[0]
    trc = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=color_transfer", "-of", "csv=p=0", f], capture_output=True, text=True).stdout.strip().strip(",")
    tm = TM if trc in ("arib-std-b67", "smpte2084") else ""
    has_a = bool(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=codec_type", "-of", "csv=p=0", f], capture_output=True, text=True).stdout.strip())
    d = b - a + 0.1
    cmd = ["ffmpeg", "-v", "error", "-y", "-ss", str(ms), "-t", f"{d:.2f}", "-i", f, "-vf", f"{tm}scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,{GRADE}"]
    cmd += (["-c:a", "aac", "-b:a", "128k", "-ac", "2"] if (vol and has_a) else ["-an"])
    cmd += ["-c:v", "libx264", "-crf", "18", "-g", "30", "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", os.path.join(A, f"ins{i:02d}.mp4")]
    subprocess.run(cmd, check=True); print(f"ins{i:02d}", key, f"{d:.2f}s", trc or "sdr", "audio" if (vol and has_a) else "")
