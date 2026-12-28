"""Him, cut out, with every camera move: the park in his black tee, an office in his sweater (Hakeem, 2026-12-28: when the clothes
change, the place changes too). Usage: python base.py <work> <tee scene>,<sweater scene> <out.mp4> [t,t,...]   (times = test sheet base.jpg)"""
import cv2, numpy as np, json, os, subprocess, sys, glob
W, SCENE, OUT = sys.argv[1:4]; TEST = [round(float(x) * 30) for x in sys.argv[4].split(",")] if len(sys.argv) > 4 else None
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools")); import background as B
D = json.load(open(f"{W}/cut.json")); N = round(D["dur"] * 30); END = N + 18
parts = sorted((int(p.split("_")[-1][:-4]), p) for p in glob.glob(f"{W}/fg_*.mkv"))
SLOPE = 1.5; CX, CY = 540, 700                                                    # zooms are centred on his face
full = lambda z=1.0, dy=0: (z, CX * (1 - z), CY * (1 - z) + dy); FORM = 21.5333
band = lambda dy, z=1.0: (z, CX * (1 - z), CY * (1 - z) + dy)
# time, length (0 = hard cut), where he goes. The band keeps his head under the drawing.
M = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "moves.json")))
M = [(t, d, full(z, dy)) for t, d, z, dy in M]
def at(t):
    v = np.array(M[0][2])
    for t0, d, to in M[1:]:
        if t < t0 - 1e-3: break
        p = 1 if d == 0 else min(1, (t - t0) / d); e = (1 - np.cos(np.pi * p)) / 2 if d > 1 else 4 * p**3 if p < .5 else 1 - (2 - 2 * p)**3 / 2
        v = v + (np.array(to) - v) * e
    return v
PL = [np.clip(B.plate(x), 0, 255).astype(np.uint8)[:, :, ::-1].copy() for x in SCENE.split(',')]     # rgb
SW = [(round(x['t'] * 30), round(x['end'] * 30)) for x in D['segs'] if x['src'] == 'formula']; sweater = lambda i: any(a <= i < b for a, b in SW)
grain = np.random.default_rng(1).normal(0, 1.6, (2000, 1160, 3)[:2] + (1,)); grain = np.clip(np.round(grain), -5, 5).astype(np.int16)
ramp = np.clip((np.arange(1920) - 1540) / 250, 0, 1)[:, None, None]; ramp = np.repeat(np.repeat(ramp, 1080, 1), 3, 2)
CH = np.zeros((1920, 1080, 3), np.uint8) + np.uint8([32, 37, 45]); SH = [(ramp * g * 255).astype(np.uint8) for g in (.45, .93)]     # charcoal at the foot of the frame, under the captions
def draw(f, a, i):
    s, x, y = at(i / 30); m = np.float32([[s, 0, x], [0, s, y]])
    f = cv2.warpAffine(f, m, (1080, 1920), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    a = cv2.warpAffine(a, m, (1080, 1920), borderMode=cv2.BORDER_REPLICATE)
    if y > 0: a[:int(y) + 2] = 0
    if s < .99:                                                      # sweater take: his sleeves run off the recording, so carry them on (mirrored, sloping down)
        f, a = f.copy(), a.copy()
        for e, st in ((int(s * 1080 + x) - 3, 1), (int(x) + 3, -1)):
            for d in range(1, 1080):
                c = e + st * d
                if not 0 <= c < 1080: break
                k = int(SLOPE * d); q = e - st * d; a[k:, c] = a[:1920 - k, q]; a[:k, c] = 0; f[k:, c] = f[:1920 - k, q]; f[:k, c] = f[0, q]
                hole = (np.maximum.accumulate(a[:, c]) > 128) & (a[:, c] < 250)     # gaps under his arm: cloth from the last column
                ho = hole & (np.arange(1920) > int(np.argmax(a[:, c] > 128)) + 12); k2 = int(SLOPE * .5 * d); src = np.roll(f[:, e], k2)
                f[ho, c] = src[ho]; a[ho, c] = 255
    z = max(1, 1 + .35 * (s - 1)); b = cv2.warpAffine(PL[-1 if sweater(i) else 0], np.float32([[z, 0, 540 * (1 - z)], [0, z, 700 * (1 - z)]]), (1080, 1920), borderMode=cv2.BORDER_REPLICATE)  # the park moves less than he does
    dy, dx = (i * 37) % 80, (i * 53) % 80; b = np.clip(b + grain[dy:dy + 1920, dx:dx + 1080], 0, 255).astype(np.uint8)
    wr = cv2.resize(cv2.GaussianBlur(cv2.resize(255 - a, (270, 480), interpolation=cv2.INTER_AREA), (0, 0), 4), (1080, 1920))
    k = np.repeat((a.astype(np.uint16) * (255 - (wr.astype(np.uint16) * 41 >> 8)) // 255).astype(np.uint8)[..., None], 3, 2)
    r = cv2.add(cv2.multiply(f, k, scale=1 / 255), cv2.multiply(b, 255 - k, scale=1 / 255)); g = SH[1 if s < .99 else 0]
    return cv2.add(cv2.multiply(r, 255 - g, scale=1 / 255), cv2.multiply(CH, g, scale=1 / 255))
if TEST:
    row = []
    for i in TEST:
        a0, p = [x for x in parts if x[0] <= min(i, N - 1)][-1]; j = min(i, N - 1) - a0; r = []
        for q in (p, p.replace("fg_", "al_")): c = cv2.VideoCapture(q); c.set(1, j); r.append(c.read()[1])
        im = draw(r[0][:, :, ::-1].copy(), r[1][..., 0].copy(), i); cv2.rectangle(im, (135, 270), (945, 750), (255, 255, 255), 5); row.append(cv2.resize(im, (324, 576), interpolation=3)[:, :, ::-1])
    n = (len(row) + 1) // 2; row += [row[-1] * 0] * (2 * n - len(row)); cv2.imwrite(f"{W}/base.jpg", np.vstack([np.hstack(row[:n]), np.hstack(row[n:])])); sys.exit()
def frames(kind, pf, ch):
    for _, p in parts:
        r = subprocess.Popen(["ffmpeg", "-v", "error", "-i", p.replace("fg_", kind), "-f", "rawvideo", "-pix_fmt", pf, "-"], stdout=subprocess.PIPE)
        while True:
            b = r.stdout.read(1080 * 1920 * ch)
            if len(b) < 1080 * 1920 * ch: break
            yield np.frombuffer(b, np.uint8).reshape((1920, 1080, 3) if ch == 3 else (1920, 1080))
w = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1080x1920", "-r", "30", "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
     "-c:v", "libx264", "-preset", "veryfast", "-crf", "14", "-g", "30", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", OUT], stdin=subprocess.PIPE)
F, A = frames("fg_", "rgb24", 3), frames("al_", "gray", 1); i = 0
for f, a in zip(F, A): w.stdin.write(draw(f, a, i).tobytes()); i += 1; last = f, a
assert i == N, (i, N)
while i < END: w.stdin.write(draw(*last, i).tobytes()); i += 1
w.stdin.close(); w.wait(); print(END, "frames")
