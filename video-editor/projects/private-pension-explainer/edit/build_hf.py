"""Graphics and captions over the finished picture (base.py). Writes hf/index.html.  Usage: python build_hf.py <work dir>"""
import json, os, sys
E = os.path.dirname(os.path.abspath(__file__)); W = sys.argv[1]; DUR = round(json.load(open(f"{W}/cut.json"))["dur"] + .8, 3)
R = json.load(open(f"{W}/vo.json"))
# captions: text|sage words. The words must match the transcript in order.
G = """Most people retire|*retire
with savings.|*savings.
Very few retire|*few
with a paycheck.|*paycheck.
That's what the|
private pension is.|*private *pension
Here's how|
it works.|*works.
You take a portion|*portion
of your savings|*savings
and move it|*move
into an|
insurance company.|*insurance *company.
In return,|*return,
it's set up|
to send you|
a check|*check
every month|*every *month
in retirement.|*retirement.
You're turning|
a pile of money|*pile
into a paycheck.|*paycheck.
So, who can it fit?|*who
Someone who's|
getting close|*close
to retirement,|*retirement,
someone with|
no pension,|*no
or a small one|*small
already,|
someone who's|
worried about|*worried
running out|*running *out
of money.|*money.
And why do|*why
people do it?|
Because bills|*bills
come every month.|*every *month.
When Social Security|*Social *Security
and your|
private pension|*private *pension
cover the basics,|*basics,
you're not pulling|*not
grocery money|*grocery
out of the market|*market
on a bad day.|*bad
Now, it's not|*not
for everyone.|
Don't use money|*Don't
you may need soon|*soon
because taking it|
out early|*early
can cost you.|*cost
Want to see if|
this fits your plan?|*fits
Comment PLAN below|*PLAN
and I'll walk you|
right through it.|""".split("\n")
i, caps = 0, []
for g in G:
    t, k = g.split("|"); ws = t.split(); k = {x[1:] for x in k.split()}
    for n, w in enumerate(ws): assert w.lower().strip(".,?:") == R[i + n][0].lower().strip(".,?:"), (w, R[i + n])
    caps.append([R[i][1], R[i + len(ws) - 1][1], " ".join(f"<b>{w}</b>" if w in k else w for w in ws)]); i += len(ws)
assert i == len(R), (i, len(R))
html, cj = "", []
for n, (t, last, h) in enumerate(caps):
    end = min(caps[n + 1][0], last + .95) if n + 1 < len(caps) else DUR
    html += f'<div class="cap" id="cap{n}"><span>{h}</span></div>\n'; cj.append([f"#cap{n}", round(max(0, t - .03), 3), round(end - .03, 3)])
use = lambda x, y, c="", i="", k=1, d="": f'<g transform="translate({x} {y}) scale({k})"><g class="{c}" {f"id={chr(34)}{i}{chr(34)}" if i else ""} {d}><use href="#coin"/></g></g>'
# jar: rows of coins; the top row is the portion that moves
rows = [(294, 4), (244, 4), (194, 4), (144, 4)]; jar, fly, m = "", "", 0
for r, (y, n) in enumerate(rows):
    for j in range(n):
        x = 130 + (j - (n - 1) / 2) * 54
        if r == 3: jar += use(x, y, "mv", f"m{m}"); X, Y = 135 + 58 + x, 270 + 104 + y; fly += f'<g transform="translate({X} {Y})"><g class="fly" data-x="{X}" data-y="{Y}"><use href="#coin"/></g></g>'; m += 1
        else: jar += use(x, y)
months = "".join(f'<div style="position:relative;height:92px;border-radius:18px;background:#EDEFF2"><div class="abs lab" style="left:14px;top:27px;font-size:38px;color:#4a515c">{n}</div><svg class="mck" style="left:104px;top:19px" width="112" height="56"><g transform="scale(.44)"><use href="#check"/></g></svg></div>' for n in "Jan Feb Mar Apr May Jun".split())
pile = ""
for r, n in enumerate([9, 8, 6, 4, 2]):
    for j in range(n): x, y = 405 + (j - (n - 1) / 2) * 62, 320 - r * 56; pile += f'<g transform="translate({x} {y}) scale(1.12)"><g class="pc" data-x="{x}" data-y="{y}"><use href="#coin"/></g></g>'
rowsh = "".join(f'<div class="abs" id="r{n}" style="left:44px;top:{136 + n * 104}px;width:722px;height:92px;border-radius:24px;background:#EEF5F1"><svg style="left:18px;top:16px" width="60" height="60"><circle cx="30" cy="30" r="30" fill="#5CA581"/><path id="ck{n}" d="M17 31 L27 41 L44 21" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg><div class="abs lab" style="left:100px;top:22px;font-size:42px;white-space:nowrap">{t}</div></div>'
                for n, t in enumerate(["Getting close to retirement", "No pension, or a small one", "Worried about running out"]))
ic = {"Housing": '<path d="M6 46 L45 10 L84 46" stroke="#20252D" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 44 V84 H72 V44 L45 20 Z" fill="#20252D"/><rect x="37" y="56" width="17" height="28" fill="#5CA581"/>',
      "Groceries": '<path d="M4 14 H18 L30 60 H74 L84 26 H22" stroke="#20252D" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="36" cy="78" r="8" fill="#5CA581"/><circle cx="68" cy="78" r="8" fill="#5CA581"/>',
      "Power": '<path d="M52 4 L16 52 H42 L36 88 L74 36 H48 Z" fill="#5CA581" stroke="#20252D" stroke-width="6" stroke-linejoin="round"/>',
      "Health": '<rect x="6" y="6" width="78" height="78" rx="18" fill="#20252D"/><path d="M45 24 V66 M24 45 H66" stroke="#5CA581" stroke-width="13" stroke-linecap="round"/>'}
bills = "".join(f'<div class="abs bill" style="left:{34 + n % 2 * 378}px;top:{130 + n // 2 * 164}px;width:364px;height:148px;border-radius:24px;background:#EDEFF2"><svg style="left:26px;top:29px" width="90" height="90">{p}</svg><div class="abs lab" style="left:136px;top:50px;font-size:44px">{t}</div></div>' for n, (t, p) in enumerate(ic.items()))
stack = "".join(use(175 + (j - 1) * 62, 150 - r * 50, "st" if r else "") for r in (2, 1, 0) for j in range(3))
page = open(f"{E}/board.html").read()
for k, v in dict(DUR=DUR, CAPS=html, CAPJ=json.dumps(cj), JAR=jar, FLY=fly, MONTHS=months, PILE=pile, ROWS=rowsh, BILLS=bills, STACK=stack).items(): page = page.replace("{{" + k + "}}", str(v))
open(f"{E}/hf/index.html", "w").write(page); print("ok", len(cj), "captions", DUR)
