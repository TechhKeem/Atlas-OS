"""Cut plan for the Trump Account / stock gifts reel. Keeps the best take of each line (word indices into
transcripts/raw_main.json), compresses silences > MAXGAP to MAXGAP, writes work/cuts.json (source in/out list) and
work/words.json (kept words retimed to the edit). Usage: python plan.py"""
import json, os
D = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(D, "..")
W = json.load(open(os.path.join(R, "transcripts/raw_main.json")))
W = W["words"] if isinstance(W, dict) else W
SIL = [tuple(map(float, l.split())) for l in open(os.path.join(R, "work/sil.txt")) if l.strip()]
MAXGAP, PAD = 0.46, 0.08
# (first word idx, last word idx, tag)
SEGS = [
    (1, 26, "open"),         # Alright y'all, so I finally did it... here's why.
    (38, 55, "before"),      # so I made a video about Trump accounts before, but let me dive a little bit further.
    (75, 96, "love"),        # For those of you who don't know, love him or hate him, Trump created retirement accounts for children.
    (98, 160, "explain"),    # Now typically... free thousand dollars... in this account.
    (214, 229, "ninety"),    # Now here's the thing, about 90% of parents haven't yet opened up these accounts.
    ((102.30, 104.74), None, "reason"),  # 2nd take (whisper merged both): here's the main reason why I opened up the accounts.
    (250, 266, "funnel"),    # This now gives a funnel for billionaires... gift shares to children in America.  (LOGOS)
    (306, 323, "elon"),      # Elon Musk said that he will give a share of SpaceX to every child per year in America.
    (325, 349, "spacex"),    # Think about that. If SpaceX... million dollar shares on its own.
    (413, 417, "snowball"),  # (2nd "billionaires... gift shares" line cut as a repeat) Think about the possibilities here.  #  # This could potentially start a snowball... Think about the possibilities here.
    (431, 440, "why"),       # (2nd "reason why I opened" cut as a repeat) Love them and hate them. It's a great idea.  #       # That is the reason why I opened up the Trump account. Love them and hate them. It's a great idea.
    (465, 475, "free1k"),    # and it's a free thousand dollars if you can get it.
    (496, 505, "pride"),     # Put your pride aside and take advantage of these accounts.
]


def real_words(a, b):
    return [w for w in W[a:b + 1] if w["text"].strip()]


def speech_spans(t0, t1):
    """Split [t0,t1] into spoken spans, cutting detected silences longer than MAXGAP."""
    spans, cur = [], t0
    SILS = [(s, e) for s, e in SIL if not (e <= t0 or s >= t1 or e - s <= MAXGAP)]
    for s, e in SILS:
        s2, e2 = max(s, t0), min(e, t1)
        if s2 >= t1 - 0.05: break
        if e >= t1:   # silence runs past the segment end: close the last span and stop
            spans.append([cur, min(s2 + MAXGAP / 2, t1)]); cur = t1; break
        if s2 - cur > 0.05: spans.append([cur, s2 + MAXGAP / 2])
        cur = e2 - MAXGAP / 2
    if t1 - cur > 0.05: spans.append([cur, t1])
    return spans


cuts, words, t = [], [], 0.0
# extra seconds kept after a segment's last word (headline reads, the logo orbit, the closing beat)
HOLD = {"ninety": 0.8, "funnel": 0.9, "explain": 0.3, "pride": 0.1}
RETAKE = [("So", 101.80, 102.18), ("here's", 102.36, 102.60), ("the", 102.60, 102.72), ("main", 102.72, 102.94),
          ("reason", 102.94, 103.22), ("why", 103.22, 103.48), ("I", 103.48, 103.76), ("opened", 103.76, 104.06),
          ("up", 104.06, 104.20), ("the", 104.20, 104.36), ("accounts.", 104.36, 104.64)]
for a, b, tag in SEGS:
    if b is None:   # explicit source times (re-transcribed retake)
        ws = [{"text": x, "start": s0, "end": e0} for x, s0, e0 in RETAKE if s0 >= a[0] - 0.01]
        t0, t1 = a
    else:
        ws = real_words(a, b)
        t0 = ws[0]["start"] - PAD
        t1 = min(ws[-1]["end"], ws[-1]["start"] + 0.7) + PAD   # clamp whisper's stretched last words
    spans = speech_spans(t0, t1)
    spans[-1][1] += HOLD.get(tag, 0)   # silent hold on picture, not cut by silence removal
    for s, e in spans:
        e = s + round((e - s) * 30) / 30   # whole frames, so picture and voice stay in sync piece by piece
        cuts.append({"src_in": round(s, 3), "src_out": round(e, 3), "start": round(t, 3), "tag": tag})
        for w in ws:
            if s <= w["start"] < e:
                words.append({"text": w["text"].strip(), "start": round(t + w["start"] - s, 3),
                              "end": round(t + min(w["end"], e) - s, 3), "tag": tag})
        t += e - s
json.dump(cuts, open(os.path.join(R, "work/cuts.json"), "w"), indent=1)
json.dump(words, open(os.path.join(R, "work/words.json"), "w"), indent=1)
by = {}
for c in cuts: by.setdefault(c["tag"], [c["start"], 0]); by[c["tag"]][1] = c["start"] + c["src_out"] - c["src_in"]
for k, (s, e) in by.items(): print(f"{k:9s} {s:6.2f}-{e:6.2f} ({e-s:4.1f}s)")
print("TOTAL", round(t, 2), "s,", len(cuts), "cuts")
