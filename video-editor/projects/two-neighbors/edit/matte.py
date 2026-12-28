"""Cut him out (same model as tools/background.py), keeping picture and cover apart so the camera can move him inside the scene.
Usage: python matte.py <work> <first> <last>    -> fg_<first>.mkv, al_<first>.mkv    (run two halves side by side)
       python matte.py <work> test 30,200 scene,scene  -> matte.jpg"""
import cv2, numpy as np, onnxruntime as ort, os, subprocess, sys, time
W = sys.argv[1]; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools")); import background as B
o = ort.SessionOptions(); o.log_severity_level = 3; o.intra_op_num_threads = 2
net = ort.InferenceSession(B.model(), o, providers=["CPUExecutionProvider"]); Z = [np.zeros((1, 1, 1, 1), np.float32)] * 4
run = lambda x, r: net.run(None, dict(src=x, r1i=r[0], r2i=r[1], r3i=r[2], r4i=r[3], downsample_ratio=np.float32([.3])))
cap = cv2.VideoCapture(f"{W}/cut.mp4")
K = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
def coffee(im, a):
    """The model sees through the coffee in his mug: fill coffee-coloured gaps (and the rim around them) that touch the black mug."""
    y0 = 1150; c = cv2.GaussianBlur(im[y0:], (0, 0), 2).astype(np.int16); b, g, r = c[..., 0], c[..., 1], c[..., 2]; sub = a[y0:]
    tan = ((r - b > 48) & (r > 95) & (r < 225)).astype(np.uint8); dark = (c.max(2) < 60).astype(np.uint8)
    n, lb, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(tan, cv2.MORPH_OPEN, K(7))); m = np.zeros_like(tan)
    for i in range(1, n):
        x, y, w, h, ar = st[i]
        if not (2500 < ar < 45000 and w > 1.5 * h): continue
        hull = np.zeros_like(tan); cv2.fillConvexPoly(hull, cv2.convexHull(cv2.findNonZero((lb == i).astype(np.uint8))), 1)
        under = dark[min(y + h + 14, tan.shape[0] - 1):y + h + 60, x + w // 4:x + 3 * w // 4]
        if under.size and under.mean() < .6: continue
        m |= cv2.dilate(hull, K(27))
        X0, X1, Y0 = max(0, x - 40), min(1080, x + w + 40), max(0, y - 110)      # the mug itself: black that touches the coffee
        d = cv2.morphologyEx(dark[Y0:, X0:X1], cv2.MORPH_OPEN, K(7)); near = cv2.dilate(hull, K(45))[Y0:, X0:X1]
        k, l2, s2, _ = cv2.connectedComponentsWithStats(d); mug = hull[Y0:, X0:X1].copy()
        for j in range(1, k):
            if s2[j, 4] > 400 and near[l2 == j].any(): mug[l2 == j] = 1
        h2 = np.zeros_like(mug); cv2.fillConvexPoly(h2, cv2.convexHull(cv2.findNonZero(mug)), 1); m[Y0:, X0:X1] |= h2
    if not m.any(): return None
    out = np.zeros_like(a); out[y0:] = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 2.5); return out
def frame(im, rec, warm):
    x = im[:, :, ::-1].transpose(2, 0, 1)[None].astype(np.float32) / 255
    for _ in range(warm): rec = run(x, rec)[2:]
    fg, a, *rec = run(x, rec); a = np.clip((a[0, 0] - .12) / .8, 0, 1)
    f = fg[0].transpose(1, 2, 0) * 255; m = coffee(im, a)
    if m is not None: a = np.maximum(a, m); f += (im[:, :, ::-1] - f) * m[..., None]
    return np.clip(f, 0, 255).astype(np.uint8), (a * 255).astype(np.uint8), rec     # rgb
if sys.argv[2] == "test":
    rows = []; ZY = 1100 if len(sys.argv) > 5 else 0
    fr = [int(x) for x in sys.argv[3].split(",")]; m = []
    for i in fr: cap.set(1, i); m.append(frame(cap.read()[1], Z, 3)[:2])
    for sc in sys.argv[4].split(","):
        bg = B.plate(sc); rows.append(np.hstack([cv2.resize((f[:, :, ::-1] * (a[..., None] / 255.) + bg * (1 - a[..., None] / 255.)).astype(np.uint8)[ZY:], (324, 576 if ZY == 0 else 246), interpolation=3) for f, a in m]))
    cv2.imwrite(f"{W}/matte.jpg", np.vstack(rows) if len(rows) < 3 else np.vstack([np.hstack(rows[:2]), np.hstack(rows[2:4])])); sys.exit()
a0, a1 = int(sys.argv[2]), int(sys.argv[3])
wr = lambda n, p, q: subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", p, "-s", "1080x1920", "-r", "30", "-i", "-", "-c:v", "libx264", "-preset", "ultrafast", "-qp", "8", "-pix_fmt", q, f"{W}/{n}_{a0}.mkv"], stdin=subprocess.PIPE)
F, A = wr("fg", "rgb24", "yuv444p"), wr("al", "gray", "gray"); cap.set(1, a0); rec, prev, t0 = Z, None, time.time()
for i in range(a0, a1):
    ok, im = cap.read()
    if not ok: break
    s = cv2.resize(im, (54, 96), interpolation=cv2.INTER_AREA).astype(np.float32); new = prev is None or np.abs(s - prev).mean() > 4; prev = s
    f, a, rec = frame(im, Z if new else rec, 3 if new else 0); F.stdin.write(f.tobytes()); A.stdin.write(a.tobytes())
    if (i - a0) % 60 == 0: print(i, a1, round((time.time() - t0) / (i - a0 + 1), 2), flush=True)
F.stdin.close(); A.stdin.close(); F.wait(); A.wait(); print("done", i - a0 + 1)
