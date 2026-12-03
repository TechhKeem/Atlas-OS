"""Tracy Morgan Annuity — overlay + explain (fk-edit-overlay, Hakeem's 2026-12-01 spec).
0-21.6 s: the Tracy clip card sits bottom-left (as recorded), his face right. Then he explains full-frame.
Bold captions (Outfit 800, charcoal box, sage keyword) inside the middle 80 %; illustrations inside the middle 70 %
explaining the current line, full-screen for the big money comparisons; "LEGIT" gets a bold stamp (his ask).
Captions/graphics say "private pension" where he says "annuity" (compliance rule). Voice = the recording; no music.
Run: plan.py -> build_aroll.py -> this -> hyperframes render --sdr -> finish.sh
"""
import json, os, re

E = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(E); HF = os.path.join(E, "hf")
WD, HT = 1080, 1920
SAGE, SAGE_L, CHAR, WHITE, SOFT, BLUE = "#5CA581", "#8FD6AE", "#20252D", "#FFFFFF", "#F6F7F9", "#7FA7D9"
cuts = json.load(open(os.path.join(R, "work", "cuts.json")))
TOTAL = round(cuts[-1]["start"] + cuts[-1]["src_out"] - cuts[-1]["src_in"], 3)
W = json.load(open(os.path.join(R, "work", "words.json")))
CARD_END = 21.567


def norm(t): return re.sub(r"[^\w$%']", "", t).lower()
def wt(word, n=0, after=0.0): return [w for w in W if norm(w["text"]) == word.lower() and w["start"] >= after][n]["start"]


FACE = "@font-face { font-family: 'Outfit'; font-weight: 800; src: url('assets/fonts/outfit-latin-800-normal.woff2') format('woff2'); }"
BASE = f"""    {FACE}
    #root {{ position: absolute; inset: 0; font-family: 'Outfit', sans-serif; color: {WHITE}; }}
    .hl {{ color: {SAGE_L}; }}
    .bg {{ position: absolute; inset: 0; background: radial-gradient(120% 70% at 50% 40%, #2B3A36 0%, {CHAR} 62%); }}
    .grid {{ position: absolute; inset: 0; opacity: 0.07; background-image: linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px); background-size: 90px 90px; }}
    .glass {{ background: linear-gradient(140deg, rgba(92,165,129,0.92), rgba(32,37,45,0.94)); border: 2px solid rgba(255,255,255,0.36); border-radius: 30px; box-shadow: 0 18px 44px rgba(0,0,0,0.35); }}
    .panel {{ position: absolute; background: rgba(32,37,45,0.86); border-radius: 30px; box-shadow: 0 14px 40px rgba(0,0,0,0.3); }}
    .kick {{ font-weight: 700; font-size: 30px; letter-spacing: 0.16em; text-transform: uppercase; color: {SAGE_L}; }}
    .big {{ font-weight: 800; letter-spacing: -0.02em; line-height: 1; }}
    .disc {{ font-weight: 400; font-size: 28px; line-height: 1.3; color: rgba(255,255,255,0.9); }}
"""
SCENES = []
for f in os.listdir(os.path.join(HF, "compositions")): os.remove(os.path.join(HF, "compositions", f))


def add(cid, a, b, body, js, css="", z=5, kind="graphics", fade=True):
    d = b - a
    js2 = (['    tl.fromTo("#root", { opacity: 0 }, { opacity: 1, duration: 0.15 }, 0);', f'    tl.to("#root", {{ opacity: 0, duration: 0.15 }}, {d - 0.15:.2f});'] if fade else []) + js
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


def pop(sel, t, d=0.35, y=30):
    return f'    tl.fromTo("{sel}", {{ opacity: 0, y: {y}, scale: 0.94 }}, {{ opacity: 1, y: 0, scale: 1, duration: {d}, ease: "back.out(1.7)", immediateRender: false }}, {max(t, 0):.2f});'


def count(sel, t, v0, v1, d, fmt):
    return (f'    {{ const o = {{ v: {v0} }}; tl.to(o, {{ v: {v1}, duration: {d}, ease: "power2.out", onUpdate: () => {{ document.querySelector("{sel}").textContent = {fmt}; }} }}, {t:.2f}); }}')


# ---------- G1 full screen: $200M -> $18M a year (his math) ----------
a, b = wt("$200"), wt("$18", 1) - 0.05
FULL = [(a, b)]
add("g_payout", a, b, f'''    <div class="bg"></div><div class="grid"></div>
    <div style="position:absolute; left:162px; right:162px; top:560px; text-align:center">
      <div class="kick" id="k1">Tracy's $200 million</div>
      <div class="big" id="v1" style="font-size:190px; margin-top:14px">$200M</div>
      <div class="kick" id="k2" style="margin-top:70px">in the right private pension</div>
      <div class="big hl" id="v2" style="font-size:150px; margin-top:14px">$18M</div>
      <div class="big" id="v3" style="font-size:64px; margin-top:8px">EVERY YEAR</div></div>''',
    [pop("#k1", 0.1), pop("#v1", 0.15), pop("#k2", wt("right") - a), pop("#v2", wt("$18") - a), pop("#v3", wt("year") - a - 0.2)], z=4)

# ---------- G2 full screen: received by 80 vs started with ----------
a, b = wt("if"), CARD_END - 0.05
FULL.append((a, b))
X0, X1 = 200, 880
add("g_total", a, b, f'''    <div class="bg"></div><div class="grid"></div>
    <div style="position:absolute; left:162px; right:162px; top:520px; text-align:center"><div class="kick">If he lives to</div>
      <div class="big" style="font-size:150px; margin-top:6px">AGE <span class="hl" id="age">45</span></div></div>
    <div style="position:absolute; left:{X0}px; top:820px; font-weight:700; font-size:34px">Started with</div>
    <div id="b1" style="position:absolute; left:{X0}px; top:870px; height:110px; width:{(X1 - X0) * 200 / 630:.0f}px; border-radius:18px; background:{BLUE}; transform-origin:left center"></div>
    <div class="big" id="t1" style="position:absolute; left:{X0 + (X1 - X0) * 200 / 630 + 24:.0f}px; top:888px; font-size:76px">$200M</div>
    <div style="position:absolute; left:{X0}px; top:1060px; font-weight:700; font-size:34px">Paid out by 80</div>
    <div id="b2" style="position:absolute; left:{X0}px; top:1110px; height:110px; width:{X1 - X0}px; border-radius:18px; background:{SAGE}; transform-origin:left center"></div>
    <div class="big" id="t2" style="position:absolute; left:{X0 + 24}px; top:1128px; font-size:76px; color:{CHAR}">$630M</div>
    <div style="position:absolute; left:162px; right:162px; top:1300px; text-align:center" class="disc" id="dz">$18M a year &times; 35 years. His numbers, for illustration only. Not investment advice.</div>''',
    [count("#age", wt("80") - a - 0.6, 45, 80, 0.8, 'Math.round(o.v)'),
     '    tl.fromTo("#b1", { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: "power2.out", immediateRender: false }, 0.2);', pop("#t1", 0.5),
     f'    tl.fromTo("#b2", {{ scaleX: 0 }}, {{ scaleX: 1, duration: 0.9, ease: "power2.out", immediateRender: false }}, {wt("$630") - a - 0.4:.2f});',
     pop("#t2", wt("$630") - a + 0.3), pop("#dz", wt("$630") - a + 0.6, 0.3, 0)], z=4)

# ---------- LEGIT stamp (his ask: bold emphasis) ----------
a = wt("legit") - 0.12; b = a + 1.9
add("legit", a, b, f'''    <div id="lg" style="position:absolute; left:110px; right:110px; top:1180px; text-align:center">
      <div class="big" style="display:inline-block; font-size:250px; color:{SAGE_L}; -webkit-text-stroke:6px {CHAR}; paint-order:stroke fill; text-shadow:0 14px 40px rgba(0,0,0,0.5); transform:rotate(-5deg)">LEGIT<span style="color:{WHITE}">.</span></div>
      <div style="margin:6px auto 0; width:620px; height:16px; border-radius:8px; background:{SAGE_L}; transform-origin:left center" id="ul"></div></div>''',
    ['    tl.fromTo("#lg", { scale: 2.2, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.28, ease: "back.out(2.2)", immediateRender: false }, 0);',
     '    tl.to("#lg", { x: -10, duration: 0.05, yoyo: true, repeat: 3, ease: "none" }, 0.28);',
     '    tl.fromTo("#ul", { scaleX: 0 }, { scaleX: 1, duration: 0.3, ease: "power2.out", immediateRender: false }, 0.35);'], z=6, fade=False)

# ---------- G3 below chin: pension / Social Security / private pension = same idea ----------
a, b = wt("everybody's") - 0.05, wt("see") - 0.05
TILE = lambda i, k, t, s, x: f'''    <div class="tile" id="{i}" style="left:{x}px"><div style="font-size:84px; line-height:1">{k}</div><div style="font-weight:800; font-size:34px; margin-top:12px">{t}</div><div style="font-weight:400; font-size:26px; margin-top:4px; color:rgba(255,255,255,0.85)">{s}</div></div>'''
add("g_same", a, b, f'''    <div class="panel" style="left:162px; right:162px; top:1170px; height:420px"></div>
{TILE("p1", "&#127970;", "PENSION", "from work, the 90s", 186)}
{TILE("p2", "&#127963;", "SOCIAL SECURITY", "a check every month", 432)}
{TILE("p3", "&#128176;", "PRIVATE PENSION", "you set it up", 678)}
    <div class="big" id="eq" style="position:absolute; left:162px; right:162px; top:1500px; text-align:center; font-size:46px">SAME IDEA: <span class="hl">INCOME FOR LIFE</span></div>''',
    [pop("#p3", 0.1), pop("#p1", wt("pension", 0, a) - a), pop("#p2", wt("social", 0, a) - a), pop("#eq", wt("same", 0, a) - a)],
    "    .tile { position: absolute; top: 1200px; width: 216px; height: 270px; border-radius: 22px; background: rgba(255,255,255,0.08); border: 2px solid rgba(255,255,255,0.25); text-align: center; padding-top: 26px; box-sizing: border-box; }", z=5)

# ---------- G4 below chin: set it up for yourself -> checks that never stop ----------
a, b = wt("see") - 0.05, wt("quick") - 0.05
checks = "\n".join(f'      <div class="ck" style="left:{200 + k * 110}px; top:{1330 - (k % 2) * 16}px">$</div>' for k in range(6))
add("g_never", a, b, f'''    <div class="panel" style="left:162px; right:162px; top:1170px; height:420px"></div>
    <div class="big" style="position:absolute; left:162px; right:162px; top:1210px; text-align:center; font-size:52px">A PAYCHECK YOU <span class="hl">CAN'T OUTLIVE</span></div>
{checks}
    <div class="big" id="inf" style="position:absolute; left:162px; right:162px; top:1460px; text-align:center; font-size:90px; color:{SAGE_L}">&infin;</div>''',
    ['    tl.fromTo(".ck", { opacity: 0, x: -60 }, { opacity: 1, x: 0, duration: 0.3, stagger: 0.35, ease: "power2.out", immediateRender: false }, 0.3);',
     pop("#inf", wt("never", 0, a) - a)],
    f"    .ck {{ position: absolute; width: 96px; height: 62px; border-radius: 10px; background: {SOFT}; color: {SAGE}; border: 3px solid {SAGE}; font-weight: 800; font-size: 40px; text-align: center; line-height: 56px; }}", z=5)

# ---------- G5 full screen: client example ----------
a, b = wt("quick") - 0.05, wt("now", 0, wt("life", 0, wt("quick"))) - 0.05
add("g_client", a, b, f'''    <div class="bg"></div><div class="grid"></div>
    <div style="position:absolute; left:162px; right:162px; top:500px; text-align:center">
      <div class="kick">Real client &middot; last month</div>
      <div class="big" style="font-size:44px; margin-top:40px">ROLLED OVER</div>
      <div class="big" id="c1" style="font-size:180px; margin-top:6px">$350K</div>
      <div class="big" id="c2a" style="font-size:44px; margin-top:60px">NOW PAYS HER</div>
      <div class="big hl" id="c2" style="font-size:170px; margin-top:6px">$2,000</div>
      <div class="big" id="c3" style="font-size:56px; margin-top:6px">A MONTH FOR LIFE</div></div>
    <div style="position:absolute; left:162px; right:162px; top:1470px; text-align:center" class="disc">Just under $2,000/month. One client's result; yours will differ. Guarantees are subject to the claims-paying ability of the issuing insurer.</div>''',
    [pop("#c1", wt("350", 0, a) - a), pop("#c2a", wt("gives", 0, a) - a), pop("#c2", wt("$2", 0, a) - a), pop("#c3", wt("rest", 0, a) - a)], z=4)

# ---------- G6 below chin: income stack ----------
a, b = wt("now", 0, wt("life", 0, wt("quick"))) - 0.05, wt("all") - 0.05
add("g_stack", a, b, f'''    <div class="panel" style="left:162px; right:162px; top:1170px; height:440px"></div>
    <div class="blk" id="s1" style="top:1440px; background:{SAGE}">PRIVATE PENSION &middot; ~$2,000</div>
    <div class="blk" id="s2" style="top:1345px; background:{BLUE}">SOCIAL SECURITY</div>
    <div class="blk" id="s3" style="top:1250px; background:rgba(255,255,255,0.18)">OTHER INCOME</div>
    <div class="big" id="sl" style="position:absolute; left:162px; right:162px; top:1536px; text-align:center; font-size:46px">= INCOME <span class="hl">FOR LIFE</span></div>''',
    [pop("#s1", 0.1), pop("#s3", wt("other", 0, a) - a), pop("#s2", wt("social", 0, a) - a), pop("#sl", wt("guaranteed", 0, a) - a)],
    "    .blk { position: absolute; left: 200px; right: 200px; height: 80px; border-radius: 16px; font-weight: 800; font-size: 36px; text-align: center; line-height: 80px; }", z=5)

# ---------- G7 below chin: income bucket vs growth bucket ----------
a, b = wt("all") - 0.05, wt("see", 0, wt("grow")) - 0.05
add("g_buckets", a, b, f'''    <div class="panel" style="left:162px; right:162px; top:1170px; height:440px"></div>
    <div class="bk" id="k1" style="left:200px"><div style="font-size:80px">&#128274;</div><div class="big" style="font-size:40px; margin-top:8px">INCOME</div><div class="disc" style="font-size:26px">pays you for life</div></div>
    <div class="bk" id="k2" style="left:560px"><div style="font-size:80px">&#127793;</div><div class="big hl" style="font-size:40px; margin-top:8px">GROWTH</div><div class="disc" style="font-size:26px">the rest stays invested</div></div>''',
    [pop("#k1", 0.1), pop("#k2", wt("rest", 0, a) - a)],
    "    .bk { position: absolute; top: 1210px; width: 320px; height: 360px; border-radius: 24px; background: rgba(255,255,255,0.08); border: 2px solid rgba(255,255,255,0.25); text-align: center; padding-top: 40px; box-sizing: border-box; }", z=5)

# ---------- name card + CTA (below chin, middle 70 %) ----------
a, b = wt("name", 0, wt("advisor")) - 0.2, wt("if", 0, wt("plan")) - 0.05
add("name", a, b, '    <div style="position:absolute; left:162px; right:162px; top:1220px; text-align:center"><div class="glass" id="nc" style="display:inline-block; padding:20px 36px"><div class="big" style="font-size:60px">FINANCE <span class="hl">KEEM</span></div><div style="font-weight:400; font-size:32px; margin-top:8px">Licensed fiduciary &middot; 200+ families helped</div></div></div>',
    [pop("#nc", 0.05)], z=5)
a = wt("if", 0, wt("plan")) - 0.05
add("cta", a, TOTAL, f'''    <div style="position:absolute; left:162px; right:162px; top:1170px; text-align:center"><div class="glass" id="ct" style="padding:22px 30px 26px">
      <div class="kick" style="color:{WHITE}">Want your retirement plan?</div>
      <div class="big" style="font-size:86px; margin-top:8px">COMMENT</div>
      <div class="big hl" style="font-size:190px; margin-top:-4px">PLAN</div>
      <div style="font-weight:400; font-size:28px; margin-top:6px">for my free retirement quiz &middot; hello.financekeem.com</div></div></div>''',
    [pop("#ct", 0.1)], z=5, fade=False)

# ---------- punch words (below chin when no panel is up) ----------
PUNCH = [(wt("right", 1) - 0.05, "THE RIGHT ONE"), (wt("won't") - 0.05, "WON'T TELL YOU")]
pw = "\n".join(f'    <div class="pw clip" id="pw{k}" data-start="{t:.3f}" data-duration="1.4" data-track-index="0">{x}</div>' for k, (t, x) in enumerate(PUNCH))
add("punch", 0, TOTAL, pw, [f'    tl.fromTo("#pw{k}", {{ opacity: 0, scale: 0.6 }}, {{ opacity: 1, scale: 1, duration: 0.22, ease: "back.out(2.4)" }}, {t:.3f});' for k, (t, _) in enumerate(PUNCH)],
    f"    .pw {{ position: absolute; left: 110px; right: 110px; top: 1230px; text-align: center; font-weight: 800; font-size: 120px; line-height: 1; color: {SAGE_L}; -webkit-text-stroke: 4px {CHAR}; paint-order: stroke fill; text-shadow: 0 8px 24px rgba(0,0,0,0.45); }}",
    z=6, fade=False)

# ---------- captions: bold, middle 80 %; top band in Act 2, left column above the card in Act 1 ----------
toks = []
for w in W:
    t = w["text"]
    if toks and re.match(r"^[,.%]", t): toks[-1] = dict(toks[-1], text=toks[-1]["text"] + t, end=w["end"]); continue
    toks.append(dict(w))
FIX = {"kim.": "Keem.", "annuity.": "pension.", "annuity": "pension", "annuities.": "pensions.", "$70": "$7"}
for w in toks:
    k = w["text"].lower()
    if k in FIX: w["text"] = FIX[k]
    if k == "me" and toks[toks.index(w) - 1]["text"].lower() == "comment": w["text"] = "PLAN"
KEY = re.compile(r"^(\$[\d,.]+[km]?|\d+|million|legit|right|pension|pensions|private|security|never|money|life|guaranteed|grow|market|advisor|plan|income|yourself|client|keem)$", re.I)
groups, cur = [], []
for w in toks:
    cur.append(w)
    if len(cur) >= 3 or w["text"][-1] in ",.?!": groups.append(cur); cur = []
if cur: groups.append(cur)
items = []
for k, g in enumerate(groups):
    s0 = g[0]["start"]; nxt = groups[k + 1][0]["start"] if k + 1 < len(groups) else TOTAL
    done, parts = False, []
    for w in g:
        bare = re.sub(r"[,.?!]+$", "", w["text"])
        if not done and KEY.match(bare): parts.append(f"<i>{w['text']}</i>"); done = True
        else: parts.append(w["text"])
    items.append((s0, min(nxt, g[-1]["end"] + 0.45, TOTAL) - s0, " ".join(parts)))
def ccls(t): return "c1" if t < CARD_END - 0.1 and not any(a0 - 0.05 <= t < b0 for a0, b0 in FULL) else "c2"
caps = "\n".join(f'    <div class="cap clip {ccls(s)}" id="cp{k}" data-start="{s:.3f}" data-duration="{d:.3f}" data-track-index="1"><span>{t}</span></div>' for k, (s, d, t) in enumerate(items))
add("captions", 0, TOTAL, caps, [f'    tl.fromTo("#cp{k}", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.05 }}, {s:.3f});' for k, (s, d, t) in enumerate(items)],
    f"""    .cap span {{ display: inline-block; padding: 10px 24px; border-radius: 20px; background: {CHAR}; color: {WHITE}; font-weight: 800; font-size: 60px; line-height: 1.08; text-transform: uppercase; box-shadow: 0 10px 30px rgba(0,0,0,0.3); }}
    .cap i {{ font-style: normal; color: {SAGE_L}; }}
    .c1 {{ position: absolute; left: 108px; width: 430px; top: 520px; text-align: center; }}
    .c2 {{ position: absolute; left: 108px; right: 108px; top: 330px; text-align: center; }}""",
    z=7, kind="captions", fade=False)

# ---------- root ----------
pieces = [(c["start"], 1.0 if k % 2 == 0 else 1.06) for k, c in enumerate(cuts)]
sets = [f'      tl.set("#aroll", {{ scale: {s} }}, {a:.3f});' for a, s in pieces if a >= CARD_END - 0.01] + ['      tl.set("#aroll", { scale: 1.0 }, 0);']
sets.append(f'      tl.to("#aroll", {{ scale: 1.14, duration: 0.25, ease: "power3.out" }}, {wt("legit") - 0.12:.3f});')
sets.append(f'      tl.to("#aroll", {{ scale: 1.0, duration: 0.25, ease: "power2.inOut" }}, {wt("legit") + 1.6:.3f});')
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
      <video id="aroll" class="clip" src="assets/aroll.mp4" data-start="0" data-duration="{TOTAL}" data-track-index="0" muted playsinline style="position:absolute; left:0; top:0; width:{WD}px; height:{HT}px; object-fit:cover; z-index:1; transform-origin:50% 38%"></video>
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
print(f"{len(SCENES)} scenes, {len(items)} captions, total {TOTAL}s; card ends {CARD_END}")
for c, s, d, k, z in SCENES: print(f"  {c:10s} {s:6.2f}-{s + d:6.2f}")
