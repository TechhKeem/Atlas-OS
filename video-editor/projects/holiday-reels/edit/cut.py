"""Holiday reels (2026-12-24): Kids Beneficiary (holding the present) + Raise Already Spent (by the Christmas tree), Dec 24
Raw Footage. Organic reels (rotation), CTA Comment PLAN: Kids ends on his "Comment the word plan..." take from RMDs.mp4 (his
recording ends on follow/share); Raise keeps its own CTA. Same tight-cut method as projects/fed-quiz-ads/edit/cut.py.
Usage: python edit/cut.py kids|raise
"""
import json, os, re, subprocess, sys
E = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(E); TR = os.path.join(R, "..", "..", "raw-footage", "transcripts")
FPS, PAD = 30, 0.2
ADS = {
    "kids": [("kids_beneficiary", 0, 15), ("kids_beneficiary", 18, 25), ("kids_beneficiary", 26, 45), ("kids_beneficiary", 46, 65), ("kids_beneficiary", 66, 79),
             ("kids_beneficiary", 80, 83), ("kids_beneficiary", 84, 98), ("kids_beneficiary", 99, 111), ("kids_beneficiary", 112, 123), ("kids_beneficiary", 124, 130), ("rmds", 60, 82)],
    "raise": [("raise_spent", 6, 22), ("raise_spent", 26, 33), ("raise_spent", 43, 53), ("raise_spent", 54, 68), ("raise_spent", 70, 93)],
}


def run(c):
    r = subprocess.run(c, capture_output=True, text=True)
    if r.returncode: raise SystemExit(r.stderr[-1500:])
    return r.stderr


# whisper timing fixes (checked on the audio): sick leave 80-83 = the retake "it counts toward the" after the false start "It counts,"
# whisper timing fixes (checked on the audio): kids 112-123 = the second take "The rules all depend on your state. So talk to a professional."
FIX = {"kids_beneficiary": {112: (67.52, 67.56), 113: (67.56, 67.80), 114: (67.80, 68.10), 115: (68.10, 68.36), 116: (68.36, 68.54), 117: (68.54, 68.66),
                            118: (68.66, 68.94), 119: (69.28, 69.48), 120: (69.48, 69.68), 121: (69.68, 69.84), 122: (69.84, 69.92), 123: (69.92, 70.42)}}
SIL = {}
def silences(src):
    if src not in SIL:
        err = run(["ffmpeg", "-hide_banner", "-i", os.path.join(R, "raw", src + ".mp4"), "-af", "silencedetect=noise=-32dB:d=0.25", "-f", "null", "-"])
        SIL[src] = list(zip(map(float, re.findall(r"silence_start: ([\d.]+)", err)), map(float, re.findall(r"silence_end: ([\d.]+)", err))))
    return SIL[src]


if __name__ == "__main__":
    AD = sys.argv[1]; W = os.path.join(R, "work", AD); os.makedirs(W, exist_ok=True)
    snap = lambda x: round(x * FPS) / FPS
    segs, words_out, pieces, off = [], [], [], 0.0
    for k, (src, w0, w1) in enumerate(ADS[AD]):
        ws = [w for w in json.load(open(os.path.join(TR, src + ".json")))["words"] if w.get("type", "word") == "word"]; sil = silences(src)
        for i, (t0, t1) in FIX.get(src, {}).items(): ws[i] = dict(ws[i], start=t0, end=t1)
        ws0, we1 = ws[w0]["start"], ws[w1]["end"]
        c = [e for s, e in sil if ws0 - 0.6 <= e <= ws[w0]["end"] - 0.05]
        a = max(c) - PAD if c else ws0 - 0.03
        c = [s for s, e in sil if ws[w1]["start"] + 0.05 <= s <= we1 + 0.6]
        b = (min(c) if c else we1 + 0.05) + PAD
        cuts = [(s + PAD, e - PAD) for s, e in sil if s > a + PAD and e < b - PAD and e - s > 0.4 + 2 * PAD - 0.4 and e - s > 0.4]
        iv, t = [], a
        for s, e in cuts:
            if s > t: iv.append((t, s))
            t = max(t, e)
        iv.append((t, b))
        iv = [(snap(x), snap(y)) for x, y in iv if snap(y) - snap(x) >= 2 / FPS]
        def M(tt):
            o = off
            for x, y in iv:
                if tt < x: return o
                if tt <= y: return o + tt - x
                o += y - x
            return o
        for i in range(w0, w1 + 1):
            w = ws[i]; words_out.append(dict(text=w["text"], start=round(M(w["start"]), 3), end=round(M(w["end"]), 3), src=src, i=i, piece=k))
        dur = sum(y - x for x, y in iv)
        sel = "+".join(f"between(t,{x:.4f},{y:.4f})" for x, y in iv)
        seg = os.path.join(W, f"seg{k}.mkv")
        run(["ffmpeg", "-y", "-i", os.path.join(R, "raw", src + ".mp4"), "-filter_complex",
             f"[0:v]select='{sel}',setpts=N/{FPS}/TB,scale=1080:1920,eq=contrast=1.04:saturation=1.06,colorbalance=rs=0.02:bs=-0.02,format=yuv420p[v];"
             f"[0:a]aselect='{sel}',asetpts=N/SR/TB,aresample=48000,aformat=channel_layouts=stereo[a]",
             "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "17", "-preset", "fast", "-g", "30", "-r", str(FPS), "-c:a", "pcm_s16le", seg])
        segs.append(seg); pieces.append(dict(src=src, start=round(off, 3), dur=round(dur, 3), iv=iv)); off += dur
    lst = os.path.join(W, "list.txt"); open(lst, "w").write("".join(f"file '{s}'\n" for s in segs))
    run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-map", "0:v", "-c", "copy", os.path.join(W, "main.mp4")])
    run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-map", "0:a", "-c", "copy", os.path.join(W, "vo.wav")])
    for s in segs: os.remove(s)
    os.remove(lst)
    total = float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", os.path.join(W, "vo.wav")]) or 0) or off
    json.dump(dict(total=round(off, 3), pieces=pieces), open(os.path.join(W, "map.json"), "w"), indent=1)
    json.dump(words_out, open(os.path.join(W, "words.json"), "w"))
    print(f"{AD}: {len(segs)} pieces, {off:.2f}s")
