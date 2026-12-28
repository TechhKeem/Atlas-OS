"""Graphics and captions over the finished picture (base.py). Writes hf/index.html.  Usage: python build_hf.py <work dir>"""
import json, os, sys
E = os.path.dirname(os.path.abspath(__file__)); W = sys.argv[1]; DUR = round(json.load(open(f"{W}/cut.json"))["dur"] + .6, 3)
R = json.load(open(f"{W}/vo.json"))["words"]
G = """Okay, so listen|
to this.|*this.
I got two neighbors,|*two
the same savings,|*savings,
the same market.|*market.
One ran out|*One
of money at 78.|*78.
The other one|*other
didn't.|*didn't.
The difference|
wasn't how much|*wasn't
they saved.|*saved.
It was when|*when
the market dropped|*dropped
and how they took|*how
their income.|*income.
A lot of people|
retire when|*retire
the market drops|*drops
and then they|
go back to work.|*work.
Not because|*Not
they didn't save,|*save,
but because|
their income|*income
depended on|*depended
the market.|*market.
Retirement income|*income
should come from|
somewhere that|
the market|*market
can't touch.|*can't *touch.
A private pension|*private *pension
account.|
That's just|
an account that|
pays you a check|*check
every single month|*every *month
for life.|*life.
It covers the bills|*bills
no matter what|*no *matter
the market does.|*market
Because your bills|*bills
are covered,|*covered,
you never have|*never
to sell when|*sell
the market is down.|*down.
You can let it grow.|*grow.
Comment PLAN|*PLAN
and I'll send you|
my free|*free
retirement quiz.|*quiz.
It only takes about|
two minutes,|*two *minutes,
but you'll know|
exactly where|*exactly
you stand|*stand
and how to take|*how
your income.|*income.""".split("\n")
n3 = lambda x: x.lower().strip(".,?:"); i, caps = 0, []
for g in G:
    t, k = g.split("|"); ws = t.split(); k = {x[1:] for x in k.split()}
    for n, w in enumerate(ws): assert n3(w) == n3(R[i + n]["text"]), (w, R[i + n])
    caps.append([R[i]["start"], R[i + len(ws) - 1]["end"], " ".join(f"<b>{w}</b>" if w in k else w for w in ws)]); i += len(ws)
assert i == len(R), (i, len(R))
html, cj = "", []
for n, (t, last, h) in enumerate(caps):
    end = min(caps[n + 1][0], last + .95) if n + 1 < len(caps) else DUR
    html += f'<div class="cap" id="cap{n}"><span>{h}</span></div>\n'; cj.append([f"#cap{n}", round(max(0, t - .03), 3), round(end - .03, 3)])
def house(i, x, body):
    return f'''<svg id="{i}" style="left:{x}px;top:132px;transform-origin:50% 100%" width="250" height="252"><rect x="176" y="26" width="30" height="70" fill="#20252D"/><path d="M8 122 L125 22 L242 122 Z" fill="#20252D" stroke="#20252D" stroke-width="14" stroke-linejoin="round"/>
 <rect x="30" y="120" width="190" height="132" fill="{body}"/><rect class="win" x="48" y="146" width="46" height="46" rx="6" fill="#FFE9A8"/><rect class="win" x="156" y="146" width="46" height="46" rx="6" fill="#FFE9A8"/><path d="M71 146 V192 M48 169 H94 M179 146 V192 M156 169 H202" stroke="#20252D" stroke-width="5"/><rect x="104" y="172" width="42" height="80" rx="6" fill="#20252D"/><circle cx="136" cy="214" r="4" fill="#fff"/></svg>'''
# both start with $500,000 at 65 and take out $39,000 a year; the same thirteen yearly returns, once forward and once backward
ret = [-.15, -.10, -.05] + [.08] * 10
def run(s):
    b, o = 500., [500.]
    for r in s: b = max(0, (b - 39) * (1 + r)); o.append(b)
    return o
A, B = run(ret), run(ret[::-1]); print([round(x) for x in A], [round(x) for x in B]); assert A[-1] == 0 and A[-2] > 0
X = lambda k: 60 + k * 700 / 13; Y = lambda v: 342 - v * 236 / 520
path = lambda o: "M" + " L".join(f"{X(k):.1f} {Y(v):.1f}" for k, v in enumerate(o))
tick = lambda c, s=44: f'<svg class="{c}" style="position:absolute;right:14px;top:50%;margin-top:-{s//2}px" width="{s}" height="{s}" viewBox="0 0 54 54"><circle cx="27" cy="27" r="27" fill="#5CA581"/><path d="M15 28 L24 37 L40 19" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'
months = "".join(f'<div style="position:relative;height:80px;border-radius:18px;background:#EDEFF2"><div class="abs lab" style="left:18px;top:20px;font-size:38px">{m}</div>{tick("mt")}</div>' for m in "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split())
bills = "".join(f'<div class="abs" style="left:34px;top:{96 + n * 74}px;width:420px;height:66px;border-radius:18px;background:#EEF5F1"><div class="abs lab" style="left:24px;top:11px;font-size:40px">{b}</div>{tick("bt")}</div>' for n, b in enumerate(["Housing", "Groceries", "Power", "Health care"]))
page = open(f"{E}/board.html").read()
for k, v in dict(DUR=DUR, CAPS=html, CAPJ=json.dumps(cj), H1=house("h1", 70, "#C1C4C8"), H2=house("h2", 490, "#5CA581"), P1=path(A), P2=path(B), ZX=X(13), EW=round(X(3) - 60), MONTHS=months, BILLS=bills).items(): page = page.replace("{{" + k + "}}", str(v))
open(f"{E}/hf/index.html", "w").write(page); print("ok", len(cj), "captions", DUR)
