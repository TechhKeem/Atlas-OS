#!/usr/bin/env python3
"""Cut Hakeem out of a to-camera clip and put one of his approved scenes behind him (his standing rule, 2026-12-27).

Usage:
  python tools/background.py in.mp4 out.mp4 [--scene auto|<name>] [--reel "Title"] [--sheet check.jpg]
  python tools/background.py --list

Run it on the CUT footage before graphics, captions and title. --scene auto takes the scene used longest ago and never the
kind used last (backgrounds/log.md); --reel writes this reel into that log. Audio is copied untouched.
--sheet saves stills from the result: look at hair, hands, the gap between arm and shirt, and the bottom corners.
The podcast scenes also put a microphone in front of him ("front" in scenes.json). They are used only when named, never by
auto ("auto": false), because the microphone sits where chest-height titles and captions go.
For footage of him alone, talking to camera. Leave real events, other people and proof shots exactly as filmed.

Needs: pip install onnxruntime numpy opencv-python-headless (and ffmpeg). The cutout model (RobustVideoMatting, 103 MB) is
fetched once from its GitHub release and checked. About 0.8 s a frame on 4 CPU cores: a 45 s reel takes 15 to 20 minutes.
"""
import argparse, datetime, hashlib, json, os, re, subprocess, sys, time, urllib.request
import cv2, numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); BG = os.path.join(HERE, "..", "backgrounds")
LOG = os.path.join(BG, "log.md"); SCENES = json.load(open(os.path.join(BG, "scenes.json")))
URL = "https://github.com/PeterL1n/RobustVideoMatting/releases/download/v1.0.0/rvm_resnet50_fp32.onnx"
SHA = "25db300fcb6ee27f941a1b52c97856e8d1f13c7f35817f81a612f89af0e8a85c"
W, H = 1080, 1920


def model():
    p = os.path.expanduser("~/.cache/fk-background/rvm_resnet50_fp32.onnx")
    if not os.path.exists(p):
        os.makedirs(os.path.dirname(p), exist_ok=True)
        data = urllib.request.urlopen(URL).read()
        if hashlib.sha256(data).hexdigest() != SHA: sys.exit("The cutout model did not match its checksum; not using it.")
        open(p + ".part", "wb").write(data); os.replace(p + ".part", p)
    return p


def used():
    """Scenes in the log, newest first."""
    if not os.path.exists(LOG): return []
    rows = re.findall(r"^\| \d{4}-\d\d-\d\d \| .*? \| ([\w-]+) \|", open(LOG).read(), re.M)
    return [r for r in rows if r in SCENES]


def pick():
    u = used(); last = SCENES[u[0]]["kind"] if u else None
    kinds = {}
    for n, s in SCENES.items():
        if s.get("auto", True): kinds.setdefault(s["kind"], []).append(n)
    age = lambda n: u.index(n) if n in u else 10**6
    kind = max((k for k in kinds if k != last), key=lambda k: min(age(n) for n in kinds[k]))
    return max(kinds[kind], key=age)


def plate(name):
    """The scene, softly out of focus, cropped so its eye line sits level with his face."""
    s = SCENES[name]; im = cv2.imread(os.path.join(BG, s["file"]))[:, :, :3]
    h, w = im.shape[:2]; x0, y0, x1, y1 = s.get("crop", [.1, .19, .9, 1])
    im = im[int(y0*h):int(y1*h), int(x0*w):int(x1*w)]
    im = cv2.GaussianBlur(cv2.resize(im, (W//2, H//2), interpolation=cv2.INTER_CUBIC), (0, 0), 5)
    im = cv2.resize(im, (W, H), interpolation=cv2.INTER_CUBIC).astype(np.float32)
    return np.clip(im * np.float32(s.get("bgr", [.93, .96, .985])) * s.get("gain", .95), 0, 255)


def front(name):
    """What stands between him and the camera (the podcast microphone): its picture, its cover, and the soft shadow it casts."""
    f = SCENES[name].get("front")
    if not f: return None
    im = cv2.imread(os.path.join(BG, f), cv2.IMREAD_UNCHANGED).astype(np.float32); al = im[:, :, 3] / 255
    sh = cv2.resize(cv2.GaussianBlur(cv2.resize(al, (W//4, H//4), interpolation=cv2.INTER_AREA), (0, 0), 9), (W, H))
    sh = cv2.warpAffine(sh, np.float32([[1, 0, 22], [0, 1, 46]]), (W, H))  # his light comes from above, so it falls below
    return im[:, :, :3], al[..., None], 1 - .45 * sh[..., None]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("src", nargs="?"); ap.add_argument("out", nargs="?")
    ap.add_argument("--scene", default="auto"); ap.add_argument("--reel"); ap.add_argument("--sheet"); ap.add_argument("--list", action="store_true")
    a = ap.parse_args()
    if a.list:
        u = used()
        for n, s in SCENES.items(): print(f"{n:18} {s['kind']:16} {s['what']}  (used {u.count(n)}x)")
        return print("next:", pick())
    if not a.src or not a.out: ap.error("give an input and an output video")
    name = pick() if a.scene == "auto" else a.scene
    if name not in SCENES: sys.exit(f"No scene called {name}. Scenes: {', '.join(SCENES)}")
    import onnxruntime as ort
    opt = ort.SessionOptions(); opt.log_severity_level = 3
    net = ort.InferenceSession(model(), opt, providers=["CPUExecutionProvider"])
    bg, mic = plate(name), front(name); him = np.float32(SCENES[name].get("him_bgr", [1, 1, 1]))
    grain = np.random.default_rng(1).normal(0, 1.6, (H + 80, W + 80, 1)).astype(np.float32)
    rd = subprocess.Popen(["ffmpeg", "-v", "error", "-i", a.src, "-vf",
        f"fps=30,scale={W}:{H}:force_original_aspect_ratio=increase:in_color_matrix=bt709,crop={W}:{H},format=rgb24", "-f", "rawvideo", "-"], stdout=subprocess.PIPE)
    wr = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", "30", "-i", "-", "-i", a.src,
        "-map", "0:v", "-map", "1:a?", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-crf", "16", "-g", "30",
        "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:a", "copy", "-movflags", "+faststart", a.out], stdin=subprocess.PIPE)
    zero = [np.zeros((1, 1, 1, 1), np.float32)] * 4; ratio = np.float32([.3])
    run = lambda x, r: net.run(None, {"src": x, "r1i": r[0], "r2i": r[1], "r3i": r[2], "r4i": r[3], "downsample_ratio": ratio})
    prev, rec, i, t0 = None, zero, 0, time.time()
    while True:
        b = rd.stdout.read(W * H * 3)
        if len(b) < W * H * 3: break
        im = np.frombuffer(b, np.uint8).reshape(H, W, 3); small = cv2.resize(im, (54, 96), interpolation=cv2.INTER_AREA).astype(np.float32)
        x = im.transpose(2, 0, 1)[None].astype(np.float32) / 255
        if prev is None or np.abs(small - prev).mean() > 6:  # a new take: forget the last one and settle on this frame
            rec = zero
            for _ in range(3): rec = run(x, rec)[2:]
        prev = small
        fg, al, *rec = run(x, rec)
        fg = fg[0].transpose(1, 2, 0)[:, :, ::-1] * 255 * him; al = np.clip((al[0, 0] - .12) / .8, 0, 1)
        dy, dx = (i * 37) % 80, (i * 53) % 80; back = bg + grain[dy:dy + H, dx:dx + W]
        # a little of the scene's light on his outline, so he sits in the room
        wrap = cv2.resize(cv2.GaussianBlur(cv2.resize(1 - al, (270, 480), interpolation=cv2.INTER_AREA), (0, 0), 4), (W, H))[..., None] * .16
        al = al[..., None]; r = (fg + (back - fg) * wrap) * al + back * (1 - al)
        if mic: r = r * (1 - al * (1 - mic[2])) * (1 - mic[1]) + mic[0] * mic[1]
        wr.stdin.write(np.clip(r, 0, 255).astype(np.uint8).tobytes()); i += 1
        if i % 150 == 0: print(f"{i} frames, {(time.time() - t0) / i:.2f} s each", flush=True)
    wr.stdin.close()
    if wr.wait() or rd.wait() or not i: sys.exit("The video could not be read or written.")
    print(f"{name}: {i} frames -> {a.out}")
    if a.sheet:
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.out, "-vf", f"select='not(mod(n,{max(1, i // 8)}))',scale=480:-2,tile=4x2", "-frames:v", "1", a.sheet], check=True)
    if a.reel:
        s = open(LOG).read(); mark = "|---|---|---|\n"
        open(LOG, "w").write(s.replace(mark, f"{mark}| {datetime.date.today()} | {a.reel.replace('|', '/')} | {name} |\n", 1))


if __name__ == "__main__": main()
