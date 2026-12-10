"""Word-accurate spans for every line used by spec.REELS (+ CTA splices). Writes work/spans.json:
{lineID: {"src": bank, "pieces": [[in, out], ...], "words": [{text,start,end} source times]}}"""
import csv, json, os
from spec import REELS
VL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../vo-library")
rows = {r["ID"]: r for r in csv.DictReader(open(f"{VL}/bank-lines.tsv"), delimiter="\t")}
MAXGAP, PRE, POST = 0.40, 0.10, 0.16
def words(src): w = json.load(open(f"{VL}/{src}.json")); return w["words"] if isinstance(w, dict) else w
def span(src, a, b, label):
    ws = [w for w in words(src) if w["start"] >= a - 0.12 and w["start"] < b and w["text"].strip()]
    assert ws, label
    for w in ws: w["end"] = min(w["end"], w["start"] + 0.9)   # whisper stretches last words
    pieces, cur = [], [ws[0]["start"] - PRE, None]
    for p, n in zip(ws, ws[1:]):
        if n["start"] - p["end"] > MAXGAP:
            cur[1] = p["end"] + MAXGAP / 2; pieces.append(cur); cur = [n["start"] - MAXGAP / 2, None]
    cur[1] = ws[-1]["end"] + POST; pieces.append(cur)
    return {"src": src, "pieces": [[round(x, 3), round(y, 3)] for x, y in pieces],
            "words": [{"text": w["text"].strip(), "start": w["start"], "end": w["end"]} for w in ws]}
out = {}
for rk, R in REELS.items():
    for lid, _ in R["lines"]:
        r = rows[lid]; a, b = map(float, r["Best take (s)"].split("-"))
        out[lid] = span(r["Bank file"], a, b, lid)
    src, a, b = R["cta"]
    out[f"CTA-{rk}"] = span(src, a + 0.1, b, rk)
json.dump(out, open("work/spans.json", "w"), indent=1)
for k, v in out.items():
    d = sum(y - x for x, y in v["pieces"])
    print(f"{k:12s} {v['src'][:22]:22s} {d:5.2f}s {len(v['pieces'])}p  {' '.join(w['text'] for w in v['words'])}")
