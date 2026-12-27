"""Him, cut out, over the conference room, with every camera move. Usage: python base.py <work dir> <scene> <out.mp4> [frame,frame,...]
Frames = quick test sheet base.jpg."""
import cv2, numpy as np, json, os, subprocess, sys
W, SCENE, OUT = sys.argv[1:4]; TEST = [int(x) for x in sys.argv[4].split(",")] if len(sys.argv) > 4 else None
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools")); import background as B
FPS, TAIL = 30, 24; segs = json.load(open(f"{W}/cut.json"))["segs"]; hb = np.array(json.load(open(f"{W}/seat.json")))[:, 0]; N = len(hb); END = N + TAIL
# he lifted the phone halfway through: line every take up with the first ones
DY = np.zeros(N, np.float32)
for a, b, _ in segs:
    a, b = round(a * FPS), min(N, round(b * FPS)); DY[a:b] = 1304 - np.median(hb[a:b])
full = lambda z=1.0: (z, 520 * (1 - z), 1080 * (1 - z), 0.); band = (.9, 54., 170., 1.)
M = [(0, 3.0, full(1.10)), (3.667, 0, full()), (5.95, .42, band), (16.2, 0, full(1.08)), (17.3, .42, band), (24.133, 0, full(1.08)), (25.333, .42, band),
     (33.8, 0, full(1.1)), (35.2, .42, band), (39.467, 0, full(1.08)), (40.95, .42, band)]
def at(t):
    v = np.array(full())
    for t0, d, to in M:
        if t < t0 - 1e-3: break
        p = 1 if d == 0 else min(1, (t - t0) / d); e = (1 - np.cos(np.pi * p)) / 2 if d > 1 else 4 * p**3 if p < .5 else 1 - (2 - 2 * p)**3 / 2
        v = v + (np.array(to) - v) * e
    return v
o = B.plate(SCENE); grain = np.random.default_rng(1).normal(0, 1.6, (2000, 1160, 1)).astype(np.float32)
ramp = np.clip((np.arange(1920) - 1500) / 330, 0, 1).astype(np.float32)[:, None, None] ** 1.3
def draw(f, a, i):
    s, x, y, g = at(i / FPS); y = y + s * DY[min(i, N - 1)]; m = np.float32([[s, 0, x], [0, s, y]])
    f = cv2.warpAffine(f, m, (1080, 1920), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    a = cv2.warpAffine(a, m, (1080, 1920), borderMode=cv2.BORDER_REPLICATE).astype(np.float32) / 255
    a[:max(0, int(y) + 2)] = 0
    for e, step in ((int(s * 1080 + x) - 3, 1), (int(x) + 3, -1)):  # his sleeve runs off the recording: carry it on, sloping down
        for d, c in enumerate(range(e + step, 1080 if step > 0 else -1, step), 1):
            if not 0 <= c < 1080 or not 0 <= e < 1080: break
            k = int(1.0 * d); a[k:, c] = a[:1920 - k, e]; a[:k, c] = 0; f[k:, c] = f[:1920 - k, e]
    wrap = cv2.resize(cv2.GaussianBlur(cv2.resize(1 - a, (270, 480), interpolation=cv2.INTER_AREA), (0, 0), 4), (1080, 1920))[..., None] * .14
    a = a[..., None]; dy, dx = (i * 37) % 80, (i * 53) % 80; b = o + grain[dy:dy + 1920, dx:dx + 1080]
    r = (f + (b - f) * wrap) * a + b * (1 - a)
    if g > 0: r += (np.float32([45, 37, 32]) - r) * ramp * (.75 * g)
    return np.clip(r, 0, 255).astype(np.uint8)
if TEST:
    F, A = cv2.VideoCapture(f"{W}/fg.mkv"), cv2.VideoCapture(f"{W}/al.mkv"); row = []
    for i in TEST:
        F.set(1, min(i, N - 1)); A.set(1, min(i, N - 1)); row.append(cv2.resize(draw(F.read()[1], A.read()[1][..., 0], i), (450, 800), interpolation=3))
    cv2.imwrite(f"{W}/base.jpg", np.hstack(row)); sys.exit()
rd = lambda n, pf: subprocess.Popen(["ffmpeg", "-v", "error", "-i", f"{W}/{n}.mkv", "-f", "rawvideo", "-pix_fmt", pf, "-"], stdout=subprocess.PIPE)
w = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", "1080x1920", "-r", "30", "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
     "-c:v", "libx264", "-preset", "veryfast", "-crf", "14", "-g", "30", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", OUT], stdin=subprocess.PIPE)
F, A = rd("fg", "bgr24"), rd("al", "gray")
for i in range(END):
    if i < N: f = np.frombuffer(F.stdout.read(1080 * 1920 * 3), np.uint8).reshape(1920, 1080, 3); a = np.frombuffer(A.stdout.read(1080 * 1920), np.uint8).reshape(1920, 1080)
    w.stdin.write(draw(f, a, i).tobytes())
w.stdin.close(); w.wait(); print(END, "frames")
