"""Demo-board look (reels-edit style demo-board-shorts) in FK colours: one white board above Hakeem, a camera that flies from
picture to picture, he fills the frame for the hook, the "every month" line and the payoff. Writes hf/index.html."""
import json, os
E = os.path.dirname(os.path.abspath(__file__)); W = json.load(open(f"{E}/words.json")); VID = W["dur"]; DUR = round(VID + 0.5, 3)  # half a second longer on the quiz card
R = [[w[0], w[1]] for w in json.load(open(f"{E}/transcripts/reel.json"))]
for i, r in enumerate(R):
    if r[0] == "I" and R[i+1][0] == "send": r[0] = "I'll"
KEY = {"sick", "leave", "2,087", "six", "months", "one", "full", "year", "added", "amount", "sooner", "cash.", "burn", "eligible", "PLAN", "quiz.", "pension", "catches."}
KEY1 = ["sick leave", "sick leave", "2,087", "one full year"]
# caption groups: (first word index from text, words, sage word)
G = """Federal employees,|*employees,
your sick leave|*sick *leave
is worth more|*more
than you think.|*think.
And here's why.|*why.
Under FERS,|*FERS,
unused sick leave|*sick *leave
gets added|*added
to your service time|*service *time
when your pension|*pension
is calculated.|*calculated.
So about|
2,087 hours|*2,087
equals one full year|*full *year
of credit.|*credit.
So if you retire|*retire
with six months|*six *months
of sick leave,|*sick *leave,
your pension|*pension
is figured as if|
you work|
six more months|*six *more *months
every month!|
of your life.|*life.
But here's two catches.|*two *catches.
It counts toward|*counts
the amount|*amount
of your pension,|*pension,
not towards whether|*not
you're eligible|*eligible
to retire.|*retire.
It won't get you|*won't
a retirement date|*date
sooner|*sooner
and it doesn't|*doesn't
pay out as cash.|*cash.
So if you're healthy,|*healthy,
don't burn it|*burn
in your last year|*last *year
just because|
it's there.|
Every hour|*hour
you keep|*keep
can be|
a bigger check!|
for the rest|
of your life.|*life.
Listen,!|
comment, plan,!|
and I'll send you|
a free retirement quiz.|*free""".split("\n")
i, caps = 0, []
for g in G:
    txt, keys = g.split("|"); hide = txt.endswith("!"); txt = txt.rstrip("!"); ws = txt.split(" "); keys = {k[1:] for k in keys.split()}
    for k, w in enumerate(ws):
        assert w.lower() == R[i+k][0].lower(), (w, R[i+k])
    caps.append([R[i][1], " ".join(f"<b>{w}</b>" if w in keys else w for w in ws), hide]); i += len(ws)
assert i == len(R), (i, len(R))
html = ""
cj = []
MOVES = [(3.78, 4.14), (19.02, 19.36), (20.80, 21.14), (34.18, 34.46), (38.36, 38.5)]
for n, (t, h, hide) in enumerate(caps):
    end = caps[n+1][0] if n + 1 < len(caps) else DUR
    if hide: continue
    for a, b in MOVES:  # no caption while he moves between full frame and card, so one never crosses his face
        if t < a < end: end = a + .03
        elif a <= t < b: t = b + .03
    y = 1530 if t < 3 else 1330 if (t < 3.95 or 19 < t < 20.95 or 34.3 < t < 38.4) else 1500 if t > 38.4 else 925
    html += f'<div class="cap" id="c{n}" style="top:{y}px"><span>{h}</span></div>\n'
    cj.append([f"#c{n}", round(max(0, t - 0.03), 3), round(end - 0.03, 3)])
cells = "".join(f'<i class="mo"><b>{m}</b></i>' for m in "JFMAMJJASOND")
tiles = "".join('<i class="tile"></i>' for _ in range(6))
days = "".join(f'<i class="d{" on" if d == 25 else ""}">{d if 1 <= d <= 31 else ""}</i>' for d in range(0, 35))
page = open(f"{E}/board.html").read()
for k, v in dict(VID=VID, DUR=DUR, CAPS=html, CAPJ=json.dumps(cj), MONTHS=cells, TILES=tiles, DAYS=days).items(): page = page.replace("{{" + k + "}}", str(v))
open(f"{E}/hf/index.html", "w").write(page); print("ok", len(cj), "captions", DUR)
