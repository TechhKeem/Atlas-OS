"""Hakeem's 2026-12-10 standard: every cut lands <= 0.2 s from the words, measured on speech energy (whisper end times
stretch). Rewrites work/spans.json pieces in place: onset-0.2 .. offset+0.2; pauses > 0.4 s inside a line -> 0.2 s each side.
Needs 16 kHz mono copies of each source (scratchpad bank/*.wav, vo5/*.wav)."""
import json, subprocess, numpy as np, os
SC = "/tmp/claude-0/-workspace-Atlas-OS/ade95c94-58be-5bab-81a3-4ee350e7f307/scratchpad"
WAV = {"bank-connectors": "bank/b01", "bank-who-i-help": "bank/b02", "bank-authority": "bank/b03", "bank-mom-protection": "bank/b04",
       "bank-the-close": "bank/b05", "bank-retirement-truths": "bank/b06", "bank-hooks": "bank/b07", "bank-plan-steps": "bank/b08",
       "retiring-traditional-advice": "vo5/IMG_3785", "tsp-question-chain": "vo5/IMG_3783", "bulletproof-retirement-blueprint": "vo5/IMG_3787"}
PAD, GAP, HOP = 0.20, 0.40, 0.01
cache = {}
def env(src):
    if src not in cache:
        a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f"{SC}/{WAV[src]}.wav", "-f", "s16le", "-ac", "1", "-ar", "16000", "-"],
                                         capture_output=True).stdout, np.int16).astype(np.float32) / 32768
        n = int(len(a) / 160); fr = a[:n * 160].reshape(n, 160)
        db = 20 * np.log10(np.sqrt((fr ** 2).mean(1)) + 1e-9)
        db = np.convolve(db, np.ones(3) / 3, "same")
        thr = max(np.percentile(db, 10) + 14, db.max() - 42)
        cache[src] = (db > thr, thr)
    return cache[src]
S = json.load(open("work/spans.json"))
VL = "../../vo-library"
def allw(src):
    w = json.load(open(f"{VL}/{src}.json")); w = w["words"] if isinstance(w, dict) else w
    return [x for x in w if x["text"].strip()]
for k, v in S.items():
    voiced, thr = env(v["src"])
    ws = v["words"]; a0 = ws[0]["start"] - 0.25; b0 = min(ws[-1]["start"] + 0.9, ws[-1]["end"]) + 0.45
    W = allw(v["src"])   # never reach into the neighbouring words of the recording
    prev = [x["end"] for x in W if x["end"] <= ws[0]["start"] - 0.02]
    nxt = [x["start"] for x in W if x["start"] > ws[-1]["start"] + 0.02]
    if prev: a0 = max(a0, min(prev[-1] + 0.05, ws[0]["start"] - 0.05))
    if nxt: b0 = min(b0, max(nxt[0] - 0.08, ws[-1]["start"] + 0.15))
    i0, i1 = int(a0 / HOP), int(b0 / HOP)
    seg = voiced[i0:i1]
    runs, cur = [], None   # voiced runs >= 60 ms
    for j, x in enumerate(seg):
        if x and cur is None: cur = j
        if (not x or j == len(seg) - 1) and cur is not None:
            if j - cur >= 6: runs.append([cur, j])
            cur = None
    if not runs: print("NO SPEECH", k); continue
    t = lambda j: round(a0 + j * HOP, 3)
    pieces, s0, e0 = [], runs[0][0], runs[0][1]
    for r in runs[1:]:
        if (r[0] - e0) * HOP > GAP: pieces.append([t(s0) - PAD, t(e0) + PAD]); s0 = r[0]
        e0 = r[1]
    pieces.append([t(s0) - PAD, t(e0) + PAD])
    old = sum(b - a for a, b in v["pieces"]); v["pieces"] = [[round(a, 3), round(b, 3)] for a, b in pieces]
    new = sum(b - a for a, b in v["pieces"])
    print(f"{k:12s} {old:5.2f}s -> {new:5.2f}s  {len(pieces)}p")
json.dump(S, open("work/spans.json", "w"), indent=1)
