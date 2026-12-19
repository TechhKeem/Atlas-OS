"""Old TSP: your options (rewrite, 2026-12-19, built to Runway src/carousel-rules.js).
7 slides 1080x1350. Outfit only (titles 600, body 300-400, labels 600-700). All text inside the centre 75%.
Photo version: his teal jacket headshot on the right, charcoal gradient at 60% on the text side, face clear.
Run: python3 -I build.py [nophoto] && node render.js
"""
import os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
PHOTO = 'nophoto' not in sys.argv
SAGE, CHAR, PLAT, SOFT = "#5CA581", "#20252D", "#C1C4C8", "#F6F7F9"
N = 7
# centre 75%: x 135..945, y 169..1181
L, T, R, B = 135, 169, 135, 169
COL = 540 if PHOTO else 810

FACES = "".join(
    f"@font-face {{ font-family: 'Outfit'; font-weight: {w}; src: url('fonts/outfit-latin-{w}-normal.woff2') format('woff2'); }}\n"
    for w in (300, 400, 500, 600, 700, 800, 900))

CSS = FACES + f"""
* {{ margin:0; padding:0; box-sizing:border-box; }}
html, body {{ width:1080px; height:1350px; overflow:hidden; font-family:'Outfit',sans-serif; color:#fff; background:{CHAR}; }}
.layer {{ position:absolute; inset:0; }}
.photo {{ position:absolute; top:130px; left:430px; width:946px; height:1350px; background:url('photos/teal.jpg') 0 0 / 946px auto no-repeat;
          -webkit-mask-image:linear-gradient(to right, transparent 0, #000 26%); mask-image:linear-gradient(to right, transparent 0, #000 26%); }}
.top {{ position:absolute; left:{L}px; right:{R}px; top:{T}px; display:flex; justify-content:space-between; align-items:center; z-index:5; }}
.brand {{ font-weight:300; font-size:26px; letter-spacing:0.18em; }}
.brand b {{ font-weight:700; color:{SAGE}; letter-spacing:0.06em; }}
.count {{ font-weight:600; font-size:22px; letter-spacing:0.08em; padding:8px 18px; border-radius:24px; border:1.5px solid rgba(255,255,255,0.5); }}
.col {{ position:absolute; left:{L}px; top:{T + 90}px; bottom:{B}px; width:{COL}px; display:flex; flex-direction:column; justify-content:center; z-index:5; }}
.tag {{ align-self:flex-start; font-weight:700; font-size:22px; letter-spacing:0.2em; text-transform:uppercase; color:{SAGE}; }}
h1 {{ font-weight:600; font-size:76px; line-height:1.02; letter-spacing:-0.015em; margin-top:18px; }}
h1 .s {{ color:{SAGE}; }}
.body {{ font-weight:300; font-size:33px; line-height:1.32; margin-top:24px; color:#E9EBEE; }}
.body b {{ font-weight:600; color:#fff; }}
.glass {{ margin-top:28px; border-radius:24px; padding:24px 28px; border:1.5px solid rgba(255,255,255,0.55);
          background:linear-gradient(135deg, rgba(92,165,129,0.78) 0%, rgba(32,37,45,0.82) 100%);
          backdrop-filter:blur(14px); -webkit-backdrop-filter:blur(14px); box-shadow:0 12px 40px rgba(0,0,0,0.25); }}
.glass .h {{ font-weight:700; font-size:21px; letter-spacing:0.18em; text-transform:uppercase; color:#fff; opacity:0.9; }}
.glass .t {{ font-weight:400; font-size:27px; line-height:1.34; margin-top:8px; }}
.glass .t b {{ font-weight:700; }}
.row {{ display:flex; gap:16px; align-items:flex-start; padding:12px 0; border-bottom:1px solid rgba(255,255,255,0.22); font-size:26px; line-height:1.3; font-weight:400; }}
.row:last-child {{ border-bottom:none; }}
.row .k {{ flex:none; min-width:74px; font-weight:700; font-size:30px; color:#fff; }}
.row b {{ font-weight:700; }}
.small {{ font-weight:400; font-size:19px; line-height:1.35; margin-top:16px; color:{PLAT}; }}
.bignum {{ font-weight:700; font-size:64px; line-height:1; color:#fff; }}
"""

ARROW = '<svg width="38" height="22" viewBox="0 0 34 22"><path d="M2 11h27M21 3l8 8-8 8" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'


def page(n, body):
    if PHOTO:
        bg = f"""<div class="photo"></div>
<div class="layer" style="background:linear-gradient(to right, rgba(32,37,45,0.6) 0%, rgba(32,37,45,0.6) 50%, rgba(32,37,45,0) 72%);"></div>
<div class="layer" style="background:linear-gradient(to bottom, #20252D 0px, #20252D 130px, rgba(32,37,45,0) 290px, rgba(32,37,45,0) 75%, rgba(32,37,45,0.45) 100%);"></div>"""
    else:
        bg = ''
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>
{bg}
<div class="top"><div class="brand"><b>FK</b> MANAGEMENT</div><div class="count">{n} / {N}</div></div>
<div class="col">{body}</div>
</body></html>"""


def glass(head, text, extra=''):
    h = f'<div class="h">{head}</div>' if head else ''
    return f'<div class="glass">{h}<div class="t">{text}</div>{extra}</div>'


slides = []

# 1 hook
slides.append(page(1, f"""
<div style="flex:1;"></div>
<div class="tag">Left federal service?</div>
<h1 style="font-size:92px;">Your old <span class="s">TSP</span> is still yours.</h1>
<div class="body">Here&rsquo;s how you can reach it, and what to check <b>before you do.</b></div>
<div style="margin-top:36px; display:flex; align-items:center; gap:14px; font-weight:700; font-size:26px; letter-spacing:0.16em; color:{SAGE};">SWIPE {ARROW}</div>
<div style="flex:1;"></div>
"""))

# 2 age first
slides.append(page(2, f"""
<div class="tag">Before anything</div>
<h1>Check your <span class="s">age</span> first.</h1>
<div class="glass">
  <div class="row"><span class="k">59&frac12;</span><span>Or older: <b>no early penalty.</b></span></div>
  <div class="row"><span class="k">55</span><span>Left the job in or after the year you turned 55? <b>No penalty on your TSP.</b> Federal public safety: 50.</span></div>
  <div class="row"><span class="k">Under</span><span>A <b>10% IRS penalty</b> usually applies, on top of income tax.</span></div>
</div>
<div class="small">Other exceptions exist. Talk to a tax professional about your situation.</div>
"""))

# 3 leave it
slides.append(page(3, f"""
<div class="tag">Option 1</div>
<h1>Leave it <span class="s">where it is.</span></h1>
<div class="body">You don&rsquo;t have to touch it. Your TSP can <b>stay invested</b> after you leave.</div>
{glass("Find it", "Log in at <b>tsp.gov</b>. Lost your login? Call the ThriftLine at <b style='white-space:nowrap;'>877.968.3778.</b>")}
{glass("Required withdrawals", "Start at <b>73</b>, or <b>75</b> if you were born in 1960 or later. They&rsquo;re <b>taxed as income.</b>")}
"""))

# 4 take it as you need it
slides.append(page(4, f"""
<div class="tag">Option 2</div>
<h1>Take it as you <span class="s">need it.</span></h1>
<div class="body">A <b>one time amount</b>, or <b>monthly, quarterly or yearly</b> payments.</div>
{glass("Age + tax check", "For you at <b>59&frac12; or older</b>, or under the age 55 rule. Traditional money is <b>taxed as income.</b> Most payouts have <b>20% federal tax</b> held back, and state tax may apply.")}
"""))

# 5 private pension
slides.append(page(5, f"""
<div class="tag">Option 3</div>
<h1>Turn it into a <span class="s">private pension.</span></h1>
<div class="body">A <b>monthly check</b> for as long as you live.</div>
{glass("Know this", "Each check is <b>taxed as income.</b> Once the checks start, they <b>usually can&rsquo;t be changed.</b> Under 59&frac12;? Ask first: penalty rules depend on how it&rsquo;s set up.")}
<div class="small">Lifetime income depends on the product and the insurer&rsquo;s claims paying ability.</div>
"""))

# 6 move it
slides.append(page(6, f"""
<div class="tag">Option 4</div>
<h1>Move <span class="s">it.</span></h1>
<div class="body">Roll it to an <b>IRA</b> or your new job&rsquo;s plan, if that plan takes it.</div>
{glass("Ask for a direct transfer", "Nothing is taxed when it moves. A check paid to <b>you</b> has <b>20% held back.</b>")}
{glass("Know this", "The age 55 rule stays with your TSP. Move it to an IRA and it&rsquo;s <b>59&frac12; again.</b>")}
"""))

# 7 CTA
slides.append(page(7, f"""
<div style="flex:1;"></div>
<h1 style="font-size:88px;">Which one <span class="s">fits you?</span></h1>
<div class="body">It depends on your age, your taxes and when you need the money. <b>Let me help you sort it out.</b></div>
<div style="margin-top:34px; align-self:flex-start; background:{SAGE}; border-radius:20px; padding:20px 34px; font-weight:700; font-size:40px; letter-spacing:0.04em;">COMMENT <span style="color:{CHAR};">PLAN</span></div>
<div style="margin-top:16px; font-size:26px; font-weight:400; line-height:1.3;">My free Retirement Quiz<br><b style="font-weight:600; color:{SAGE};">hello.financekeem.com</b></div>
<div style="flex:1;"></div>
<div class="small" style="font-size:17px;">General rules as published by the IRS and TSP.gov. For education only, not tax or legal advice. Not affiliated with OPM, the TSP or the federal government.</div>
"""))

for i, html in enumerate(slides, 1):
    with open(os.path.join(HERE, f"slide-{i}.html"), "w") as f:
        f.write(html)
print("wrote", len(slides))
