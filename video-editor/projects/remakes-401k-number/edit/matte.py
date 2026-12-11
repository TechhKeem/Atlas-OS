"""python matte.py <reel>: MODNet (onnx, Apache-2.0, Xenova/modnet) person matte for work/<reel>/aroll.mp4 -> matte.mp4
(grey 1080x1920, white = Hakeem). Only frames inside "cut" lines are processed; others are black."""
import json, os, subprocess, sys, time, numpy as np, onnxruntime as ort
RK = sys.argv[1]; O = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "work", RK)
MODEL = sys.argv[2] if len(sys.argv) > 2 else "/tmp/claude-0/-workspace-Atlas-OS/ade95c94-58be-5bab-81a3-4ee350e7f307/scratchpad/modnet/modnet.onnx"
sess = ort.InferenceSession(MODEL, providers=["CPUExecutionProvider"]); inp = sess.get_inputs()[0].name
W, H, w, h = 1080, 1920, 288, 512
lines = json.load(open(os.path.join(O, "lines.json")))
cut = [(l["start"] - 0.1, l["end"] + 0.1) for l in lines if l["layout"] == "cut"]
dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", os.path.join(O, "aroll.mp4"), "-vf", f"scale={w}:{h}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "gray", "-s", f"{w}x{h}", "-r", "30", "-i", "-",
                        "-vf", f"scale={W}:{H}:flags=bicubic", "-c:v", "libx264", "-crf", "12", "-preset", "fast", "-pix_fmt", "yuv420p", "-g", "30",
                        os.path.join(O, "matte.mp4")], stdin=subprocess.PIPE)
n, t0, prev = 0, time.time(), None
while True:
    buf = dec.stdout.read(w * h * 3)
    if len(buf) < w * h * 3: break
    tt = n / 30
    if any(a <= tt <= b for a, b in cut):
        x = (np.frombuffer(buf, np.uint8).reshape(h, w, 3).astype(np.float32) / 255 - 0.5) / 0.5
        m = sess.run(None, {inp: x.transpose(2, 0, 1)[None]})[0][0, 0]
        m = m if prev is None else 0.75 * m + 0.25 * prev   # light temporal smoothing against edge flicker
        prev = m; out = (np.clip(m, 0, 1) * 255).astype(np.uint8)
    else:
        prev = None; out = np.zeros((h, w), np.uint8)
    enc.stdin.write(out.tobytes()); n += 1
    if n % 300 == 0: print(n, f"{n / (time.time() - t0):.1f} fps", flush=True)
enc.stdin.close(); enc.wait(); print("frames", n)
