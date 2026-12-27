"""Hakeem cut out (matte.py) over the blurred office. He fills the frame, then slides down when graphics are up.
Usage: python base.py <dir with s_fg/s_a/c_fg/c_a .mkv> <office.png> <out.mp4>"""
import cv2, numpy as np, subprocess, sys
D, OFFICE, OUT = sys.argv[1:4]; FPS, END, CTA = 30, 1288, 1156  # frames
full = lambda z=1.0: (z, 580*(1-z), 700*(1-z), 0.)
band = lambda z=.85: (z, min(81, 591-600*z), 1034-400*z, 1.)
CTAV = (1.35, -335., 545., 1.)
M = [(3.300, 0, full(1.08)), (3.72, .44, band()), (4.933, 0, band(.93)), (9.52, .5, band()), (13.62, .5, band(.93)), (16.4, 0, band()),
     (19.0, .42, full()), (20.74, .42, band()), (22.133, 0, band(.93)), (26.66, .5, band()), (29.03, .5, band(.93)), (30.89, .5, band()),
     (34.16, .42, full()), (35.633, 0, full(1.08)), (36.733, 0, full())]
def at(t):
    v = np.array(full())
    for t0, d, to in M:
        if t < t0 - 1e-3: break
        p = 1 if d == 0 else min(1, (t - t0) / d); e = 4*p**3 if p < .5 else 1 - (2 - 2*p)**3 / 2
        v = v + (np.array(to) - v) * e
    return v
b = cv2.imread(OFFICE)[:, :, :3][38:198, 11:101]
o = cv2.GaussianBlur(cv2.resize(b, (540, 960), interpolation=cv2.INTER_CUBIC), (0, 0), 5)
o = np.clip(cv2.resize(o, (1080, 1920), interpolation=cv2.INTER_CUBIC).astype(np.float32) * np.float32([.93, .96, .985]) * .95, 0, 255)
grain = np.random.default_rng(1).normal(0, 1.6, (2000, 1160, 1)).astype(np.float32)
ramp = np.clip((np.arange(1920) - 1480) / 330, 0, 1).astype(np.float32)[:, None, None] ** 1.3  # charcoal at the foot, only when he is low
rd = lambda n, pf: subprocess.Popen(["ffmpeg", "-v", "error", "-i", f"{D}/{n}.mkv", "-f", "rawvideo", "-pix_fmt", pf, "-"], stdout=subprocess.PIPE)
w = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", "1080x1920", "-r", "30", "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
     "-c:v", "libx264", "-crf", "15", "-g", "30", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", OUT], stdin=subprocess.PIPE)
F, A = rd("s_fg", "bgr24"), rd("s_a", "gray")
for i in range(END):
    if i == CTA: F, A = rd("c_fg", "bgr24"), rd("c_a", "gray")
    f = np.frombuffer(F.stdout.read(1080*1920*3), np.uint8).reshape(1920, 1080, 3); a = np.frombuffer(A.stdout.read(1080*1920), np.uint8).reshape(1920, 1080)
    s, x, y, g = at(i / FPS) if i < CTA else CTAV
    m = np.float32([[s, 0, x], [0, s, y]])
    f = cv2.warpAffine(f, m, (1080, 1920), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    a = np.clip((cv2.warpAffine(a, m, (1080, 1920), borderMode=cv2.BORDER_REPLICATE).astype(np.float32) / 255 - .12) / .8, 0, 1)
    # his sleeve runs off the side of the recording: carry its outline on, sloping down, to the edge of the frame
    for e, step in ((int(s*1080 + x) - 3, 1), (int(x) + 3, -1)):
        for d, c in enumerate(range(e + step, 1080 if step > 0 else -1, step), 1):
            if not 0 <= c < 1080 or not 0 <= e < 1080: break
            k = int(1.4 * d); a[k:, c] = a[:1920-k, e]; a[:k, c] = 0; f[k:, c] = f[:1920-k, e]
    wrap = cv2.resize(cv2.GaussianBlur(cv2.resize(1 - a, (270, 480), interpolation=cv2.INTER_AREA), (0, 0), 4), (1080, 1920))[..., None] * .16
    a = a[..., None]; dy, dx = (i*37) % 80, (i*53) % 80
    B = o + grain[dy:dy+1920, dx:dx+1080]
    r = (f + (B - f) * wrap) * a + B * (1 - a)
    if g > 0: r += (np.float32([45, 37, 32]) - r) * ramp * (.93 * g)
    w.stdin.write(np.clip(r, 0, 255).astype(np.uint8).tobytes())
w.stdin.close(); w.wait()
