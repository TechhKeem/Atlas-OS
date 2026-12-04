"""A-roll: cut IMG_3649.MOV by work/cuts.json in one streaming pass (select/aselect, so picture and voice can't drift),
light house grade, H.264 -g 30. Writes hf/assets/aroll.mp4 (video only) and edit/vo.wav (voice = whole soundtrack)."""
import json, os, subprocess
E = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(E)
SRC = os.path.join(R, "raw", "kay.mov")
cuts = json.load(open(os.path.join(R, "work", "cuts.json")))
expr = "+".join(f"between(t,{c['src_in']:.3f},{c['src_out'] - 0.0005:.4f})" for c in cuts)
vf = f"fps=30,scale=1080:1920:flags=lanczos,select='{expr}',setpts=N/30/TB,eq=contrast=1.04:saturation=1.04,colorbalance=rs=0.01:bs=-0.01,format=yuv420p"
af = f"aselect='{expr}',asetpts=N/SR/TB,highpass=f=80"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", SRC, "-vf", vf, "-an", "-threads", "4", "-c:v", "libx264", "-crf", "17",
                "-preset", "medium", "-g", "30", "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709",
                "-colorspace", "bt709", os.path.join(E, "hf", "assets", "aroll.mp4")], check=True)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", SRC, "-af", af, "-vn", "-ac", "1", "-ar", "48000", os.path.join(E, "vo.wav")], check=True)
print("aroll + vo written,", len(cuts), "pieces")
