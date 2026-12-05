"""TSP (talking head). Best take of each line by SOURCE time range; retakes ("here's what no one's telling you" x3,
"market drops 30%" x2, the whole DMV paragraph x2, "first pension covers" x2, "decades serving" x2, CTA x3) dropped.
Pauses squeezed to MAXGAP; cuts snapped to whole frames. Writes work/cuts.json + work/words.json (retimed)."""
import json, os
D = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(D)
W = json.load(open(os.path.join(R, "transcripts/raw.json")))["words"]
SIL = [tuple(map(float, l.split())) for l in open(os.path.join(R, "work/sil.txt")) if l.strip()]
MAXGAP, PAD = 0.3, 0.08
SEGS = [  # (first word start, last word start, tag)
    (1.17, 9.87, "hook"),          # You've worked 20, 25, maybe 30 years ... this entire time.
    (15.97, 17.25, "nobody"),      # here's what no one's telling you at the agency.
    (18.03, 18.97, "notprot"),     # Your TSP is not protected.
    (20.03, 20.83, "drop"),        # If the market drops 30%,
    (24.75, 27.01, "drop2"),       # the year you retire, your TSP drops with it.
    (27.67, 31.01, "window"),      # You can't go back to work, can't make it up. That window is closed.
    (52.49, 54.77, "dmv"),         # I talk to federal employees in the DMV every week.   (2nd take: cleaner)
    (55.63, 66.83, "gs"),          # GS-12s, GS-13s ... last them 25 years or more.
    (67.61, 71.55, "good"),        # Here's the good part. You don't have to gamble ...
    (76.41, 88.43, "way"),         # there's a way to take a portion of your TSP ... how long you live.
    (92.27, 94.87, "fers"),        # Your FERS pension covers some of your expenses.
    (95.83, 96.71, "ss"),          # Social Security covers some,
    (98.95, 99.65, "gap"),         # but there's usually a gap.
    (100.21, 101.55, "fills"),     # This fills that gap.
    (108.14, 113.16, "serve"),     # You spend decades serving, the last thing ... run out of money.
    (129.21, 131.83, "cta1"),      # If you got a TSP and you're five to 10 years from retirement,
    (139.33, 142.71, "cta"),       # Comment the word plan and I'll reach out to you personally. Let's talk.
]


def spans_for(t0, t1):
    spans, cur = [], t0
    for s, e in SIL:
        if e <= t0 or s >= t1 or e - s <= MAXGAP: continue
        if s <= t0: cur = max(cur, e - MAXGAP / 2); continue
        if s >= t1 - 0.05: break
        if e >= t1: spans.append([cur, min(s + MAXGAP / 2, t1)]); cur = t1; break
        spans.append([cur, s + MAXGAP / 2]); cur = e - MAXGAP / 2
    if t1 - cur > 0.05: spans.append([cur, t1])
    return spans


cuts, words, used, t = [], [], [], 0.0
for a, b, tag in SEGS:
    ws = [w for w in W if a - 0.005 <= w["start"] <= b + 0.005]
    t0 = ws[0]["start"] - PAD; t1 = min(ws[-1]["end"], ws[-1]["start"] + 0.7) + PAD
    for s, e in spans_for(t0, t1):
        if cuts and s < cuts[-1]["src_out"]: s = cuts[-1]["src_out"]
        if e - s < 0.1: continue
        e = s + round((e - s) * 30) / 30
        cuts.append({"src_in": round(s, 3), "src_out": round(e, 3), "start": round(t, 3), "tag": tag})
        for w in ws:
            if w["start"] < e and w["end"] > s + 0.05 and not any(x is w for x in used):
                used.append(w)
                words.append({"text": w["text"], "start": round(t + max(w["start"] - s, 0), 3), "end": round(t + min(w["end"], e) - s, 3), "tag": tag})
        t += e - s
json.dump(cuts, open(os.path.join(R, "work/cuts.json"), "w"), indent=1)
json.dump(words, open(os.path.join(R, "work/words.json"), "w"), indent=1)
by = {}
for c in cuts: by.setdefault(c["tag"], [c["start"], 0]); by[c["tag"]][1] = c["start"] + c["src_out"] - c["src_in"]
for k, (s, e) in by.items(): print(f"{k:8s} {s:6.2f}-{e:6.2f}")
print("TOTAL", round(t, 2), "s,", len(cuts), "pieces,", len(words), "words")
