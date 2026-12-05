"""TSP — talking head (fk-edit-talking-head defaults + Hakeem's notes for this edit, 2026-12-05):
- illustrations in the style he liked on the SS reel (simple, relatable: checklist, TSP balance drop, fund tiles,
  TSP -> paycheck, income-gap stack), in the lower third panel;
- captions in the bottom third; while an illustration is up, the caption is removed for that duration.
Bold full-width Outfit 800 captions, punch words, hook title above his cap, COMMENT / PLAN glass CTA. Voice only.
Run: plan.py -> build_aroll.py -> this -> hyperframes render --sdr -> finish.sh
"""
import json, os, re, sys

E = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(E)
VO = "--vo" in sys.argv   # voiceover + b-roll version: same voice/captions/cards over vo-edit/hf/assets/broll.mp4
HF = os.path.join(R, "vo-edit", "hf") if VO else os.path.join(E, "hf")
WD, HT = 1080, 1920
SAGE, SAGE_L, CHAR, WHITE, PLAT, SOFT = "#5CA581", "#8FD6AE", "#20252D", "#FFFFFF", "#C1C4C8", "#F6F7F9"
cuts = json.load(open(os.path.join(R, "work", "cuts.json")))
TOTAL = round(cuts[-1]["start"] + cuts[-1]["src_out"] - cuts[-1]["src_in"], 3)
W = json.load(open(os.path.join(R, "work", "words.json")))


def norm(t): return re.sub(r"[^\w$%']", "", t).lower()
def wt(word, tag=None, n=0): return [w for w in W if norm(w["text"]) == word and (tag is None or w["tag"] == tag)][n]["start"]
def st(tag): return next(c["start"] for c in cuts if c["tag"] == tag)
def en(tag): return max(c["start"] + c["src_out"] - c["src_in"] for c in cuts if c["tag"] == tag)


FACE = "@font-face { font-family: 'Outfit'; font-weight: 800; src: url('assets/fonts/outfit-latin-800-normal.woff2') format('woff2'); }"
BASE = f"""    {FACE}
    #root {{ position: absolute; inset: 0; font-family: 'Outfit', sans-serif; color: {WHITE}; }}
    .hl {{ color: {SAGE_L}; }}
    .box {{ display: inline-block; background: {CHAR}; border-radius: 22px; box-shadow: 0 10px 30px rgba(0,0,0,0.3); }}
    .glass {{ background: linear-gradient(140deg, rgba(92,165,129,0.92), rgba(32,37,45,0.94)); border: 2px solid rgba(255,255,255,0.36); border-radius: 30px; box-shadow: 0 18px 44px rgba(0,0,0,0.35); }}
    .panel {{ position: absolute; left: 70px; right: 70px; top: {1290}px; height: 440px; border-radius: 30px; background: rgba(32,37,45,0.82); border: 2px solid rgba(255,255,255,0.18); }}
    .lab {{ position: absolute; font-weight: 800; white-space: nowrap; }}
    .disc {{ position: absolute; left: 70px; right: 70px; top: 1742px; text-align: center; }}
    .disc span {{ font-weight: 400; font-size: 26px; line-height: 1.3; color: rgba(255,255,255,0.92); background: rgba(32,37,45,0.8); padding: 6px 14px; border-radius: 12px; display: inline-block; }}"""
SCENES = []
os.makedirs(os.path.join(HF, "compositions"), exist_ok=True)
for f in os.listdir(os.path.join(HF, "compositions")): os.remove(os.path.join(HF, "compositions", f))


def add(cid, a, b, body, js, css="", z=6, kind="graphics", fade=True):
    d = b - a
    js2 = ([f'    tl.to("#root", {{ opacity: 0, duration: 0.15 }}, {d - 0.15:.2f});'] if fade else []) + js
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
{chr(10).join(js2)}
    window.__timelines["{cid}"] = tl;
  </script>
</template>
""")
    SCENES.append((cid, round(a, 3), round(d, 3), kind, z))


def pop(sel, t=0.05, d=0.3, y=-18):
    return f'    tl.fromTo("{sel}", {{ opacity: 0, y: {y}, scale: 0.94 }}, {{ opacity: 1, y: 0, scale: 1, duration: {d}, ease: "back.out(1.8)", immediateRender: false }}, {t:.2f});'


def at(t, a): return round(t - a, 3)   # absolute reel time -> scene-local time


ILL = []   # illustration windows: captions are removed while these are up


def ill(cid, a, b, body, js, css=""):
    ILL.append((a, b))
    add(cid, a, b, '    <div class="panel" id="pn"></div>\n' + body,
        ['    tl.fromTo("#pn", { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 0.25, ease: "power2.out" }, 0);'] + js, css, z=5)


# ---------- hook title (top band, above his cap) ----------
add("hook", 0.02, st("nobody") - 0.05,
    '    <div style="position:absolute; left:60px; right:60px; top:120px; text-align:center"><div class="box" id="bx" style="padding:14px 30px; font-weight:600; font-size:54px; line-height:1.15"><span class="hl" style="font-weight:800">FEDS:</span> what no one tells you<br>about your <span class="hl" style="font-weight:800">TSP</span></div></div>',
    [pop("#bx")])

# ---------- I1. the career checklist (he lists what he has) ----------
CHK = lambda: f'<svg width="56" height="56" viewBox="0 0 56 56"><circle cx="28" cy="28" r="26" fill="{SAGE}"/><path d="M16 29 L25 38 L41 19" fill="none" stroke="{WHITE}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
a, b = wt("years", "hook") - 0.1, st("nobody") - 0.05
rows = [("20&ndash;30 YEARS SERVED", wt("years", "hook")), ("FERS PENSION COMING", wt("pension", "hook")), ("TSP GROWING", wt("tsp", "hook"))]
ill("ill_career", a, b, "\n".join(
    f'    <div class="row" id="rw{k}" style="top:{1340 + k * 128}px">{CHK()}<span>{txt}</span></div>' for k, (txt, _) in enumerate(rows)),
    [pop(f"#rw{k}", at(t, a), y=20) for k, (_, t) in enumerate(rows)],
    f"    .row {{ position: absolute; left: 140px; right: 140px; height: 104px; display: flex; align-items: center; gap: 28px; font-weight: 800; font-size: 54px; letter-spacing: 0.01em; opacity: 0; }}")

# ---------- I2. the TSP drops with the market (hypothetical) ----------
a, b = wt("if", "drop") - 0.05, en("drop2") - 0.05
t30 = wt("30%", "drop")
pts = [(0, 40), (60, 30), (120, 46), (180, 26), (240, 34), (300, 20)]          # gently rising
pts2 = [(300, 20), (340, 70), (380, 120), (420, 150), (460, 168)]                # the 30% drop
P = lambda ps: " ".join(f"{x * 0.72 + 650:.0f},{y + 1440}" for x, y in ps)
ill("ill_drop", a, b, f'''    <div class="lab" style="left:130px; top:1335px; font-size:34px; color:{PLAT}; letter-spacing:0.12em">YOUR TSP</div>
    <div class="lab" id="bal" style="left:130px; top:1385px; font-size:110px; line-height:1">$500,000</div>
    <div class="lab" id="neg" style="left:130px; top:1520px; font-size:96px; line-height:1; color:{SAGE_L}; opacity:0">&minus;30%</div>
    <div class="lab" id="yr" style="left:130px; top:1640px; font-size:36px; opacity:0">THE YEAR YOU RETIRE</div>
    <svg width="{WD}" height="{HT}" viewBox="0 0 {WD} {HT}" style="position:absolute; inset:0">
      <polyline id="up" points="{P(pts)}" fill="none" stroke="{SAGE_L}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
      <polyline id="dn" points="{P(pts2)}" fill="none" stroke="{SOFT}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
    </svg>
    <div class="disc"><span>Hypothetical example for illustration only. Not investment advice.</span></div>''',
    ['    tl.to("#up", { strokeDashoffset: 0, duration: 0.6, ease: "none" }, 0.15);',
     f'    tl.to("#dn", {{ strokeDashoffset: 0, duration: 0.5, ease: "power2.in" }}, {at(t30, a) - 0.1:.2f});',
     '    const bv = { v: 500000 };',
     f'    tl.to(bv, {{ v: 350000, duration: 0.6, ease: "power2.in", onUpdate: () => {{ document.querySelector("#bal").textContent = "$" + Math.round(bv.v / 1000) + ",000"; }} }}, {at(t30, a) - 0.1:.2f});',
     f'    tl.fromTo("#neg", {{ opacity: 0, scale: 0.6 }}, {{ opacity: 1, scale: 1, duration: 0.25, ease: "back.out(2.4)", immediateRender: false }}, {at(t30, a) + 0.2:.2f});',
     f'    tl.fromTo("#yr", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.2, immediateRender: false }}, {at(wt("year", "drop2"), a):.2f});'])

# ---------- I3. TSP fund tiles: is the C / S Fund going to last? ----------
a, b = wt("what's", "gs") - 0.05, en("gs") - 0.05
funds = ["G", "F", "C", "S", "I"]
ill("ill_funds", a, b, "\n".join(
    f'    <div class="tile" id="fd{f}" style="left:{140 + k * 166}px">{f}<small>FUND</small></div>' for k, f in enumerate(funds)) + f'''
    <div class="lab" id="q" style="left:0; right:0; top:1600px; text-align:center; font-size:64px; opacity:0">LAST <span class="hl">25+ YEARS?</span></div>''',
    [f'    tl.fromTo(".tile", {{ opacity: 0, y: 24 }}, {{ opacity: 1, y: 0, duration: 0.25, stagger: 0.07, ease: "power2.out" }}, 0.05);',
     f'    tl.to("#fdC", {{ backgroundColor: "{SAGE}", color: "{WHITE}", scale: 1.1, duration: 0.2 }}, {at(wt("c", "gs"), a):.2f});',
     f'    tl.to("#fdS", {{ backgroundColor: "{SAGE}", color: "{WHITE}", scale: 1.1, duration: 0.2 }}, {at(wt("s", "gs"), a):.2f});',
     f'    tl.to(["#fdG", "#fdF", "#fdI"], {{ opacity: 0.35, duration: 0.2 }}, {at(wt("c", "gs"), a):.2f});',
     f'    tl.fromTo("#q", {{ opacity: 0, scale: 0.8 }}, {{ opacity: 1, scale: 1, duration: 0.25, ease: "back.out(2)", immediateRender: false }}, {at(wt("25", "gs"), a):.2f});'],
    f"""    .tile {{ position: absolute; top: 1350px; width: 140px; height: 190px; border-radius: 22px; background: {SOFT}; color: {CHAR}; font-weight: 800; font-size: 96px; line-height: 150px; text-align: center; }}
    .tile small {{ display: block; font-size: 26px; line-height: 10px; letter-spacing: 0.12em; }}""")

# ---------- I4. a portion of the TSP becomes a paycheck for life ----------
a, b = wt("portion", "way") - 0.1, en("way") - 0.05
CHECK = f'''<div class="chk"><div class="cbar"></div><div class="ctl">PAYCHECK</div><div class="camt">FOR LIFE</div><div class="cline"></div></div>'''
BLANK = '<div class="chk"><div class="cbar"></div><div class="cline"></div></div>'
ill("ill_paycheck", a, b, f'''    <div id="jar" style="position:absolute; left:150px; top:1335px; width:250px; height:340px; border:6px solid {SOFT}; border-radius:28px; overflow:hidden">
      <div style="position:absolute; left:0; right:0; bottom:0; height:100%; background:rgba(143,214,174,0.35)"></div>
      <div id="slice" style="position:absolute; left:0; right:0; top:0; height:34%; background:{SAGE}; font-weight:800; font-size:30px; text-align:center; line-height:100px">A PORTION</div>
      <div style="position:absolute; left:0; right:0; bottom:40px; text-align:center; font-weight:800; font-size:64px; color:{SOFT}">TSP</div></div>
    <div id="mv" style="position:absolute; left:156px; top:1341px; width:238px; height:112px; background:{SAGE}; border-radius:14px; opacity:0"></div>
    <div id="c3" style="position:absolute; left:536px; top:1352px; opacity:0">{BLANK}</div>
    <div id="c2" style="position:absolute; left:518px; top:1376px; opacity:0">{BLANK}</div>
    <div id="c1" style="position:absolute; left:500px; top:1400px; opacity:0">{CHECK}</div>
    <div class="lab" id="nm" style="left:500px; top:1620px; font-size:38px; opacity:0">NO MATTER THE <span class="hl">MARKET</span></div>
    <div class="lab" id="nl" style="left:500px; top:1668px; font-size:38px; opacity:0">NO MATTER HOW <span class="hl">LONG</span></div>
    <div class="disc"><span>Guarantees are subject to the claims-paying ability of the issuing insurer.</span></div>''',
    [f'    tl.set("#mv", {{ opacity: 1 }}, {at(wt("move", "way"), a):.2f});',
     f'    tl.set("#slice", {{ opacity: 0 }}, {at(wt("move", "way"), a):.2f});',
     f'    tl.to("#mv", {{ x: 360, y: 60, scaleX: 1.5, opacity: 0, duration: 0.6, ease: "power2.inOut" }}, {at(wt("move", "way"), a):.2f});',
     f'    tl.fromTo("#c1", {{ opacity: 0, scale: 0.7 }}, {{ opacity: 1, scale: 1, duration: 0.3, ease: "back.out(2)", immediateRender: false }}, {at(wt("paycheck", "way"), a) - 0.25:.2f});',
     f'    tl.fromTo("#c2", {{ opacity: 0, y: -30 }}, {{ opacity: 1, y: 0, duration: 0.25, immediateRender: false }}, {at(wt("market", "way"), a):.2f});',
     f'    tl.fromTo("#c3", {{ opacity: 0, y: -30 }}, {{ opacity: 1, y: 0, duration: 0.25, immediateRender: false }}, {at(wt("live", "way"), a) - 0.3:.2f});',
     f'    tl.fromTo("#nm", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.2, immediateRender: false }}, {at(wt("no", "way"), a):.2f});',
     f'    tl.fromTo("#nl", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.2, immediateRender: false }}, {at(wt("no", "way", 1), a):.2f});'],
    f"""    .chk {{ position: relative; width: 420px; height: 190px; border-radius: 20px; background: {SOFT}; border: 4px solid {SAGE}; box-shadow: 0 10px 26px rgba(0,0,0,0.35); }}
    .cbar {{ position: absolute; left: 26px; top: 26px; width: 80px; height: 26px; border-radius: 6px; background: {SAGE}; }}
    .ctl {{ position: absolute; right: 26px; top: 20px; font-weight: 800; font-size: 30px; color: {CHAR}; letter-spacing: 0.08em; }}
    .camt {{ position: absolute; left: 26px; top: 76px; font-weight: 800; font-size: 64px; color: {CHAR}; }}
    .cline {{ position: absolute; right: 26px; bottom: 30px; width: 150px; height: 3px; background: {CHAR}; opacity: 0.5; }}""")

# ---------- I5. the income gap: FERS pension + Social Security + gap -> filled ----------
a, b = st("fers") + 0.05, en("fills") - 0.05
X, BW = 610, 300
ill("ill_gap", a, b, f'''    <div class="lab" style="left:150px; top:1330px; font-size:38px">EXPENSES</div>
    <div style="position:absolute; left:150px; top:1385px; width:300px; height:320px; border-radius:18px; background:rgba(255,255,255,0.16); border:4px solid {PLAT}; font-weight:800; font-size:34px; color:{PLAT}; display:flex; align-items:center; justify-content:center; text-align:center">BILLS IN<br>RETIREMENT</div>
    <div class="lab" style="left:{X}px; top:1330px; font-size:38px">INCOME</div>
    <div class="blk" id="b1" style="top:1585px; height:120px; background:{PLAT}; color:{CHAR}">FERS PENSION</div>
    <div class="blk" id="b2" style="top:1485px; height:96px; background:{SOFT}; color:{CHAR}">SOCIAL SECURITY</div>
    <div class="blk" id="b3" style="top:1385px; height:96px; background:transparent; border:4px dashed {SAGE_L}; color:{SAGE_L}">THE GAP</div>
    <div class="blk" id="b4" style="top:1385px; height:96px; background:{SAGE}; color:{WHITE}">LIFETIME INCOME</div>''',
    [f'    tl.fromTo("#b1", {{ opacity: 0, y: 30 }}, {{ opacity: 1, y: 0, duration: 0.25, immediateRender: false }}, {at(wt("pension", "fers"), a) - 0.1:.2f});',
     f'    tl.fromTo("#b2", {{ opacity: 0, y: 30 }}, {{ opacity: 1, y: 0, duration: 0.25, immediateRender: false }}, {at(wt("social", "ss"), a):.2f});',
     f'    tl.fromTo("#b3", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.2, immediateRender: false }}, {at(wt("gap", "gap"), a) - 0.2:.2f});',
     f'    tl.to("#b3", {{ opacity: 0, duration: 0.1 }}, {at(wt("fills", "fills"), a) + 0.15:.2f});',
     f'    tl.fromTo("#b4", {{ opacity: 0, scaleY: 0 }}, {{ opacity: 1, scaleY: 1, duration: 0.3, ease: "back.out(1.6)", transformOrigin: "50% 100%", immediateRender: false }}, {at(wt("fills", "fills"), a):.2f});'],
    f"    .blk {{ position: absolute; left: {X}px; width: {BW}px; border-radius: 16px; font-weight: 800; font-size: 32px; display: flex; align-items: center; justify-content: center; box-sizing: border-box; opacity: 0; }}")

# ---------- punch words (only where no illustration is up) ----------
PUNCH = [] if VO else [(wt("not", "notprot"), "NOT PROTECTED"), (wt("closed", "window"), "WINDOW CLOSED"),
         (wt("gamble", "good"), "DON'T GAMBLE"), (wt("decades", "serve"), "DECADES SERVING"),
         (wt("five", "cta1"), "5&ndash;10 YEARS OUT?")]
def pdur(t): return round(min(1.2, min([a - 0.08 - t for a, b in ILL if a > t] + [1.2])), 3)
pw = "\n".join(f'    <div class="pw clip" id="pw{k}" data-start="{t:.3f}" data-duration="{pdur(t)}" data-track-index="0">{x}</div>' for k, (t, x) in enumerate(PUNCH))
add("punch", 0, TOTAL, pw, [f'    tl.fromTo("#pw{k}", {{ opacity: 0, scale: 0.6 }}, {{ opacity: 1, scale: 1, duration: 0.22, ease: "back.out(2.4)" }}, {t:.3f});' for k, (t, _) in enumerate(PUNCH)],
    f"    .pw {{ position: absolute; left: 30px; right: 30px; top: 1540px; text-align: center; font-weight: 800; font-size: 112px; line-height: 1; color: {SAGE_L}; -webkit-text-stroke: 4px {CHAR}; paint-order: stroke fill; text-shadow: 0 8px 24px rgba(0,0,0,0.45); white-space: nowrap; }}",
    z=7, fade=False)
for t, x in PUNCH: assert pdur(t) > 0.6 and not any(a <= t < b for a, b in ILL), x

# ---------- captions: bold, full width, bottom third; removed while an illustration is up ----------
toks = []
for w in W:
    t = w["text"]
    if toks and re.match(r"^[-,.%]", t): toks[-1] = dict(toks[-1], text=toks[-1]["text"] + t, end=w["end"]); continue
    toks.append(dict(w))
for k, w in enumerate(toks):
    low = w["text"].lower()
    if low == "first" and k + 1 < len(toks) and toks[k + 1]["text"].lower().startswith("pension"):
        w["text"] = "FERS"   # Whisper hears "FERS" as "first"
    if low == "here's" and w["tag"] == "nobody": w["text"] = "Here's"
    if low == "security's": w["text"] = "Security"
    if low == "back,": w["text"] = "back."
    if low == "work" and w["tag"] == "window": w["text"] = "Work"
    if low == "the" and w["tag"] == "good" and k > 0 and toks[k - 1]["tag"] != "good": w["text"] = "Here's the"
    if low == "there's" and w["tag"] == "way": w["text"] = "There's"
    if low == "the" and w["tag"] == "cta" and toks[k - 1]["tag"] != "cta": w["text"] = "Comment the"
    if low == "gonna": w["text"] = "going to"
    if low == "30%,": w["text"] = "30%"
KEY = re.compile(r"^(tsp|government|pension|agency|protected|30%|retire|closed|federal|dmv|stressed|fund|25|gamble|market|portion|guaranteed|life|live|expenses|gap|decades|money|retirement|plan|personally|talk)$", re.I)
groups, cur = [], []
for w in toks:
    cur.append(w)
    if len(cur) >= 3 or w["text"][-1] in ",.?!": groups.append(cur); cur = []
if cur: groups.append(cur)
items = []
for k, g in enumerate(groups):
    s0 = g[0]["start"]; nxt = groups[k + 1][0]["start"] if k + 1 < len(groups) else TOTAL
    e0 = min(nxt, g[-1]["end"] + 0.45, TOTAL)
    for a, b in ILL + [(t, t + pdur(t)) for t, _ in PUNCH]:   # Hakeem: if an illustration is in the way, drop the caption for that time
        if a - 0.05 <= s0 < b: s0 = b
        if s0 < a < e0: e0 = a
    if e0 - s0 < 0.25: continue
    done, parts = False, []
    for w in g:
        bare = re.sub(r"[,.?!]+$", "", w["text"].split()[-1])
        if not done and KEY.match(bare): parts.append(f'<span class="hl">{w["text"]}</span>'); done = True
        else: parts.append(w["text"])
    items.append((s0, e0 - s0, " ".join(parts)))
CAPTOP = [(8.2, 9.97, 1640)] if VO else []   # VO: the selfie shot's face sits in the caption band -> caption lower
def ctop(t): return next((f' style="top:{y}px"' for a, b, y in CAPTOP if a <= t < b), "")
caps = "\n".join(f'    <div class="cap clip" id="cp{k}"{ctop(s)} data-start="{s:.3f}" data-duration="{d:.3f}" data-track-index="1"><div class="ln">{t}</div></div>' for k, (s, d, t) in enumerate(items))
fit = """    document.querySelectorAll(".ln").forEach(el => { let s = 96; el.style.fontSize = s + "px"; while (el.scrollWidth > 940 && s > 40) { s -= 2; el.style.fontSize = s + "px"; } });"""
add("captions", 0, TOTAL, caps, [fit] + [f'    tl.fromTo("#cp{k}", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.05 }}, {s:.3f});' for k, (s, d, t) in enumerate(items)],
    f"""    .cap {{ position: absolute; left: 70px; right: 70px; top: 1400px; text-align: center; }}
    .ln {{ display: inline-block; font-weight: 800; line-height: 1.05; text-transform: uppercase; white-space: nowrap; padding: 8px 22px 12px; background: rgba(32,37,45,0.72); border-radius: 22px; -webkit-text-stroke: 3px {CHAR}; paint-order: stroke fill; text-shadow: 0 6px 22px rgba(0,0,0,0.5); }}""",
    z=6, kind="captions", fade=False)

# ---------- CTA: COMMENT / PLAN bold in glass, top band ----------
add("cta", wt("comment", "cta") - 0.1, TOTAL,
    '    <div style="position:absolute; left:90px; right:90px; top:60px; text-align:center"><div class="glass" id="bx" style="display:inline-block; padding:12px 50px 16px"><div style="font-weight:800; font-size:84px; line-height:1">COMMENT</div><div class="hl" style="font-weight:800; font-size:150px; line-height:1">PLAN</div></div></div>',
    [pop("#bx")], fade=False)

# ---------- root ----------
sets = [] if VO else [f'      tl.set("#aroll", {{ scale: {1.0 if k % 2 == 0 else 1.08} }}, {c["start"]:.3f});' for k, c in enumerate(cuts)]
hosts = "\n".join(f'      <div id="{c}" data-composition-id="{c}" data-composition-src="compositions/{c}.html" data-start="{s:.3f}" data-duration="{d:.3f}" '
                  f'data-track-index="{3 + i}" data-track-kind="{k}" data-width="{WD}" data-height="{HT}" style="z-index:{z}"></div>' for i, (c, s, d, k, z) in enumerate(SCENES))
open(os.path.join(HF, "index.html"), "w").write(f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width={WD}, height={HT}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      {FACE}
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ width: {WD}px; height: {HT}px; overflow: hidden; background: {CHAR}; }}
      #root {{ position: relative; width: 100%; height: 100%; font-family: 'Outfit', sans-serif; background: {CHAR}; overflow: hidden; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{TOTAL}" data-width="{WD}" data-height="{HT}">
      <video id="aroll" class="clip" src="assets/{"broll" if VO else "aroll"}.mp4" data-start="0" data-duration="{TOTAL}" data-track-index="0" muted playsinline style="position:absolute; left:0; top:0; width:{WD}px; height:{HT}px; object-fit:cover; z-index:1; transform-origin:50% 35%"></video>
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
json.dump({"ill": ILL, "captions": [(round(s, 2), round(d, 2), t) for s, d, t in items]}, open(os.path.join(R, "work", "layout_vo.json" if VO else "layout.json"), "w"), indent=0)
print(f"{len(SCENES)} scenes, {len(items)} captions, {len(PUNCH)} punch words, {len(ILL)} illustrations, total {TOTAL}s")
print("illustrations:", [(round(a, 2), round(b, 2)) for a, b in ILL])
