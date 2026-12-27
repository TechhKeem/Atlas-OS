"""Cut him out of the car. Same model as tools/background.py, plus three fixes this footage needs: the headrest beside his cheek
comes off, the seat behind his collar comes off, and the light crown of his hat (which the model half erases) is put back.
Usage: python matte.py <work dir> [frame,frame,...]   no frames = whole cut -> fg.mkv + al.mkv; frames = test sheet matte.jpg"""
import cv2, numpy as np, onnxruntime as ort, os, subprocess, sys, json, time
W = sys.argv[1]; TEST = [int(x) for x in sys.argv[2].split(",")] if len(sys.argv) > 2 else None
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools")); import background as B
o = ort.SessionOptions(); o.log_severity_level = 3; net = ort.InferenceSession(B.model(), o, providers=["CPUExecutionProvider"])
Z = [np.zeros((1, 1, 1, 1), np.float32)] * 4; K = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
run = lambda x, r: net.run(None, dict(src=x, r1i=r[0], r2i=r[1], r3i=r[2], r4i=r[3], downsample_ratio=np.float32([.3])))
cap = cv2.VideoCapture(f"{W}/cut.mp4"); N = int(cap.get(7)); starts = {round(s[0] * 30) for s in json.load(open(f"{W}/cut.json"))["segs"]}
# the car window beside him, in frame 10: following it says where the headrest is (its lower edge is at y 1312 there)
cap.set(1, 10); ref = cv2.resize(cv2.cvtColor(cap.read()[1], 6), (540, 960), interpolation=3); X0, Y0 = 408, 490; T = ref[Y0:Y0 + 130, X0:X0 + 110]; HB = 1312
def seat(im):
    g = cv2.resize(cv2.cvtColor(im, 6), (540, 960), interpolation=3)[Y0 - 130:Y0 + 200, X0 - 38:]
    _, v, _, (x, y) = cv2.minMaxLoc(cv2.matchTemplate(g, T, cv2.TM_CCOEFF_NORMED)); return HB + 2 * (y - 130), v
def fix(im, al):
    hb, v = seat(im); s = cv2.GaussianBlur(im, (0, 0), 1.6).astype(np.float32); warm = s[..., 2] - s[..., 0]; al = al.copy()
    cx = int(np.average(np.arange(1080), weights=al[hb - 250:hb - 60].sum(0) + 1e-3))
    # beside his cheeks: walk in from the edge of the frame until his skin (or hat strap) starts
    key = cv2.morphologyEx(np.clip((warm + 6) / 12, 0, 1), cv2.MORPH_OPEN, np.ones((5, 9), np.uint8))
    for side, top, bot in ((1, hb - 340, hb + 14), (-1, hb - 60, hb + 62)):
        n, lb, st, _ = cv2.connectedComponentsWithStats((key[top:bot] > .12).astype(np.uint8))  # his face only, not the red shop sign
        face = cv2.dilate((lb == 1 + int(np.argmax(st[1:, 4]))).astype(np.float32), K(5)) if n > 1 else 1; kk = key[top:bot] * face
        k = kk[:, cx:][:, ::-1] if side > 0 else kk[:, :cx]
        m = np.maximum.accumulate(np.where(k > .12, k, 0), axis=1); m = cv2.GaussianBlur(m, (0, 0), 1.2)
        r = np.ones(bot - top, np.float32); r[:16] = np.linspace(0, 1, 16); r[-8:] = np.linspace(1, 0, 8); r = r[:, None]
        t = al[top:bot, cx:] if side > 0 else al[top:bot, :cx]; t *= 1 - r * (1 - (m[:, ::-1] if side > 0 else m))
    # hat crown: light cloth against the dark roof
    y1 = hb - 400; y0 = max(0, y1 - 330); top = al[y0:y1]; near = cv2.dilate((top > .5).astype(np.uint8), K(9))
    xs = np.where((al[hb - 420:hb - 350] > .6).sum(0) > 20)[0]; a, b = (xs.min() - 30, xs.max() + 20) if len(xs) else (0, 0)
    lum = s[y0:y1].mean(2); c = np.zeros_like(lum); c[:, a:b] = np.clip((lum[:, a:b] - 66) / 22, 0, 1) * np.clip((warm[y0:y1, a:b] + 9) / 6, 0, 1)
    n, lb, st, _ = cv2.connectedComponentsWithStats((c > .5).astype(np.uint8))
    for i in range(1, n):
        if st[i, 4] < 350: c[lb == i] = 0
    u = np.maximum(top, c)
    if c.max() > .5:
        h = cv2.morphologyEx(u, cv2.MORPH_CLOSE, K(41)); zone = np.zeros_like(u); ys, xx = np.where(c > .5)
        zone[max(0, ys.min() - 2):ys.max() + 30, max(0, xx.min() - 4):xx.max() + 60] = 1; u = np.where(zone > 0, np.maximum(u, h), u)
    crown = np.zeros_like(al); crown[y0:y1] = np.clip((u - top) * 3, 0, 1); al[y0:y1] = u
    return al, crown, hb, v
def frame(im, rec, warmup):
    x = im[:, :, ::-1].transpose(2, 0, 1)[None].astype(np.float32) / 255
    for _ in range(warmup): rec = run(x, rec)[2:]
    fg, a, *rec = run(x, rec); a = np.clip((a[0, 0] - .1) / .82, 0, 1); a, cr, hb, v = fix(im, a)
    f = fg[0].transpose(1, 2, 0)[:, :, ::-1] * 255; f = f + (im - f) * cr[..., None]
    return np.clip(f, 0, 255).astype(np.uint8), (a * 255).astype(np.uint8), rec, hb, v
if TEST:
    row = []; bg = B.plate(sys.argv[3] if len(sys.argv) > 3 else "conference-wood")
    for i in TEST:
        cap.set(1, i); im = cap.read()[1]; f, a, _, hb, v = frame(im, Z, 3); a = a[..., None] / 255.; r = (f * a + bg * (1 - a)).astype(np.uint8); print(i, hb, round(v, 3))
        row.append(cv2.resize(r[500:1580], (660, 660), interpolation=3))
    n = len(row) // 2; cv2.imwrite(f"{W}/matte.jpg", np.vstack([np.hstack(row[:n]), np.hstack(row[n:2 * n])])); sys.exit()
wr = lambda n, p, q: subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", p, "-s", "1080x1920", "-r", "30", "-i", "-", "-c:v", "libx264", "-preset", "ultrafast", "-qp", "8", "-pix_fmt", q, f"{W}/{n}.mkv"], stdin=subprocess.PIPE)
F, A = wr("fg", "bgr24", "yuv444p"), wr("al", "gray", "gray"); cap.set(1, 0); rec, t0, hbs = Z, time.time(), []
for i in range(N):
    im = cap.read()[1]; new = i in starts; f, a, rec, hb, v = frame(im, Z if new else rec, 3 if new else 0); hbs.append([hb, round(float(v), 3)])
    F.stdin.write(f.tobytes()); A.stdin.write(a.tobytes())
    if i % 100 == 0: print(i, N, round((time.time() - t0) / (i + 1), 2), flush=True)
F.stdin.close(); A.stdin.close(); F.wait(); A.wait(); json.dump(hbs, open(f"{W}/seat.json", "w")); print("done")
