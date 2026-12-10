"""Download the b-roll for the voiceover versions -> work/broll/<key>.mp4 (muted H.264 1080x1920 -g 30) or <key>.jpg (full res).
python fetch_broll.py   (keys + Drive IDs in spec.BROLL)"""
import os, subprocess, sys, json, tempfile
from spec import BROLL
D = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(D, "work/broll")
for key, (fid, kind) in BROLL.items():
    dst = os.path.join(OUT, key + (".mp4" if kind == "v" else ".jpg"))
    if os.path.exists(dst): continue
    tmpd = tempfile.mkdtemp(dir=os.environ.get("SCR", "/tmp")); raw = os.path.join(tmpd, "raw")
    subprocess.run(["curl", "-sL", "-o", raw, f"https://drive.usercontent.google.com/download?id={fid}&export=download&confirm=t"], check=True)
    if open(raw, "rb").read(15).lower().startswith(b"<!doctype") or os.path.getsize(raw) < 20000:
        print("NOT SHARED / HTML", key); continue
    if kind == "v":
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-an", "-vf", "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,format=yuv420p",
                        "-c:v", "libx264", "-crf", "18", "-preset", "fast", "-g", "30", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", dst], check=True)
    else:
        if subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-frames:v", "1", "-q:v", "2", dst]).returncode:
            print("CANNOT DECODE (HEIC?)", key); os.remove(raw); os.rmdir(tmpd); continue
    os.remove(raw); os.rmdir(tmpd)
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=width,height:format=duration", "-of", "csv=p=0", dst], capture_output=True, text=True).stdout.split()
    print("ok", key, r)
