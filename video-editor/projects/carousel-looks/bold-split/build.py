"""TSP carousel, BOLD version (same content as v1). 7 slides 1080x1350, Outfit only.
Colour-blocked: photo on top, solid sage / charcoal / platinum panel below, giant question numbers.
Run: python3 -I build.py && node render.js
"""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
SAGE, CHAR, PLAT, SOFT = "#5CA581", "#20252D", "#C1C4C8", "#F6F7F9"
N = 7
FACES = "".join(
    f"@font-face {{ font-family: 'Outfit'; font-weight: {w}; src: url('fonts/outfit-latin-{w}-normal.woff2') format('woff2'); }}\n"
    for w in (300, 400, 500, 600, 700, 800, 900))

CSS = FACES + f"""
* {{ margin:0; padding:0; box-sizing:border-box; }}
html, body {{ width:1080px; height:1350px; overflow:hidden; font-family:'Outfit',sans-serif; background:{CHAR}; color:#fff; }}
.photo {{ position:absolute; left:0; right:0; top:0; background-size:cover; background-repeat:no-repeat; }}
.photo::after {{ content:''; position:absolute; inset:0; background:linear-gradient(to bottom, rgba(32,37,45,0.75) 0%, rgba(32,37,45,0) 18%, rgba(32,37,45,0) 70%, rgba(32,37,45,0.60) 100%); }}
.panel {{ position:absolute; left:0; right:0; bottom:0; padding:0 64px; }}
.panel.charcoal {{ background:{CHAR}; color:#fff; }}
.panel.sage {{ background:{SAGE}; color:{CHAR}; }}
.panel.plat {{ background:{PLAT}; color:{CHAR}; }}
.seam {{ position:absolute; left:0; right:0; height:14px; }}
.brand {{ position:absolute; left:60px; top:54px; font-weight:300; font-size:30px; letter-spacing:0.18em; color:#fff; text-shadow:0 2px 12px rgba(0,0,0,0.5); z-index:5; }}
.brand b {{ font-weight:800; color:{SAGE}; letter-spacing:0.06em; }}
.brand.dark {{ color:{CHAR}; text-shadow:none; }}
.count {{ position:absolute; right:60px; top:48px; z-index:5; padding:10px 22px; border-radius:30px; font-weight:700; font-size:24px; letter-spacing:0.1em;
          background:{PLAT}; color:{CHAR}; }}
.num {{ position:absolute; right:52px; font-weight:900; font-size:300px; line-height:0.8; letter-spacing:-0.04em; z-index:4; }}
.num.solid {{ color:{PLAT}; }}
.num.outline {{ color:transparent; -webkit-text-stroke:4px {PLAT}; }}
.num.outline-dark {{ color:transparent; -webkit-text-stroke:4px {CHAR}; }}
.tag {{ display:inline-block; font-weight:800; font-size:24px; letter-spacing:0.22em; text-transform:uppercase; padding:10px 20px; border-radius:8px; }}
.tag.sage {{ background:{SAGE}; color:#fff; }} .tag.char {{ background:{CHAR}; color:#fff; }} .tag.plat {{ background:{PLAT}; color:{CHAR}; }}
.big {{ font-weight:900; text-transform:uppercase; letter-spacing:-0.02em; line-height:0.92; }}
.big .s {{ color:{SAGE}; }} .big .c {{ color:{CHAR}; }} .big .p {{ color:{PLAT}; }} .big .w {{ color:#fff; }}
.lead {{ font-weight:300; font-size:36px; line-height:1.28; }}
.lead b {{ font-weight:700; }}
.bar {{ width:110px; height:10px; border-radius:5px; margin:26px 0 24px; }}
.note {{ font-weight:400; font-size:21px; opacity:0.7; margin-top:18px; }}
.row3 {{ display:flex; gap:16px; margin-top:26px; }}
.cell {{ flex:1; border-radius:22px; padding:24px 22px; }}
.cell .h {{ font-weight:900; font-size:38px; text-transform:uppercase; letter-spacing:-0.01em; }}
.cell .t {{ font-weight:400; font-size:24px; margin-top:6px; }}
.list {{ margin-top:4px; }}
.li {{ display:flex; align-items:center; gap:22px; font-size:36px; font-weight:400; padding:13px 0; border-bottom:2px solid rgba(193,196,200,0.25); }}
.li:last-child {{ border-bottom:none; }}
.li .k {{ flex:none; width:56px; height:56px; border-radius:14px; display:flex; align-items:center; justify-content:center; font-weight:900; font-size:28px; }}
.li b {{ font-weight:800; }}
"""

TICK = '<svg width="30" height="30" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
ARROW = '<svg width="40" height="24" viewBox="0 0 34 22"><path d="M2 11h27M21 3l8 8-8 8" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
EDU = 'For education only. Not individual financial, tax or legal advice.'


def page(n, body, brand_dark=False):
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>
<div class="brand{' dark' if brand_dark else ''}"><b>FK</b> MANAGEMENT</div>
<div class="count">{n} / {N}</div>
{body}
</body></html>"""


def split(photo, pos, h, panel_cls, seam_color, inner, num=None, num_cls="solid"):
    numcol = {"charcoal": PLAT, "sage": CHAR, "plat": SAGE}[panel_cls]
    numhtml = f'<div class="num" style="top:{h + 58}px; right:60px; font-size:200px; color:{numcol};">{num}</div>' if num else ''
    return f"""<div class="photo" style="height:{h}px; background-image:url('photos/{photo}'); background-position:{pos};"></div>
<div class="seam" style="top:{h - 7}px; background:{seam_color}; z-index:3;"></div>
<div class="panel {panel_cls}" style="height:{1350 - h}px; padding-top:{70}px;">{inner}</div>{numhtml}"""


slides = []

# 1 — cover
slides.append(page(1, split("p4.jpg", "50% 8%", 740, "charcoal", SAGE, f"""
<div class="tag sage">Federal employees</div>
<div class="big" style="font-size:96px; margin-top:24px;">Not sure what<br>to do with your <span class="s">TSP?</span></div>
<div class="lead" style="margin-top:22px; color:{PLAT};">Answer these <b style="color:#fff;">5 questions</b> before you move a dollar.</div>
<div style="margin-top:26px; display:flex; align-items:center; gap:12px; font-weight:800; font-size:28px; letter-spacing:0.14em; color:{SAGE};">SWIPE {ARROW}</div>
""")))

# 2 — Q1 timeline (charcoal panel, sage num)
slides.append(page(2, split("p5.jpg", "50% 14%", 740, "charcoal", PLAT, f"""
<div class="tag plat">Question 01</div>
<div class="big" style="font-size:92px; margin-top:22px;">When are<br>you <span class="s">out?</span></div>
<div class="lead" style="margin-top:22px; color:{PLAT}; width:900px;">Leaving in 2 years and leaving in 15 are two different TSP conversations. <b style="color:#fff;">Pick a target year</b>, even a rough one.</div>
""", num="01", num_cls="outline")))

# 3 — Q2 three legs (full platinum graphic slide)
slides.append(page(3, f"""
<div style="position:absolute; inset:0; background:{PLAT};"></div>
<div style="position:absolute; left:64px; right:64px; top:150px; color:{CHAR};">
  <div class="tag char">Question 02</div>
  <div class="big" style="font-size:96px; margin-top:22px;">Three legs.<br><span class="s">One stool.</span></div>
  <div style="display:flex; gap:20px; align-items:flex-end; height:520px; margin-top:44px;">
    <div style="flex:1; height:58%; background:{CHAR}; border-radius:26px; padding:28px 24px; display:flex; flex-direction:column; justify-content:flex-end; color:#fff;">
      <div class="big" style="font-size:44px;">FERS<br>pension</div><div style="font-size:24px; font-weight:400; color:{PLAT}; margin-top:10px;">Paid on its own published rules</div></div>
    <div style="flex:1; height:58%; background:{CHAR}; border-radius:26px; padding:28px 24px; display:flex; flex-direction:column; justify-content:flex-end; color:#fff;">
      <div class="big" style="font-size:44px;">Social<br>Security</div><div style="font-size:24px; font-weight:400; color:{PLAT}; margin-top:10px;">Paid on its own published rules</div></div>
    <div style="flex:1; height:100%; background:{SAGE}; border-radius:26px; padding:28px 24px; display:flex; flex-direction:column; justify-content:flex-end; color:#fff;">
      <div style="font-weight:900; font-size:30px; letter-spacing:0.14em; color:{CHAR};">THE GAP</div>
      <div style="flex:1;"></div>
      <div class="big" style="font-size:52px;">Your<br>TSP</div><div style="font-size:24px; font-weight:500; color:{CHAR}; margin-top:10px;">The piece you control</div></div>
  </div>
  <div class="lead" style="margin-top:36px; font-size:35px;">Count your pension and Social Security first. <b>The gap that&rsquo;s left is your TSP&rsquo;s job.</b></div>
</div>""", brand_dark=True))

# 4 — Q3 job (sage panel)
slides.append(page(4, split("p1.jpg", "50% 12%", 700, "sage", CHAR, f"""
<div class="tag char">Question 03</div>
<div class="big" style="font-size:84px; margin-top:22px; color:#fff;">Give every<br>dollar <span class="c">a job.</span></div>
<div class="row3">
  <div class="cell" style="background:{CHAR}; color:#fff;"><div class="h">Income</div><div class="t" style="color:{PLAT};">for monthly bills</div></div>
  <div class="cell" style="background:{CHAR}; color:#fff;"><div class="h">Growth</div><div class="t" style="color:{PLAT};">for later</div></div>
  <div class="cell" style="background:{PLAT}; color:{CHAR};"><div class="h">Legacy</div><div class="t">for your family</div></div>
</div>
<div class="lead" style="margin-top:24px; font-size:32px; color:{CHAR};">How big a market drop can you stomach? <b>Your plan should let you sleep.</b></div>
""", num="03", num_cls="solid")))

# 5 — Q4 exits (charcoal panel)
slides.append(page(5, split("p2.jpg", "50% 34%", 590, "charcoal", SAGE, f"""
<div class="tag sage">Question 04</div>
<div class="big" style="font-size:88px; margin-top:22px;">Know your<br><span class="s">exits.</span></div>
<div class="list" style="margin-top:18px;">
  <div class="li"><span class="k" style="background:{SAGE};">1</span><span><b>Leave it</b> in the TSP</span></div>
  <div class="li"><span class="k" style="background:{SAGE};">2</span><span><b>Take withdrawals</b> in different ways</span></div>
  <div class="li"><span class="k" style="background:{SAGE};">3</span><span><b>Move it</b> to an IRA or eligible plan</span></div>
</div>
<div class="lead" style="margin-top:14px; font-size:30px; color:{PLAT};">Each has its own rules, costs and taxes. <b style="color:#fff;">Your coworker&rsquo;s move may not be yours.</b></div>
<div class="note" style="color:{PLAT};">In general, as the TSP publishes it. {EDU}</div>
""", num="04", num_cls="outline")))

# 6 — Q5 basics (platinum panel)
slides.append(page(6, split("p3.jpg", "50% 10%", 720, "plat", SAGE, f"""
<div class="tag char">Question 05</div>
<div class="big" style="font-size:92px; margin-top:22px;">Basics <span class="s">first.</span></div>
<div class="list" style="margin-top:20px;">
  <div class="li" style="border-color:rgba(32,37,45,0.15);"><span class="k" style="background:{CHAR};">{TICK}</span><span>Beneficiaries match <b>your life today</b></span></div>
  <div class="li" style="border-color:rgba(32,37,45,0.15);"><span class="k" style="background:{CHAR};">{TICK}</span><span>You know your <b>traditional vs. Roth</b> mix</span></div>
  <div class="li"><span class="k" style="background:{CHAR};">{TICK}</span><span>You understand your <b>FEHB</b> in retirement</span></div>
</div>
""", num="05", num_cls="outline-dark")))

# 7 — CTA (sage panel)
slides.append(page(7, split("p6.jpg", "50% 6%", 660, "sage", CHAR, f"""
<div class="big" style="font-size:96px; color:#fff;">You&rsquo;re not<br><span class="c">behind.</span></div>
<div class="lead" style="margin-top:20px; color:{CHAR}; font-size:38px;">Which of these 5 can you <b>answer today?</b></div>
<div style="margin-top:30px; display:flex; align-items:center; gap:24px;">
  <div style="background:{CHAR}; color:#fff; border-radius:20px; padding:22px 36px; font-weight:900; font-size:40px; letter-spacing:0.04em;">COMMENT <span style="color:{SAGE};">PLAN</span></div>
  <div style="color:{CHAR}; font-size:28px; line-height:1.25;">Free retirement quiz<br><b style="font-weight:800;">hello.financekeem.com</b></div>
</div>
<div class="note" style="color:{CHAR}; opacity:0.8; font-size:19px;">{EDU} Not affiliated with OPM, the TSP or the federal government.</div>
""")))

for i, html in enumerate(slides, 1):
    with open(os.path.join(HERE, f"slide-{i}.html"), "w") as f:
        f.write(html)
print("wrote", len(slides))
