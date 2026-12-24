"""Holiday reels (2026-12-24): talking head + FK graphics on the cut from edit/cut.py (same builder as fed-quiz-ads, organic
version): full-screen charcoal graphic scenes for the explanations, glass tickers above his head, captions under his chin,
COMMENT / PLAN bold-in-glass CTA (no ad end card). Title (frame 0, bold, B&W open) is added by render.sh.
Usage: python edit/build_hf.py kids|raise
"""
import json, os, re, shutil, sys
E = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(E); AD = sys.argv[1]
W_ = os.path.join(R, "work", AD); HF = os.path.join(E, f"hf_{AD}"); FONTS = os.path.join(R, "..", "..", "tools", "fonts")
MAP = json.load(open(os.path.join(W_, "map.json"))); PIECES = MAP["pieces"]; VO = MAP["total"]; TAIL = 0.0; TOTAL = round(VO + TAIL, 3)
WORDS = json.load(open(os.path.join(W_, "words.json")))
WD, HT = 1080, 1920
SAGE, SAGE_L, CHAR, WHITE, RED = "#5CA581", "#8FD6AE", "#20252D", "#FFFFFF", "#E07A6A"
for d in ("compositions", "assets/fonts"): os.makedirs(os.path.join(HF, d), exist_ok=True)
for f in os.listdir(os.path.join(HF, "compositions")): os.remove(os.path.join(HF, "compositions", f))
for w in (400, 800): shutil.copy(os.path.join(FONTS, f"outfit-latin-{w}-normal.woff2"), os.path.join(HF, "assets", "fonts"))
shutil.copy(os.path.join(W_, "main.mp4"), os.path.join(HF, "assets", "main.mp4"))
os.system(f'ffmpeg -v error -y -i "{W_}/vo.wav" -c:a aac -b:a 192k "{HF}/assets/vo.m4a"')
MAINSRC = {"kids": "kids_beneficiary", "raise": "raise_spent"}[AD]
CAP_TOP = {"kids_beneficiary": 930, "raise_spent": 860, "rmds": 1150}
TOP_BAND = {"kids": (70, 380), "raise": (60, 340)}[AD]


def T(i, end=False):
    for w in WORDS:
        if w["src"] == MAINSRC and w["i"] == i: return w["end" if end else "start"]
    raise KeyError(i)


CTA0 = {"kids": next((p["start"] for p in PIECES if p["src"] == "rmds"), 0), "raise": None}[AD]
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


FULL = []
def full(cid, a, b, body, js):
    FULL.append((a, b))
    dy = {"kids": 300, "raise": 330}[AD]
    add(cid, a, b - a, f'    <div class="bg"></div>\n    <div style="position:absolute; inset:0; transform:translateY({dy}px)">\n' + body + '\n    </div>', fade_io(b - a) + js,
        css="    .row .sm { font-size: 38px !important; }\n    .kick { font-size: 38px; }", z=5)


DISC_FED = "Educational only. Not affiliated with OPM or any government agency."
# ---------------------------------------------------------------- per-reel graphics
if AD == "kids":
    TITLE = "Moms: Don't Leave|Your Kids' Money|to a *Court*"
    ticker("t1", T(18) - 0.05, T(25, True) + 0.3, "LIFE INSURANCE FOR YOUR KIDS", '<span style="font-size:70px">MINORS <span class="rd">CAN’T</span> GET IT <span class="hl">DIRECTLY</span></span>')
    a, b = T(26) - 0.1, T(79, True) + 0.45
    steps = [("⚖", "A COURT PICKS<br/>WHO MANAGES IT", 31), ("⏳", "IT CAN TAKE TIME<br/>&amp; COST MONEY", 46), ("?", "MAYBE NOT WHO<br/>YOU'D HAVE CHOSEN", 52), ("$", "AT ADULTHOOD:<br/><span class='rd'>ALL OF IT AT ONCE</span>", 66)]
    full("court", a, b, '''    <div class="kick hl" style="position:absolute; left:0; right:0; top:170px">NAME YOUR KIDS DIRECTLY, AND THEN…</div>
    <div style="position:absolute; left:90px; right:90px; top:250px">''' + "".join(
        f'<div class="row" id="k{k}" style="opacity:0; justify-content:flex-start; gap:34px; padding:22px 34px"><div class="big" style="font-size:72px; width:90px; color:{SAGE_L}">{ic}</div><div class="big" style="font-size:46px; text-align:left">{l}</div></div>' for k, (ic, l, _) in enumerate(steps))
        + '</div>', "".join(pop(f"#k{k}", T(i) - a) for k, (_, _, i) in enumerate(steps)))
    a, b = T(80) - 0.1, T(123, True) + 0.45
    full("better", a, b, f'''    <div class="kick hl" style="position:absolute; left:0; right:0; top:170px">BETTER WAYS</div>
    <div style="position:absolute; left:90px; right:90px; top:250px">
      <div class="row" id="b1" style="opacity:0; flex-direction:column; align-items:flex-start"><div class="big" style="font-size:80px">A <span class="hl">TRUST</span></div><div class="sm" style="text-align:left; margin-top:8px">you choose <b>who</b> manages the money<br/>and <b>when</b> your kids receive it</div></div>
      <div class="row" id="b2" style="opacity:0; flex-direction:column; align-items:flex-start"><div class="big" style="font-size:80px">A <span class="hl">CUSTODIAN</span></div><div class="sm" style="text-align:left; margin-top:8px">some states let you name one<br/>for your child on the policy</div></div>
    </div>
    <div class="sm" id="b3" style="position:absolute; left:0; right:0; top:900px; font-size:36px; opacity:0">Rules depend on your state. <b class="hl">Talk to a professional.</b></div>''',
        pop("#b1", T(84) - a) + pop("#b2", T(99) - a) + pop("#b3", T(112) - a))
    PUSH = [(T(46), T(65, True))]
    HARD0 = T(124)
    DISC = "Educational only. Not legal or tax advice."
else:
    TITLE = "Your 3.6% Raise|Is Already *Spent*"
    ticker("t1", 0.0, T(22, True) + 0.3, "2027 SOCIAL SECURITY RAISE", '<span class="hl">+3.6%</span>')
    a, b = T(26) - 0.1, T(53, True) + 0.45
    full("raise", a, b, f'''    <div class="kick hl" style="position:absolute; left:0; right:0; top:180px">THE AVERAGE RETIREE</div>
    <div style="position:absolute; left:90px; right:90px; top:260px">
      <div class="row" id="r1" style="opacity:0"><div class="sm" style="text-align:left">2027 raise</div><div class="big" style="font-size:96px">+$<span id="n1">75</span><span style="font-size:40px">/mo</span></div></div>
      <div class="row" id="r2" style="opacity:0"><div class="sm" style="text-align:left">Part B increase</div><div class="big rd" style="font-size:96px">−$6.50</div></div>
      <div class="row" id="r3" style="opacity:0; border-color:{SAGE_L}"><div class="sm" style="text-align:left">what's left</div><div class="big hl" style="font-size:110px">≈$68</div></div>
    </div>
    <div class="disc" style="top:790px">Average retired-worker benefit. Source: SSA, CMS (2027).</div>''',
        pop("#r1", T(26) - a) + count("#n1", T(31) - a, 75, 0.6, "") + pop("#r2", T(45) - a) + pop("#r3", T(52) - a))
    items = [("🛒", "GROCERIES", 58), ("🛡", "INSURANCE", 60), ("💡", "UTILITIES", 63)]
    a, b = T(54) - 0.1, T(68, True) + 0.4
    full("bills", a, b, '''    <div class="kick hl" style="position:absolute; left:0; right:0; top:180px">THEY DIDN'T GET THE MEMO</div>
    <div style="position:absolute; left:140px; right:140px; top:260px">''' + "".join(
        f'<div class="row" id="i{k}" style="opacity:0; justify-content:flex-start; gap:34px"><div style="font-size:64px">{ic}</div><div class="big" style="font-size:60px">{l}</div><div class="big rd" style="font-size:52px; margin-left:auto">↑</div></div>' for k, (ic, l, _) in enumerate(items))
        + '</div>', "".join(pop(f"#i{k}", T(i) - a) for k, (_, _, i) in enumerate(items)))
    PUSH = []
    HARD0 = T(70)
    CTA0 = T(70)
    DISC = "Educational only. Not investment advice."

# ---------------------------------------------------------------- shared: COMMENT / PLAN bold-in-glass CTA (organic reel)
add("cta", CTA0, VO - CTA0, f'''    <div class="glass" id="g" style="position:absolute; left:90px; right:90px; top:{"110" if AD == "kids" else "50"}px; height:{"500" if AD == "kids" else "360"}px; padding:30px 30px">
      <div class="kick" style="font-size:28px">FREE RETIREMENT QUIZ · 2 MINUTES</div>
      <div class="big" style="font-size:{"96" if AD == "kids" else "80"}px; margin-top:{"16" if AD == "kids" else "6"}px">COMMENT</div>
      <div class="big hl" style="font-size:{"200" if AD == "kids" else "130"}px; line-height:1">PLAN</div></div>''', pop("#g", 0.05, 0.36), z=7)
add("disc", CTA0, VO - CTA0, f'    <div class="disc" style="top:1560px">{DISC}</div>', fade_io(VO - CTA0, 0.2, 0.1), z=7)

# ---------------------------------------------------------------- captions (under the chin; hidden while the title is up)
toks = []
for w in WORDS:
    t = w["text"]
    if toks and toks[-1]["piece"] == w["piece"] and (t[:1] in ",.%" or re.match(r"^\.\d", t)):
        toks[-1]["text"] += t; toks[-1]["end"] = w["end"]; continue
    toks.append(dict(w))
FIXES = {("raise_spent", 70): "COMMENT", ("raise_spent", 71): "PLAN,", ("kids_beneficiary", 18): "Minors"}
for w in toks:
    if (w["src"], w["i"]) in FIXES: w["text"] = FIXES[(w["src"], w["i"])]
    w["text"] = w["text"].replace("1 .1", "1.1").replace("MRA,", "MRA,")
toks = [w for w in toks if w["text"]]
KEY = re.compile(r"^(mom|kids|beneficiaries|minors|directly|court|adult|time|money|chosen|once|trust|custodian|state|professional|3\.6|social|january|medicare|back|\$75|\$68\.?|groceries|insurance|utilities|memo|comment|fers|pension|high|locality|bonus|overtime|years|service|1%|1\.1%|62|20|10%|life|timing|\$90,000|\$27,000|\$29,700|floor|plan|55|mra|born|1948|1969|1970|57|30|full|5%|permanent|options|sick|leave|worth|credit|2,087|six|eligible|sooner|cash|healthy|burn|bigger|check|free|quiz|minutes|stand)$", re.I)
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
    top = 1500 if any(fa - 0.05 <= s0 < fb for fa, fb in FULL) else CAP_TOP[g[0]["src"]]   # graphic scene up -> caption under it
    items.append([s0, e0, " ".join(out), top])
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
for i, t in enumerate(sorted({HARD0, CTA0, CTA0 + 1.6})):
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
print(f"{AD}: {TOTAL}s, {len(SCENES)} scenes, {len(items)} captions")
for c, s, d, _, _ in SCENES: print(f"  {c:9s} {s:6.2f} -> {s + d:6.2f}")
