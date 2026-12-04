"""Don't Do This (talking head, reverse-psychology 4 steps). Best take of each line; retakes, "Finally/Next" fumbles
and the long pause dropped; pauses inside a kept line squeezed to MAXGAP; cuts snapped to whole frames.
Writes work/cuts.json and work/words.json (retimed)."""
import json, os
D = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(D)
W = json.load(open(os.path.join(R, "transcripts/raw.json")))["words"]
SIL = [tuple(map(float, l.split())) for l in open(os.path.join(R, "work/sil.txt")) if l.strip()]
MAXGAP, PAD = 0.3, 0.08
SEGS = [(0, 9, "hook"), (21, 30, "s1"), (35, 47, "s2"), (52, 62, "s3"), (77, 106, "s4"),
        (107, 136, "close"), (144, 164, "name"), (165, 179, "cta")]


def spans_for(t0, t1):
    spans, cur = [], t0
    for s, e in SIL:
        if e <= t0 or s >= t1 or e - s <= MAXGAP: continue
        if s <= t0:   # silence straddles the start: just begin after it
            cur = max(cur, e - MAXGAP / 2); continue
        s2 = s
        if s2 >= t1 - 0.05: break
        if e >= t1: spans.append([cur, min(s2 + MAXGAP / 2, t1)]); cur = t1; break
        spans.append([cur, s2 + MAXGAP / 2]); cur = e - MAXGAP / 2
    if t1 - cur > 0.05: spans.append([cur, t1])
    return spans


cuts, words, t = [], [], 0.0
for a, b, tag in SEGS:
    ws = W[a:b + 1]
    t0 = ws[0]["start"] - PAD; t1 = min(ws[-1]["end"], ws[-1]["start"] + 0.7) + PAD
    for s, e in spans_for(t0, t1):
        if cuts and s < cuts[-1]["src_out"]: s = cuts[-1]["src_out"]
        if e - s < 0.1: continue
        e = s + round((e - s) * 30) / 30
        cuts.append({"src_in": round(s, 3), "src_out": round(e, 3), "start": round(t, 3), "tag": tag})
        for w in ws:
            if s <= w["start"] < e:
                words.append({"text": w["text"], "start": round(t + w["start"] - s, 3), "end": round(t + min(w["end"], e) - s, 3), "tag": tag})
        t += e - s
json.dump(cuts, open(os.path.join(R, "work/cuts.json"), "w"), indent=1)
json.dump(words, open(os.path.join(R, "work/words.json"), "w"), indent=1)
by = {}
for c in cuts: by.setdefault(c["tag"], [c["start"], 0]); by[c["tag"]][1] = c["start"] + c["src_out"] - c["src_in"]
for k, (s, e) in by.items(): print(f"{k:6s} {s:6.2f}-{e:6.2f}")
print("TOTAL", round(t, 2), "s,", len(cuts), "pieces")
