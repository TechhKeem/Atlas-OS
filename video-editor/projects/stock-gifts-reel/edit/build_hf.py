"""Trump Account / stock gifts reel. Hakeem on camera (one take, word-boundary cuts), voice only (no music).
Overlays: hook title, captions style A (charcoal box, one sage keyword, big sage punch words on money lines),
trumpaccounts.gov calculator insert with a tax-deferred label (arrows removed per Hakeem), Dell and Musk headline cards,
and six logos (top-5 S&P 500 by market cap + SpaceX) orbiting BEHIND him for 1.5 s (cutout over the orbit).
Run: plan.py -> build_aroll.py -> (logos.js, calc/orbit prep in the README) -> this -> render -> finish.sh
"""
import json, os, re

E = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(E); HF = os.path.join(E, "hf")
WD, HT = 1080, 1920
SAGE, SAGE_L, CHAR, WHITE, PLAT = "#5CA581", "#5CA581", "#20252D", "#FFFFFF", "#C1C4C8"
cuts = json.load(open(os.path.join(R, "work", "cuts.json")))
TOTAL = round(cuts[-1]["start"] + cuts[-1]["src_out"] - cuts[-1]["src_in"], 3)

# ---------- words (+ fixes for whisper misses / slips) ----------
W = json.load(open(os.path.join(R, "work", "words.json")))
toks = []
for w in W:
    t = w["text"]
    if toks and (re.match(r"^[,.%']", t) or (toks[-1]["text"] == "Y" and t.startswith("'"))):
        toks[-1] = dict(toks[-1], text=toks[-1]["text"] + t, end=w["end"]); continue
    toks.append(dict(w))
toks.insert(0, {"text": "Alright", "start": 0.0, "end": 0.32, "tag": "open"})
for k, w in enumerate(toks):
    if w["text"] == "Y'all,": w["text"] = "y'all,"
    if w["text"] == "T,": w["text"] = "18,"
    if w["text"] == "snowfall": w["text"] = "snowball"
    if w["text"] == "your" and w["tag"] == "pride" and toks[k - 1]["text"] != "Put":
        toks.insert(k, {"text": "Put", "start": w["start"] - 0.14, "end": w["start"], "tag": "pride"})
        break


def wt(word, tag=None, n=0):
    hits = [w for w in toks if re.sub(r"[^\w$%']", "", w["text"]).lower() == word.lower() and (tag is None or w["tag"] == tag)]
    return hits[n]["start"]


def st(tag): return next(c["start"] for c in cuts if c["tag"] == tag)


# ---------- punch-ins on alternate cuts (hide jump cuts); one scale per piece ----------
SCALE = 1.08
pieces = [(c["start"], (SCALE if k % 2 else 1.0)) for k, c in enumerate(cuts)]
def scale_at(t): return [s for a, s in pieces if a <= t + 1e-6][-1]

# ---------- overlay windows ----------
CALC = (20.43, 27.16)                                    # "but now you can invest ... between zero or one"
DELL = (wt("about", "ninety") - 0.3, st("reason") - 0.02)
ELON = (wt("Elon", "elon") - 0.15, st("spacex") + 0.25)
ORB0, ORB_LEN = 44.9, 2.6                               # cutout clip window (aroll time)
SPIN0 = wt("gift", "funnel") - 0.12                     # 1.5 s orbit starts on "gift shares"
assert all(not (ORB0 < a < ORB0 + ORB_LEN) for a, _ in pieces), "a cut inside the orbit window breaks the cutout"

FONT = "'Outfit', sans-serif"
FACE = "@font-face { font-family: 'Outfit'; font-weight: 800; src: url('assets/fonts/outfit-latin-800-normal.woff2') format('woff2'); }"
BASE_CSS = f"""
    {FACE}
    #root {{ position: absolute; inset: 0; font-family: {FONT}; color: {WHITE}; }}
    .bg {{ position: absolute; inset: 0; background: radial-gradient(120% 70% at 50% 35%, #2B3A36 0%, {CHAR} 62%); }}
    .grid {{ position: absolute; inset: 0; opacity: 0.07; background-image: linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px); background-size: 90px 90px; }}
    .glass {{ background: linear-gradient(140deg, rgba(92,165,129,0.9), rgba(32,37,45,0.94)); border: 2px solid rgba(255,255,255,0.36); backdrop-filter: blur(20px); border-radius: 34px; box-shadow: 0 20px 50px rgba(0,0,0,0.35); }}
    .box {{ display: inline-block; background: {CHAR}; color: {WHITE}; border-radius: 22px; box-shadow: 0 10px 30px rgba(0,0,0,0.3); }}
    .kick {{ font-weight: 600; font-size: 28px; letter-spacing: 0.18em; text-transform: uppercase; color: {SAGE_L}; }}
    .hl {{ color: {SAGE_L}; }}
    .disc {{ font-weight: 400; font-size: 28px; line-height: 1.3; color: rgba(255,255,255,0.88); }}
"""
SCENES = []
for old in os.listdir(os.path.join(HF, "compositions")): os.remove(os.path.join(HF, "compositions", old))


def add(cid, start, dur, body, js, css="", z=6, kind="graphics", lane=1):
    open(os.path.join(HF, "compositions", f"{cid}.html"), "w").write(f"""<template>
  <style>
{BASE_CSS}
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
    SCENES.append((cid, round(start, 3), round(dur, 3), kind, z, lane))


def fin(sel, t, d=0.35, y=24):
    return f'    tl.fromTo("{sel}", {{ opacity: 0, y: {y} }}, {{ opacity: 1, y: 0, duration: {d}, ease: "power3.out", immediateRender: false }}, {max(t, 0):.2f});'


def fout(sel, t, d=0.2):
    return f'    tl.to("{sel}", {{ opacity: 0, duration: {d}, ease: "power2.in" }}, {max(t, 0):.2f});'


# ---------- hook title (top band, above his cap) ----------
b = wt("so", "before") - 0.1
add("title", 0, b, '    <div style="position:absolute; left:90px; right:90px; top:170px; text-align:center"><div class="box" id="tt" style="padding:14px 30px; font-weight:600; font-size:50px; line-height:1.15">Why I opened my kids a <span class="hl" style="white-space:nowrap">Trump Account</span></div></div>',
    "\n".join(['    tl.fromTo("#tt", { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.25, ease: "back.out(2)" }, 0.05);', fout("#tt", b - 0.25)]))

# ---------- calculator: translucent growth arrows + tax-deferred label ----------
a, b = CALC; d = b - a
arrows = [  # rising chart polylines (x, y) in frame px, each ends in an arrowhead
    [(80, 1500), (260, 1380), (380, 1430), (560, 1180), (690, 1230), (900, 900)],
    [(120, 1180), (300, 1080), (420, 1120), (600, 860), (720, 900), (960, 560)],
    [(60, 880), (240, 780), (360, 810), (540, 560), (660, 600), (880, 300)],
]
def head(p0, p1, s=46):
    import math
    ang = math.atan2(p1[1] - p0[1], p1[0] - p0[0]); l = (ang + 2.6, ang - 2.6)
    return f"M{p1[0] + s * math.cos(l[0]):.0f},{p1[1] + s * math.sin(l[0]):.0f} L{p1[0]},{p1[1]} L{p1[0] + s * math.cos(l[1]):.0f},{p1[1] + s * math.sin(l[1]):.0f}"
svg = "\n".join(
    f'        <path id="ar{k}" d="M{" L".join(f"{x},{y}" for x, y in pts)}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" fill="none" stroke="{SAGE_L}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>\n'
    f'        <path id="ah{k}" d="{head(pts[-2], pts[-1])}" fill="none" stroke="{SAGE_L}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" opacity="0"/>'
    for k, pts in enumerate(arrows))
js = [fin("#pill", 0.1, 0.35, -20), fin("#cdisc", 0.6, 0.4, 0)]
js += [fout("#pill", d - 0.25), fout("#cdisc", d - 0.25)]
add("calcfx", a, d, f'''    <div style="position:absolute; left:90px; right:90px; top:110px; text-align:center"><div class="glass" id="pill" style="display:inline-block; padding:16px 34px; border-radius:26px">
      <div style="font-weight:800; font-size:58px; letter-spacing:0.02em">GROWS <span class="hl">TAX-DEFERRED</span></div>
      <div style="font-weight:400; font-size:28px; margin-top:4px; color:rgba(255,255,255,0.9)">no tax on the growth until the money comes out</div></div></div>
    <div style="position:absolute; left:120px; right:120px; top:1640px; text-align:center"><span class="disc" id="cdisc" style="display:inline-block; background:rgba(32,37,45,0.82); padding:8px 16px; border-radius:12px">Projections from the trumpaccounts.gov calculator. Hypothetical, not investment advice.</span></div>''',
    "\n".join(js), z=5)

# ---------- headline cards (full-screen inserts over his voice) ----------
def headline(cid, win, img, w, top, kicker):
    a, b = win; d = b - a
    add(cid, a, d, f'''    <div class="bg"></div><div class="grid"></div>
    <div style="position:absolute; left:0; right:0; top:{top - 70}px; text-align:center"><div class="kick" id="{cid}k">{kicker}</div></div>
    <div id="{cid}c" style="position:absolute; left:{(WD - w) // 2}px; top:{top}px; width:{w}px; border-radius:26px; overflow:hidden; border:3px solid rgba(255,255,255,0.35); box-shadow:0 24px 60px rgba(0,0,0,0.45)">
      <img src="assets/{img}" style="display:block; width:100%"></div>''',
        "\n".join(['    tl.fromTo("#root", { opacity: 0 }, { opacity: 1, duration: 0.12 }, 0);', fin(f"#{cid}k", 0.1, 0.3, 10),
                   f'    tl.fromTo("#{cid}c", {{ opacity: 0, scale: 0.9, y: 40 }}, {{ opacity: 1, scale: 1, y: 0, duration: 0.45, ease: "back.out(1.6)", immediateRender: false }}, 0.05);',
                   f'    tl.to("#{cid}c", {{ scale: 1.04, duration: {d - 0.6:.2f}, ease: "none" }}, 0.5);']), z=4)
headline("dell", DELL, "dell.jpg", 960, 560, "The headline right now")
headline("elon", ELON, "elon.jpg", 860, 300, "Nov 28, 2026")

# ---------- logo orbit: behind him (cutout clip sits above this layer) ----------
NAMES = ["nvidia", "microsoft", "apple", "google", "amazon", "spacex"]
CX, CY, RX, RY, SZ = 540, 800, 480, 190, 210
o0 = SPIN0 - ORB0
add("orbit", ORB0, ORB_LEN, "\n".join(f'    <img id="lg{k}" src="assets/logo_{n}.png" style="position:absolute; left:0; top:0; width:{SZ}px; height:{SZ}px; opacity:0">' for k, n in enumerate(NAMES)),
    "\n".join([
        '    const L = [...Array(6).keys()].map(k => document.querySelector("#lg" + k));',
        f'    const st = {{ a: 0, s: 0 }};',
        f'    function place() {{ L.forEach((el, k) => {{ const th = st.a + k * Math.PI / 3; const depth = (Math.sin(th) + 1) / 2;'
        f' const sc = st.s * (0.72 + 0.38 * depth); el.style.transform = `translate(${{{CX} + {RX} * Math.cos(th) - {SZ // 2}}}px, ${{{CY} + {RY} * Math.sin(th) - {SZ // 2}}}px) scale(${{sc}})`;'
        f' el.style.opacity = st.s > 0.01 ? 1 : 0; el.style.zIndex = Math.round(depth * 10); }}); }}',
        '    place();',
        f'    tl.to(st, {{ s: 1, duration: 0.3, ease: "back.out(2)", onUpdate: place }}, {o0 - 0.3:.2f});',
        f'    tl.to(st, {{ a: 2 * Math.PI, duration: 1.5, ease: "power1.inOut", onUpdate: place }}, {o0:.2f});',
        f'    tl.to(st, {{ s: 0, duration: 0.25, ease: "power2.in", onUpdate: place }}, {o0 + 1.5:.2f});',
    ]), z=3)

# ---------- small speculative note on the SpaceX line ----------
a = wt("If", "spacex"); b = st("snowball")
add("specnote", a, b - a, '    <div style="position:absolute; left:120px; right:120px; top:150px; text-align:center"><span class="disc" id="sn" style="display:inline-block; background:rgba(32,37,45,0.82); padding:8px 16px; border-radius:12px">Opinion, not a prediction. Not investment advice.</span></div>',
    fin("#sn", 0.1, 0.3, 0))

# ---------- captions: style A, one sage keyword, big punch words ----------
KEY = re.compile(r"^(trump|account|accounts|retirement|children|child|zero|free|thousand|90%|parents|reason|billionaires|gift|shares|spacex|million|america|possibilities|idea|pride|advantage|snowball|invest|18)$", re.I)
groups, cur = [], []
for w in toks:
    cur.append(w)
    if len(cur) >= 3 or w["text"][-1] in ",.?!": groups.append(cur); cur = []
if cur: groups.append(cur)
items = []
for k, g in enumerate(groups):
    s0 = g[0]["start"]; nxt = groups[k + 1][0]["start"] if k + 1 < len(groups) else TOTAL
    e0 = min(nxt, g[-1]["end"] + 0.5, TOTAL)
    done, parts = False, []
    for w in g:
        if not done and KEY.match(re.sub(r"[,.?!]+$", "", w["text"])): parts.append(f"<i>{w['text']}</i>"); done = True
        else: parts.append(w["text"])
    items.append((s0, e0 - s0, " ".join(parts)))
PUNCH = [(wt("Trump", "open"), "TRUMP ACCOUNT"), (wt("free", "explain"), "FREE $1,000"), (wt("90%", "ninety"), "90%"),
         (wt("SpaceX", "elon"), "SPACEX"), (wt("million", "spacex"), "$1M SHARES"), (wt("free", "free1k"), "FREE $1,000")]
LOW = [ELON]   # caption band drops to the lower third while the tall headline card is up
cap_css = f"""    .cap {{ position: absolute; left: 110px; right: 110px; top: 1170px; text-align: center; }}
    .cap span {{ display: inline-block; padding: 12px 26px; border-radius: 22px; background: {CHAR}; color: {WHITE}; font-weight: 600; font-size: 50px; line-height: 1.12; }}
    .cap i {{ font-style: normal; color: {SAGE}; }}
    .pw {{ position: absolute; left: 40px; right: 40px; top: 1262px; text-align: center; font-weight: 800; font-size: 128px; line-height: 1; color: {SAGE_L};
           -webkit-text-stroke: 3px {CHAR}; paint-order: stroke fill; text-shadow: 0 8px 24px rgba(0,0,0,0.45); white-space: nowrap; }}"""
lift = []
for a0, b0 in LOW: lift += [f'    tl.set("#cw", {{ y: 160 }}, {a0:.3f});', f'    tl.set("#cw", {{ y: 0 }}, {b0:.3f});']
caps = "\n".join(f'    <div class="cap clip" id="cap{k}" data-start="{s0:.3f}" data-duration="{d:.3f}" data-track-index="0"><span>{t}</span></div>' for k, (s0, d, t) in enumerate(items))
pws = "\n".join(f'    <div class="pw clip" id="pw{k}" data-start="{t0:.3f}" data-duration="1.25" data-track-index="1">{txt}</div>' for k, (t0, txt) in enumerate(PUNCH))
pjs = "\n".join(f'    tl.fromTo("#pw{k}", {{ opacity: 0, scale: 0.6 }}, {{ opacity: 1, scale: 1, duration: 0.22, ease: "back.out(2.4)" }}, {t0:.3f});' for k, (t0, _) in enumerate(PUNCH))
add("captions", 0, TOTAL, '    <div id="cw" style="position:absolute; inset:0">\n' + caps + "\n" + pws + "\n    </div>",
    "\n".join(lift) + "\n" + "\n".join(f'    tl.fromTo("#cap{k}", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.06 }}, {s0:.3f});' for k, (s0, d, t) in enumerate(items)) + "\n" + pjs,
    cap_css, z=7, kind="captions", lane=2)

# ---------- root ----------
style = f"position:absolute; left:0; top:0; width:{WD}px; height:{HT}px; object-fit:cover; transform-origin:50% 35%"
media = [f'      <video id="aroll" class="clip" src="assets/aroll.mp4" data-start="0" data-duration="{TOTAL}" data-track-index="0" muted playsinline style="{style}; z-index:1"></video>',
         f'      <video id="calc" class="clip" src="assets/calc.mp4" data-start="{CALC[0]:.3f}" data-duration="{CALC[1] - CALC[0]:.3f}" data-track-index="3" muted playsinline style="position:absolute; left:0; top:0; width:{WD}px; height:{HT}px; z-index:2"></video>',
         f'      <video id="cut" class="clip" src="assets/orbit_cut.webm" data-start="{ORB0:.3f}" data-duration="{ORB_LEN:.3f}" data-media-start="0" data-track-index="4" muted playsinline style="{style}; z-index:4; transform:scale({scale_at(ORB0)})"></video>']
sets = [f'      tl.set("#aroll", {{ scale: {s} }}, {a:.3f});' for a, s in pieces]
hosts = "\n".join(f'      <div id="{c}" data-composition-id="{c}" data-composition-src="compositions/{c}.html" data-start="{s:.3f}" data-duration="{d:.3f}" '
                  f'data-track-index="{5 + i}" data-track-kind="{k}" data-width="{WD}" data-height="{HT}" style="z-index:{z}"></div>' for i, (c, s, d, k, z, lane) in enumerate(SCENES))
open(os.path.join(HF, "index.html"), "w").write(f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width={WD}, height={HT}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      @font-face {{ font-family: 'Outfit'; font-weight: 800; src: url('assets/fonts/outfit-latin-800-normal.woff2') format('woff2'); }}
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ width: {WD}px; height: {HT}px; overflow: hidden; background: {CHAR}; }}
      #root {{ position: relative; width: 100%; height: 100%; font-family: {FONT}; background: {CHAR}; overflow: hidden; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{TOTAL}" data-width="{WD}" data-height="{HT}">
{chr(10).join(media)}
      <audio id="vo" class="clip" src="assets/vo.m4a" data-start="0" data-duration="{TOTAL}" data-track-index="2" data-volume="1"></audio>
{hosts}
    </div>
    <script>
      const tl = gsap.timeline({{ paused: true }});
{chr(10).join(sets)}
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
""")
print(f"{len(SCENES)} scenes, {len(items)} captions, {len(PUNCH)} punch words, total {TOTAL}s; orbit scale {scale_at(ORB0)}")
print("windows: calc", CALC, "dell", [round(x, 2) for x in DELL], "elon", [round(x, 2) for x in ELON], "spin", round(SPIN0, 2))
