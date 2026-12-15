"""$2M Overlay: four angles cut from the same footage (Hakeem, 2026-12-05).

Sources: src = the other creator's "$2M lasts forever" clip (plays as the overlay card over t2, his silent reaction);
t1 = his walk-in + "not legit" + "simple math"; t3 = the +100% / -100% rebuttal; tsp = the "Comment the word plan" CTA
borrowed from the TSP recording (same cap and jacket).
Segment = (kind, source, start, end). kind "face" = that take's picture + audio; "ovl" = src audio, src as the card over t2.
"""
import json, os

E = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(E)
WORDS = {k: json.load(open(os.path.join(R, "transcripts", f"{k}.json")))["words"] for k in ("t1", "t3")}
_tsp = json.load(open(os.path.join(R, "..", "tsp-reel", "transcripts", "raw.json")))
WORDS["tsp"] = _tsp["words"] if isinstance(_tsp, dict) else _tsp
# t1 has a false start ("See when people... when people do"); medium.en merged it. Real timings from a re-transcription:
for _i, (_t, _a, _b) in zip(range(14, 18), [("See", 15.84, 15.94), ("When", 16.83, 16.96), ("people", 16.96, 17.20), ("do", 17.20, 17.36)]):
    WORDS["t1"][_i].update(text=_t, start=_a, end=_b)


def w(src, i, j, pre=0.10, post=0.14):
    ws = WORDS[src]
    return ("face", src, round(ws[i]["start"] - pre, 3), round(ws[j]["end"] + post, 3))


def o(a, b):
    return ("ovl", "src", a, b)


# Hakeem's phrases (word indices from transcripts/t1.json, t3.json)
WALK = ("walk", "t1", 0.9, 2.62)                          # walking up to the camera
LEGIT = w("t1", 0, 13)                                    # "Now this is absolutely not legit and it actually grinds my gears, here's why."
SIMPLE = ("face", "t1", 16.74, round(WORDS["t1"][34]["end"] + 0.14, 3))  # "When people do simple math like this, they discredit ... market." (skips the "See when people" false start)
EXPLAIN = w("t1", 35, 37)                                 # "Let me explain."
EX = w("t3", 10, 55)                                      # "if you have money in the stock market over two years ... The average would be zero."
BAL = w("t3", 64, 79)                                     # "However, we know that your balance would actually not be the same. It would be lower."
SEQ = w("t3", 96, 110)                                    # "this is because the average doesn't take into account ... sequence of returns"
PULLUP = w("t3", 117, 140)                                # "nor does it take into the account the fact that we're pulling out money, so when we pull our money on an up year"
UP2 = w("t3", 143, 162, pre=0.06)                         # "we call that profit but when ... down year we call that taking a loss" (drops "yes that")
CTA = ("face", "tsp", 139.22, 142.98)                     # "Comment the word plan and I'll reach out to you personally. Let's talk."

VARIANTS = {
    # 1. Hook/retention, captions only: cold open on the +100/-100 puzzle, then the claim, then the takedown.
    "v1": dict(title="The Average Lie", graphics=False,
               segs=[EX, BAL, o(0.0, 2.80), o(63.18, 79.36), LEGIT, SIMPLE, SEQ, PULLUP, UP2, CTA]),
    # 2. Hook/retention, graphics: open on their payoff ($4.85M), hard cut to "not legit", then how they got there.
    "v2": dict(title="Result First", graphics=True,
               segs=[o(71.34, 79.36), LEGIT, o(3.36, 16.68), o(26.80, 33.12), o(63.18, 71.06), SIMPLE, EXPLAIN,
                     EX, BAL, SEQ, PULLUP, UP2, CTA]),
    # 3. Controversial: walk-in rant first, then their assumptions one by one, then the takedown.
    "v3": dict(title="Not Legit", graphics=True,
               segs=[WALK, LEGIT, o(0.0, 21.56), o(26.80, 33.12), o(43.26, 56.86), o(65.60, 79.36), SIMPLE, EXPLAIN,
                     EX, BAL, SEQ, PULLUP, UP2, CTA]),
    # 4. Controversial, long: "simple math discredits the market" as the hook, the whole clip with reality checks, then the turn.
    "v4": dict(title="Simple Math Lies", graphics=True,
               segs=[SIMPLE, EXPLAIN, o(0.0, 21.56), o(26.80, 41.54), o(43.26, 56.86), o(63.18, 79.36), LEGIT, EX, BAL, SEQ, PULLUP, UP2, CTA]),
}
