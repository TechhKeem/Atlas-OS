"""Kay Example (talking head, friend demo): one take, tight cuts. Pauses longer than MAXGAP are squeezed to MAXGAP
(Hakeem's overlay spec: minimal dead space). Writes work/cuts.json and work/words.json (retimed)."""
import json, os
D = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(D)
W = [w for w in json.load(open(os.path.join(R, "transcripts/raw.json")))["words"] if w["text"].strip()]
SIL = [tuple(map(float, l.split())) for l in open(os.path.join(R, "work/sil.txt")) if l.strip()]
MAXGAP, T0, T1 = 0.3, 0.0, 56.25
PROTECT = [(w['start'] - 0.25, w['start'] + 2.5) for w in W if w['text'].lower().startswith('number')]  # number orbits: no cuts here
spans, cur = [], T0
for s, e in SIL:
    if e - s <= MAXGAP or s >= T1: continue
    if any(s < b and e > a for a, b in PROTECT): continue
    if s > cur + 0.05: spans.append([cur, s + MAXGAP / 2])
    cur = e - MAXGAP / 2
if T1 > cur + 0.05: spans.append([cur, T1])
cuts, words, t = [], [], 0.0
for s, e in spans:
    e = s + round((e - s) * 30) / 30
    cuts.append({"src_in": round(s, 3), "src_out": round(e, 3), "start": round(t, 3), "tag": "all"})
    for w in W:
        if s <= w["start"] < e:
            words.append({"text": w["text"], "start": round(t + w["start"] - s, 3), "end": round(t + min(w["end"], e) - s, 3), "src": w["start"]})
    t += e - s
json.dump(cuts, open(os.path.join(R, "work/cuts.json"), "w"), indent=1)
json.dump(words, open(os.path.join(R, "work/words.json"), "w"), indent=1)
print("TOTAL", round(t, 2), "s,", len(cuts), "pieces")
