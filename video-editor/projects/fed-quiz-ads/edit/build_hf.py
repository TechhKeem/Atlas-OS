"""Federal-employee quiz ads (2026-12-24): talking head + FK graphics, built per ad on the cut from edit/cut.py.
Full-screen charcoal graphic scenes carry the numbers (formula, MRA table, sick-leave math), small glass tickers sit in the
free band above his head, captions under his chin, one new B Roll insert per ad (muted), quiz end card over the CTA take
plus a 1.3 s end-card tail. Title (frame 0, bold, B&W open) is added by render.sh. Usage: python edit/build_hf.py fers|mra|sick
"""
import json, os, re, shutil, sys
E = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(E); AD = sys.argv[1]
W_ = os.path.join(R, "work", AD); HF = os.path.join(E, f"hf_{AD}"); FONTS = os.path.join(R, "..", "..", "tools", "fonts")
MAP = json.load(open(os.path.join(W_, "map.json"))); PIECES = MAP["pieces"]; VO = MAP["total"]; TAIL = 1.3; TOTAL = round(VO + TAIL, 3)
WORDS = json.load(open(os.path.join(W_, "words.json")))
WD, HT = 1080, 1920
SAGE, SAGE_L, CHAR, WHITE, RED = "#5CA581", "#8FD6AE", "#20252D", "#FFFFFF", "#E07A6A"
for d in ("compositions", "assets/fonts"): os.makedirs(os.path.join(HF, d), exist_ok=True)
for f in os.listdir(os.path.join(HF, "compositions")): os.remove(os.path.join(HF, "compositions", f))
for w in (400, 800): shutil.copy(os.path.join(FONTS, f"outfit-latin-{w}-normal.woff2"), os.path.join(HF, "assets", "fonts"))
shutil.copy(os.path.join(W_, "main.mp4"), os.path.join(HF, "assets", "main.mp4"))
os.system(f'ffmpeg -v error -y -i "{W_}/vo.wav" -c:a aac -b:a 192k "{HF}/assets/vo.m4a"')
MAINSRC = {"fers": "fers_pension", "mra": "mra", "sick": "sick_leave"}[AD]
CAP_TOP = {"fers_pension": 1120, "sick_leave": 1120, "mra": 1300, "rmds": 1150}
TOP_BAND = {"fers": (60, 300), "sick": (60, 300), "mra": (150, 520)}[AD]


def T(i, end=False):
    for w in WORDS:
        if w["src"] == MAINSRC and w["i"] == i: return w["end" if end else "start"]
    raise KeyError(i)


CTA0 = next(p["start"] for p in PIECES if p["src"] == "rmds")
FACES = "".join(f"@font-face {{ font-family: 'Outfit'; font-weight: {w}; src: url('assets/fonts/outfit-latin-{w}-normal.woff2') format('woff2'); }}\n" for w in (400, 800))
BASE = f"""    {FACES}
    #root {{ position: absolute; inset: 0; font-family: 'Outfit', sans-serif; color: {WHITE}; }}
    .hl {{ color: {SAGE_L}; }} .rd {{ color: {RED}; }}
    .glass {{ background: linear-gradient(140deg, rgba(92,165,129,0.93), rgba(32,37,45,0.95)); border: 2px solid rgba(255,255,255,0.36); border-radius: 30px; box-shadow: 0 18px 44px rgba(0,0,0,0.35); }}
    .bg {{ position: absolute; inset: 0; background: radial-gradient(120% 70% at 50% 30%, #2B3A3A 0%, {CHAR} 62%); }}
    .kick {{ font-weight: 800; font-size: 32px; letter-spacing: .16em; text-align: center; }}
    .big {{ font-weight: 800; line-height: 1; text-align: center; }}
    .sm {{ font-weight: 400; font-size: 34px; line-height: 1.3; text-align: center; color: rgba(255,255,255,0.92); }}
    .disc {{ position: absolute; left: 0; right: 0; text-align: center; font-weight: 400; font-size: 26px; color: rgba(255,255,255,0.8); }}
    .row {{ display: flex; align-items: center; justify-content: space-between; padding: 26px 34px; margin: 18px 0; border-radius: 24px; background: rgba(255,255,255,0.07); border: 2px solid rgba(255,255,255,0.18); }}
"""
SCENES = []


def add(cid, start, dur, body, js, css="", z=6, kind="graphics"):
    open(os.path.join(HF, "compositions", f"{cid}.html"), "w").write(f"""<template>
  <style>
{BASE}
{css}
  </style>
  <div id="root" data-composition-id="{cid}" data-width="{WD}" data-height="{HT}">
{body}
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
{js}
    window.__timelines["{cid}"] = tl;
  </script>
</template>
""")
    SCENES.append((cid, round(start, 3), round(dur, 3), kind, z))


def fade_io(d, fin=0.12, fout=0.12):
    return (f'    tl.fromTo("#root", {{ opacity: 0 }}, {{ opacity: 1, duration: {fin} }}, 0);\n'
            f'    tl.to("#root", {{ opacity: 0, duration: {fout} }}, {d - fout:.2f});\n')


def pop(sel, t, d=0.3, y=24):
    return f'    tl.fromTo("{sel}", {{ opacity: 0, y: {y}, scale: 0.92 }}, {{ opacity: 1, y: 0, scale: 1, duration: {d}, ease: "back.out(1.7)" }}, {max(0, t):.2f});\n'


def count(sel, t, to, d=0.8, prefix="$", suffix=""):
    return (f'    {{ const o = {{ v: 0 }}; const el = document.querySelector("{sel}"); el.textContent = "{prefix}0{suffix}";\n'
            f'      tl.to(o, {{ v: {to}, duration: {d}, ease: "power2.out", onUpdate: () => el.textContent = "{prefix}" + Math.round(o.v).toLocaleString("en-US") + "{suffix}" }}, {t:.2f}); }}\n')


def ticker(cid, a, b, kick, val, sub=""):
    y0, y1 = TOP_BAND
    add(cid, a, b - a, f'''    <div class="glass" id="g" style="position:absolute; left:90px; right:90px; top:{y0}px; height:{y1 - y0}px; display:flex; flex-direction:column; justify-content:center">
      <div class="kick" style="font-size:28px">{kick}</div>
      <div class="big" style="font-size:{96 if (y1 - y0) < 300 else 120}px; margin-top:8px">{val}</div>{f'<div class="sm" style="font-size:30px; margin-top:6px">{sub}</div>' if sub else ''}</div>''',
        fade_io(b - a) + pop("#g", 0, 0.32), z=6)


def full(cid, a, b, body, js):
    dy = {"fers": 150, "sick": 150, "mra": 170}[AD]
    add(cid, a, b - a, f'    <div class="bg"></div>\n    <div style="position:absolute; inset:0; transform:translateY({dy}px)">\n' + body + '\n    </div>', fade_io(b - a) + js,
        css="    .row .sm { font-size: 38px !important; }\n    .kick { font-size: 38px; }", z=5)


DISC_FED = "Educational only. Not affiliated with OPM or any government agency."
# ---------------------------------------------------------------- per-ad graphics
if AD == "fers":
    TITLE = "Most Feds Get|Their *Pension*|Math Wrong"
    a, b = T(22) - 0.1, T(59, True) + 0.35
    full("formula", a, b, f'''    <div class="kick hl" style="position:absolute; left:0; right:0; top:200px">YOUR FERS PENSION</div>
    <div style="position:absolute; left:90px; right:90px; top:280px">
      <div class="row" id="r1" style="opacity:0"><div class="big" style="font-size:84px">HIGH-3</div><div class="sm" style="text-align:right; font-size:30px; width:460px">highest 3 years in a row of base pay<br/>+ locality · <span class="rd">no bonus, no overtime</span></div></div>
      <div class="row" id="r2" style="opacity:0"><div class="big" style="font-size:84px"><span class="hl">×</span> YEARS</div><div class="sm" style="text-align:right; font-size:30px">of service</div></div>
      <div class="row" id="r3" style="opacity:0"><div class="big" style="font-size:84px"><span class="hl">×</span> 1%</div><div class="sm" style="text-align:right; font-size:30px">the FERS multiplier</div></div>
    </div>''', pop("#r1", 0.05) + pop("#r1 .sm", T(26) - a) + pop("#r2", T(48) - a) + pop("#r3", T(55) - a))
    ticker("t11", T(60) - 0.05, T(80) - 0.1, "RETIRE AT <span class='hl'>62+</span> WITH <span class='hl'>20+</span> YEARS", '1% → <span class="hl">1.1%</span>')
    ticker("t10", T(80) - 0.05, T(91, True) + 0.3, "JUST FOR TIMING", '<span class="hl">+10%</span> FOR LIFE')
    a, b = T(93) - 0.1, T(117, True) + 0.45
    full("example", a, b, f'''    <div class="kick hl" style="position:absolute; left:0; right:0; top:200px">EXAMPLE</div>
    <div class="sm" id="eq" style="position:absolute; left:0; right:0; top:262px; font-size:46px; opacity:0">$90,000 high-3 × 30 years</div>
    <div style="position:absolute; left:90px; right:90px; top:360px">
      <div class="row" id="e1" style="opacity:0"><div class="sm" style="text-align:left">at <b>1%</b></div><div class="big" style="font-size:96px"><span id="n1">$27,000</span><span style="font-size:40px">/yr</span></div></div>
      <div class="row" id="e2" style="opacity:0; border-color:{SAGE_L}"><div class="sm" style="text-align:left">at <b class="hl">1.1%</b></div><div class="big hl" style="font-size:96px"><span id="n2">$29,700</span><span style="font-size:40px">/yr</span></div></div>
    </div>
    <div class="disc" style="top:760px">Hypothetical example for illustration only.</div>''',
        pop("#eq", T(96) - a) + pop("#e1", T(103) - a) + count("#n1", T(107) - a, 27000) + pop("#e2", T(112) - a) + count("#n2", T(115) - a, 29700))
    BROLL = ("IMG_4019", T(146) - 0.05, min(T(155, True) + 0.2, CTA0) - T(146) + 0.05)
    PUSH = [(T(60), T(79, True))]
    HARD0 = T(146)
elif AD == "mra":
    TITLE = "Feds: You Probably|Can't Retire at *55*"
    ticker("t1", T(21) - 0.05, T(35, True) + 0.3, "YOUR MRA", '<span style="font-size:68px"><span class="hl">M</span>INIMUM <span class="hl">R</span>ETIREMENT <span class="hl">A</span>GE</span>', "depends on the year you were born")
    a, b = T(41) - 0.1, T(65, True) + 0.45
    rows = [("BORN BEFORE 1948", "55", 41), ("1948 – 1969", "55 → 57", 48), ("1970 OR LATER", "57", 60)]
    full("table", a, b, '''    <div class="kick hl" style="position:absolute; left:0; right:0; top:240px">YOUR MRA BY BIRTH YEAR</div>
    <div style="position:absolute; left:90px; right:90px; top:320px">''' + "".join(
        f'<div class="row" id="m{k}" style="opacity:0"><div class="big" style="font-size:44px; text-align:left">{l}</div><div class="big {"hl" if k == 2 else ""}" style="font-size:96px">{v}</div></div>' for k, (l, v, _) in enumerate(rows))
        + '</div>\n    <div class="disc" style="top:1000px">1948–1969: rises by birth year (56 for 1953–1964)</div>', "".join(pop(f"#m{k}", T(i) - a) for k, (_, _, i) in enumerate(rows)))
    ticker("t30", T(80) - 0.05, T(89, True) + 0.3, "AT YOUR MRA WITH 30 YEARS", '<span class="hl">FULL</span> PENSION')
    a, b = T(90) - 0.1, T(122, True) + 0.5
    full("reduce", a, b, f'''    <div class="kick hl" style="position:absolute; left:0; right:0; top:220px">AT YOUR MRA WITH 10–29 YEARS</div>
    <div class="big" id="r1" style="position:absolute; left:0; right:0; top:300px; font-size:150px; opacity:0"><span class="rd">−5%</span></div>
    <div class="sm" id="r2" style="position:absolute; left:0; right:0; top:470px; font-size:46px; opacity:0">for every year you're under 62</div>
    <div class="sm" id="r3" style="position:absolute; left:120px; right:120px; top:580px; font-size:36px; opacity:0">Retire at 57 → pension <b class="rd">25% smaller</b><br/><span style="font-size:28px">(unless you postpone it)</span></div>
    <div id="r4" style="position:absolute; left:0; right:0; top:800px; text-align:center; opacity:0"><span style="display:inline-block; border:6px solid {RED}; color:{RED}; border-radius:18px; padding:8px 30px; font-weight:800; font-size:72px; transform:rotate(-4deg)">PERMANENT</span></div>''',
        pop("#r1", T(99) - a) + pop("#r2", T(105) - a) + pop("#r3", T(115) - a) + pop("#r4", T(120) - a, 0.25, 0))
    BROLL = ("IMG_4021", T(123) - 0.05, min(T(137, True) + 0.2, CTA0) - T(123) + 0.05)
    PUSH = [(T(66), T(79, True))]
    HARD0 = T(123)
else:
    TITLE = "Feds, Don't Burn|Your *Sick Leave*"
    ticker("t1", T(16) - 0.05, T(29, True) + 0.3, "UNDER FERS", '<span style="font-size:76px">SICK LEAVE → <span class="hl">SERVICE</span></span>')
    a, b = T(30) - 0.1, T(72, True) + 0.45
    full("math", a, b, f'''    <div class="kick hl" style="position:absolute; left:0; right:0; top:210px">UNUSED SICK LEAVE</div>
    <div class="big" id="s1" style="position:absolute; left:0; right:0; top:290px; font-size:120px; opacity:0"><span id="hrs">2,087</span> HRS</div>
    <div class="big hl" id="s2" style="position:absolute; left:0; right:0; top:420px; font-size:84px; opacity:0">= 1 YEAR OF CREDIT</div>
    <div class="row" id="s3" style="position:absolute; left:90px; right:90px; top:580px; opacity:0"><div class="sm" style="text-align:left">6 months<br/>of sick leave</div><div class="big" style="font-size:80px">→ <span class="hl">+6 MO</span></div><div class="sm" style="text-align:right">of service<br/>in your pension</div></div>
    <div class="big" id="s4" style="position:absolute; left:0; right:0; top:830px; font-size:64px; opacity:0">EVERY MONTH, <span class="hl">FOR LIFE</span></div>''',
        pop("#s1", T(32) - a) + count("#hrs", T(32) - a, 2087, 0.9, "") + pop("#s2", T(35) - a) + pop("#s3", T(44) - a) + pop("#s4", T(68) - a))
    a, b = T(80) - 0.1, T(109, True) + 0.45
    marks = [("✓", "A BIGGER PENSION", 84, SAGE_L), ("✗", "AN EARLIER RETIREMENT DATE", 96, RED), ("✗", "A CASH PAYOUT", 105, RED)]
    full("catches", a, b, '''    <div class="kick hl" style="position:absolute; left:0; right:0; top:230px">WHAT SICK LEAVE GETS YOU</div>
    <div style="position:absolute; left:90px; right:90px; top:310px">''' + "".join(
        f'<div class="row" id="c{k}" style="opacity:0; justify-content:flex-start; gap:30px"><div class="big" style="font-size:80px; color:{c}">{m}</div><div class="big" style="font-size:50px; text-align:left">{l}</div></div>' for k, (m, l, _, c) in enumerate(marks))
        + '</div>', "".join(pop(f"#c{k}", T(i) - a) for k, (_, _, i, _) in enumerate(marks)))
    BROLL = ("IMG_4020", T(136) - 0.05, min(T(150, True) + 0.2, CTA0) - T(136) + 0.05)
    PUSH = [(T(41), T(50, True))]
    HARD0 = T(121)

# ---------------------------------------------------------------- shared: b-roll insert, quiz card, end tail
bn, bs, bd = BROLL
shutil.copy(os.path.join(W_, "..", "broll", bn + ".mp4"), os.path.join(HF, "assets", bn + ".mp4"))
QUIZ = f'''<div class="kick" style="font-size:28px">FEDERAL EMPLOYEES</div>
      <div class="big" style="font-size:92px; margin-top:14px">FREE <span class="hl">RETIREMENT</span><br/>QUIZ</div>
      <div class="sm" style="font-size:32px; margin-top:16px">2 minutes · know exactly where you stand</div>
      <div style="text-align:center; margin-top:26px"><span id="btn" style="display:inline-block; background:{WHITE}; color:{CHAR}; border-radius:999px; padding:16px 44px; font-weight:800; font-size:40px; letter-spacing:.04em">TAP LEARN MORE</span></div>'''
add("quiz", CTA0, VO - CTA0, f'''    <div class="glass" id="g" style="position:absolute; left:80px; right:80px; top:110px; height:520px; padding:36px 30px">
      {QUIZ}</div>''', pop("#g", 0.05, 0.36) + '    tl.fromTo("#btn", { scale: 1 }, { scale: 1.07, duration: 0.45, yoyo: true, repeat: 5, ease: "sine.inOut" }, 1.0);\n', z=7)
add("endcard", VO - 0.05, TAIL + 0.05, f'''    <div class="bg"></div>
    <div class="glass" style="position:absolute; left:80px; right:80px; top:560px; height:560px; padding:44px 30px">{QUIZ}</div>
    <div style="position:absolute; left:0; right:0; top:1190px; text-align:center; font-weight:400; font-size:38px; letter-spacing:.06em"><b style="color:{SAGE_L}; font-weight:800">FK</b> MANAGEMENT</div>
    <div class="disc" style="top:1270px">{DISC_FED}<br/>Not investment advice.</div>''',
    '    tl.fromTo("#root", { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0);\n', z=8)
add("disc", CTA0, VO - CTA0, f'    <div class="disc" style="top:1560px">{DISC_FED}</div>', fade_io(VO - CTA0, 0.2, 0.1), z=7)

# ---------------------------------------------------------------- captions (under the chin; hidden while the title is up)
toks = []
for w in WORDS:
    t = w["text"]
    if toks and toks[-1]["piece"] == w["piece"] and (t[:1] in ",.%" or re.match(r"^\.\d", t)):
        toks[-1]["text"] += t; toks[-1]["end"] = w["end"]; continue
    toks.append(dict(w))
FIXES = {("fers_pension", 8): "FERS", ("fers_pension", 116): "$29,700.", ("fers_pension", 117): ""}
for w in toks:
    if (w["src"], w["i"]) in FIXES: w["text"] = FIXES[(w["src"], w["i"])]
    w["text"] = w["text"].replace("1 .1", "1.1").replace("MRA,", "MRA,")
toks = [w for w in toks if w["text"]]
KEY = re.compile(r"^(fers|pension|high|locality|bonus|overtime|years|service|1%|1\.1%|62|20|10%|life|timing|\$90,000|\$27,000|\$29,700|floor|plan|55|mra|born|1948|1969|1970|57|30|full|5%|permanent|options|sick|leave|worth|credit|2,087|six|eligible|sooner|cash|healthy|burn|bigger|check|free|quiz|minutes|stand)$", re.I)
groups, cur = [], []
for w in toks:
    if cur and cur[-1]["piece"] != w["piece"]: groups.append(cur); cur = []
    cur.append(w)
    if len(cur) >= 3 or w["text"][-1] in ",.?!": groups.append(cur); cur = []
if cur: groups.append(cur)
items = []
for k, g in enumerate(groups):
    s0 = g[0]["start"]; nxt = groups[k + 1][0]["start"] if k + 1 < len(groups) else VO
    e0 = min(nxt, g[-1]["end"] + 0.35, VO)
    if e0 <= 3.1: continue
    s0 = max(s0, 3.1)
    out, done = [], False
    for w in g:
        t = w["text"].rstrip(",.").upper()
        if not done and KEY.match(w["text"].strip(",.").lower()): t = f"<em>{t}</em>"; done = True
        out.append(t)
    items.append([s0, e0, " ".join(out), CAP_TOP[g[0]["src"]]])
caps = "\n".join(f'    <div class="cap clip" id="cp{k}" data-start="{s:.3f}" data-duration="{e - s:.3f}" data-track-index="0" style="top:{top}px"><span>{t}</span></div>' for k, (s, e, t, top) in enumerate(items))
add("captions", 0, VO, caps, """    document.querySelectorAll(".cap span").forEach(el => { let s = 84; el.style.fontSize = s + "px"; while (el.offsetWidth > 900 && s > 40) { s -= 2; el.style.fontSize = s + "px"; } });
""" + "\n".join(f'    tl.fromTo("#cp{k}", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.06 }}, {s:.3f});' for k, (s, e, t, _) in enumerate(items)),
    f"""    .cap {{ position: absolute; left: 90px; width: 900px; text-align: center; }}
    .cap span {{ display: inline-block; white-space: nowrap; padding: 6px 20px; border-radius: 18px; background: rgba(32,37,45,0.6); font-weight: 800; line-height: 1.1;
                 -webkit-text-stroke: 3px {CHAR}; paint-order: stroke fill; }}
    .cap em {{ font-style: normal; color: {SAGE_L}; }}""", z=9, kind="captions")

# ---------------------------------------------------------------- camera: open zoom, alternate punch-ins at cuts, one reflective push, hard cuts at the end
cuts = [round(p["start"], 3) for p in PIECES[1:]]
pj = ['      tl.set("#main", { scale: 1.0, transformOrigin: "50% 35%" }, 0);',
      '      tl.to("#main", { scale: 1.08, duration: 3.0, ease: "sine.inOut" }, 0);',
      '      tl.set("#main", { scale: 1.0 }, 3.0);']
k = 0
for t in cuts:
    if t < 3.05 or t >= HARD0 - 0.05 or any(p0 - 0.05 <= t <= p1 + 0.3 for p0, p1 in PUSH): continue
    pj.append(f'      tl.set("#main", {{ scale: {1.08 if k % 2 == 0 else 1.0} }}, {t:.3f});'); k += 1
for p0, p1 in PUSH:
    pj.append(f'      tl.fromTo("#main", {{ scale: 1.0 }}, {{ scale: {min(1.12, 1 + 0.02 * (p1 - p0)):.3f}, duration: {p1 - p0:.2f}, ease: "none" }}, {p0:.3f});')
    pj.append(f'      tl.to("#main", {{ scale: 1.0, duration: 0.22, ease: "power4.out" }}, {p1:.3f});')
for i, t in enumerate([HARD0, CTA0, CTA0 + 1.6]):
    pj.append(f'      tl.set("#main", {{ scale: {1.14 if i % 2 == 0 else 1.0} }}, {t:.3f});')

hosts = "\n".join(f'      <div id="{c}" data-composition-id="{c}" data-composition-src="compositions/{c}.html" data-start="{s:.3f}" data-duration="{d:.3f}" '
                  f'data-track-index="{4 + i}" data-track-kind="{k_}" data-width="{WD}" data-height="{HT}" style="z-index:{z}"></div>' for i, (c, s, d, k_, z) in enumerate(SCENES))
open(os.path.join(HF, "index.html"), "w").write(f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width={WD}, height={HT}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      {FACES}
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ width: {WD}px; height: {HT}px; overflow: hidden; background: {CHAR}; }}
      #root {{ position: relative; width: 100%; height: 100%; font-family: 'Outfit', sans-serif; background: {CHAR}; overflow: hidden; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{TOTAL}" data-width="{WD}" data-height="{HT}">
      <video id="main" class="clip" src="assets/main.mp4" data-start="0" data-duration="{VO}" data-track-index="0" muted playsinline style="position:absolute; left:0; top:0; width:{WD}px; height:{HT}px; object-fit:cover; z-index:1"></video>
      <video id="ins" class="clip" src="assets/{bn}.mp4" data-start="{bs:.3f}" data-duration="{bd:.3f}" data-track-index="1" muted playsinline style="position:absolute; left:0; top:0; width:{WD}px; height:{HT}px; object-fit:cover; z-index:3"></video>
      <audio id="vo" class="clip" src="assets/vo.m4a" data-start="0" data-duration="{VO}" data-track-index="2" data-volume="1"></audio>
{hosts}
    </div>
    <script>
      const tl = gsap.timeline({{ paused: true }});
{chr(10).join(pj)}
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
""")
open(os.path.join(W_, "title.txt"), "w").write(TITLE)
print(f"{AD}: {TOTAL}s, {len(SCENES)} scenes, {len(items)} captions, b-roll {bn} {bs:.2f}+{bd:.2f}")
for c, s, d, _, _ in SCENES: print(f"  {c:9s} {s:6.2f} -> {s + d:6.2f}")
