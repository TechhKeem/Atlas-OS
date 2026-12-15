"""TSP voiceover + b-roll: Hakeem's voice = the cut talking-head soundtrack (edit/vo.wav). Picture = one clip per beat,
each <= 2.5 s, each used once, matched to the words (new B Roll uploads of 2026-12-05 + Authority clips no earlier reel
used). All clips muted, one grade, HLG -> bt709, 1080x1920 30 fps. Writes vo-edit/hf/assets/broll.mp4 + shots.json."""
import json, os, subprocess
V = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(V)
LIB = os.path.join(R, "..", "clip-library")
NEW, RAW = os.path.join(LIB, "new-1205b", "files"), os.path.join(LIB, "raw")
TOTAL = 66.966
# (end time on the VO timeline, source, start offset in the clip, what the words say)
SHOTS = [
    (1.45, "IMG_2200.MOV", 4.0, "government -> DC, the Potomac"),
    (2.85, "IMG_1535.MOV", 1.0, "30 years -> suited walk to work"),
    (4.95, "IMG_1822.MOV", 1.0, "pension coming -> milestone, tux"),
    (7.20, "IMG_9916.MOV", 20.0, "contributing to your TSP -> laptop, market chart"),
    (8.20, "IMG_0268.MOV", 3.5, "this entire time"),
    (9.97, "IMG_9892.MOV", 2.0, "here's what no one's telling you -> pointing at camera"),
    (11.56, "IMG_0512.MOV", 2.0, "your TSP is not protected"),
    (13.60, "IMG_1315.MOV", 1.0, "if the market drops 30% (drop card)"),
    (15.62, "IMG_0095.MOV", 9.0, "your TSP drops with it (drop card)"),
    (17.60, "IMG_1538.MOV", 5.0, "you can't go back -> walking away"),
    (19.03, "IMG_0228.MOV", 7.0, "that window is closed -> looking out over the water"),
    (21.00, "8660_rooftop_network.mov", 4.0, "I talk to federal employees -> networking [Authority]"),
    (23.20, "IMG_9908.MOV", 6.0, "GS-12s, GS-13s -> booth conversation [Authority]"),
    (25.40, "IMG_0875.MOV", 7.0, "solid careers -> getting dressed for work"),
    (27.73, "IMG_0265.MOV", 4.0, "good salaries, and they're stressed"),
    (30.10, "IMG_0258.MOV", 4.0, "C Fund or S Fund (funds card)"),
    (32.30, "IMG_1082.MOV", 1.0, "last them 25 years (funds card)"),
    (33.60, "IMG_1549.MOV", 2.0, "or more -> family on the move"),
    (35.40, "IMG_0977.MOV", 3.0, "here's the good part -> his daughter"),
    (36.80, "IMG_9290.MOV", 2.0, "gamble on the market -> bowling roll"),
    (38.13, "IMG_2434.MOV", 1.5, "there's a way"),
    (40.50, "c2e775dbd38e4add892719e79d90f42f.MOV", 1.0, "a portion of your TSP (paycheck card)"),
    (42.90, "IMG_3064.mov", 3.0, "separation from service -> resort walk"),
    (45.40, "f30b755b48f0450eba8cba707c866fe1.MOV", 2.0, "guaranteed paycheck for life -> beach"),
    (47.90, "IMG_9702.MOV", 6.0, "no matter how long you live -> ocean"),
    (50.30, "IMG_9705.MOV", 4.0, "pension covers some of your expenses (gap card)"),
    (52.00, "01cbd3a4c95b43aba440bdc214c98226.MP4", 0.3, "Social Security covers some (gap card)"),
    (53.50, "IMG_9895.MOV", 3.0, "there's usually a gap (gap card)"),
    (54.93, "8799_rooftop_interview.mov", 6.0, "this fills that gap -> interview [Authority]"),
    (57.30, "0636_panel.mov", 5.0, "you spend decades serving -> panel stage [Authority]"),
    (59.60, "5659_seated_cream.mov", 4.0, "worrying about running out of money"),
    (62.00, "73a3a05edb3c4909be784a4486777011.mov", 4.0, "TSP, 5-10 years from retirement -> Wealth Summit stage [Authority]"),
    (64.00, "IMG_8802.mov", 10.0, "comment PLAN -> rooftop interview [Authority]"),
    (66.00, "IMG_8740.mov", 3.0, "I'll reach out to you personally -> one-on-one"),
    (TOTAL, "IMG_8737.mov", 2.0, "let's talk -> conversation"),
]
TONEMAP = "zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p"
GRADE = "eq=contrast=1.04:saturation=1.06,colorbalance=rs=0.02:bs=-0.02"


def find(name):
    for d in (NEW, os.path.join(LIB, "new-1205", "files"), LIB):
        if os.path.exists(os.path.join(d, name)): return os.path.join(d, name)
    return os.path.join(RAW, next(f for f in sorted(os.listdir(RAW)) if f.endswith("__" + name) or f.endswith("___" + name)))


def hlg(p):
    t = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=color_transfer", "-of", "csv=p=0", p], capture_output=True, text=True).stdout
    return "arib-std-b67" in t


os.makedirs(os.path.join(V, "clips"), exist_ok=True); os.makedirs(os.path.join(V, "hf", "assets"), exist_ok=True)
parts, t0, out = [], 0.0, []
names = [s[1] for s in SHOTS]; assert len(names) == len(set(names)), "a clip repeats"
for k, (t1, name, ss, why) in enumerate(SHOTS):
    a, b = round(t0 * 30), round(t1 * 30); n = b - a; d = n / 30
    assert d <= 2.5 + 1e-6, (name, d)
    p = find(name); o = os.path.join(V, "clips", f"{k:02d}.mp4")
    vf = (TONEMAP + "," if hlg(p) else "") + f"scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,{GRADE},format=yuv420p"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(ss), "-i", p, "-an", "-vf", vf, "-frames:v", str(n), "-c:v", "libx264", "-crf", "17",
                    "-preset", "medium", "-g", "30", "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", o], check=True)
    got = int(subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", o], capture_output=True, text=True).stdout.strip())
    assert got == n, (name, got, n)
    parts.append(o); out.append({"start": round(a / 30, 3), "end": round(b / 30, 3), "clip": name, "ss": ss, "why": why})
    t0 = t1
open(os.path.join(V, "clips", "list.txt"), "w").write("".join(f"file '{p}'\n" for p in parts))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", os.path.join(V, "clips", "list.txt"), "-c", "copy", os.path.join(V, "hf", "assets", "broll.mp4")], check=True)
json.dump(out, open(os.path.join(V, "shots.json"), "w"), indent=1)
print(len(SHOTS), "shots, longest", max(s["end"] - s["start"] for s in out), "s")
