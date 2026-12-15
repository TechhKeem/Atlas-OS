"""Q&A voiceover reel -> HyperFrames project (hf/). Layers: library clips (work/main.mp4, muted), three full-screen
graphics (option 1: paycheck every month / market crash vs check / the longer you live), captions with a charcoal box and
one sage keyword, a few punch words, CTA "COMMENT / PLAN" bold in glass. Opening title is stamped after render
(tools/title_card.py) so it is on screen from frame 0. Voice only."""
import json, os, re, shutil, sys
E = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(E); W_ = os.path.join(R, "work"); HF = os.path.join(E, "hf")
sys.path.insert(0, E); from plan import shots, END
TOTAL = END; WD, HT = 1080, 1920
SAGE, SAGE_L, CHAR, CORAL = "#5CA581", "#8FD6AE", "#20252D", "#E8806F"
WORDS = json.load(open(os.path.join(E, "transcripts_vo.json")))["words"]
for i, w in enumerate(WORDS):  # punctuation fixes: "So what does that do to your day to day? You stop..."
    t = w["text"].strip()
    if t == "do?" and WORDS[i + 1]["text"].strip() == "To": w["text"] = "do"; WORDS[i + 1]["text"] = "to"
    if t == "day," and WORDS[i + 1]["text"].strip() == "you": w["text"] = "day?"; WORDS[i + 1]["text"] = "You"
SH = shots(); G = {s["key"]: s for s in SH if s["key"].startswith("G")}
for d in ("compositions", "assets/fonts"): os.makedirs(os.path.join(HF, d), exist_ok=True)
for f in os.listdir(os.path.join(HF, "compositions")): os.remove(os.path.join(HF, "compositions", f))
FD = os.path.join(R, "..", "carousel-sequence-risk", "fonts")
for w in (300, 400, 600, 700): shutil.copy(os.path.join(FD, f"outfit-latin-{w}-normal.woff2"), os.path.join(HF, "assets", "fonts"))
shutil.copy(os.path.join(R, "..", "acronym-reels", "fonts", "outfit-latin-800-normal.woff2"), os.path.join(HF, "assets", "fonts"))
for n in ("main.mp4",):
    d = os.path.join(HF, "assets", n)
    if os.path.lexists(d): os.remove(d)
    shutil.copy(os.path.join(W_, n), d)
os.system(f'ffmpeg -v error -y -i "{W_}/vo.wav" -c:a aac -b:a 192k "{HF}/assets/vo.m4a"')

FACE = "\n".join(f"    @font-face {{ font-family: 'Outfit'; font-weight: {w}; src: url('assets/fonts/outfit-latin-{w}-normal.woff2') format('woff2'); }}" for w in (300, 400, 600, 700, 800))
BASE = f"""{FACE}
    #root {{ position: absolute; inset: 0; font-family: 'Outfit', sans-serif; color: #fff; }}
    .hl {{ color: {SAGE_L}; }}
    .glass {{ background: linear-gradient(140deg, rgba(92,165,129,0.92), rgba(32,37,45,0.94)); border: 2px solid rgba(255,255,255,0.36); border-radius: 30px; box-shadow: 0 18px 44px rgba(0,0,0,0.35); }}
    .kick {{ font-weight: 600; font-size: 30px; letter-spacing: .18em; color: {SAGE_L}; }}
    .disc {{ font-weight: 400; font-size: 28px; line-height: 1.3; color: rgba(255,255,255,0.88); }}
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
def w_at(word): return next(w for w in WORDS if w["text"].strip(",.?!").lower() == word)

# G1 paycheck every month (a guaranteed paycheck that hits every single ...)
g = G["G1"]; d = g["dur"]
months = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split()
chips = "".join(f'<div class="mo" id="mo{k}"><div class="m">{m}</div><div class="d">$</div></div>' for k, m in enumerate(months))
js = [f'    tl.fromTo("#t1", {{ opacity: 0, y: 30 }}, {{ opacity: 1, y: 0, duration: 0.25, ease: "power3.out" }}, 0.0);',
      f'    tl.fromTo("#t2", {{ opacity: 0, y: 30 }}, {{ opacity: 1, y: 0, duration: 0.25, ease: "power3.out" }}, {w_at("paycheck")["start"] - g["start"]:.2f});']
t0 = w_at("hits")["start"] - g["start"]
for k in range(12):
    js.append(f'    tl.to("#mo{k}", {{ backgroundColor: "{SAGE}", borderColor: "{SAGE_L}", duration: 0.08 }}, {t0 + k * 0.085:.2f});')
    js.append(f'    tl.fromTo("#mo{k} .d", {{ opacity: 0, scale: 0.4 }}, {{ opacity: 1, scale: 1, duration: 0.14, ease: "back.out(2.5)" }}, {t0 + k * 0.085:.2f});')
add("g1", g["start"], d, f"""    <div style="position:absolute; left:80px; right:80px; top:250px; text-align:center">
      <div class="kick">PRIVATE PENSION</div>
      <div id="t1" style="font-weight:800; font-size:150px; line-height:1; margin-top:24px">PAYCHECK</div>
      <div id="t2" style="font-weight:800; font-size:92px; line-height:1; margin-top:10px; color:{SAGE_L}">EVERY MONTH</div>
      <div class="grid">{chips}</div>
      <div class="disc" style="margin-top:34px">Guarantees are subject to the claims-paying<br>ability of the issuing insurer.</div>
    </div>""", "\n".join(js), f"""    .grid {{ display:grid; grid-template-columns: repeat(6, 1fr); gap: 14px; margin: 46px 10px 0; }}
    .mo {{ border: 2px solid rgba(255,255,255,0.28); border-radius: 18px; padding: 12px 0 10px; background: rgba(255,255,255,0.06); }}
    .mo .m {{ font-weight: 600; font-size: 26px; letter-spacing: .08em; }} .mo .d {{ font-weight: 800; font-size: 52px; line-height: 1.05; opacity: 0; }}""", z=5)

# G2 market crash vs your check (So what happens when the market crashes?)
g = G["G2"]; d = g["dur"]; tc = w_at("crashes")["start"] - g["start"]
mk = "40,300 120,250 200,280 280,200 360,230 440,150 520,180 600,120"   # up and down, then the crash
crash = "600,120 650,330 700,300 760,470 820,520"
add("g2", g["start"], d, f"""    <div style="position:absolute; left:70px; right:70px; top:250px; text-align:center">
      <div class="kick">WHEN THE MARKET CRASHES</div>
      <svg viewBox="0 0 860 600" width="940" height="656" style="margin-top:26px; overflow:visible">
        <line x1="40" y1="560" x2="840" y2="560" stroke="rgba(255,255,255,0.25)" stroke-width="3"/>
        <polyline id="mk" points="{mk}" fill="none" stroke="{CORAL}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/>
        <polyline id="cr" points="{crash}" fill="none" stroke="{CORAL}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/>
        <line id="ck" x1="40" y1="420" x2="820" y2="420" stroke="{SAGE_L}" stroke-width="12" stroke-linecap="round"/>
        <text x="48" y="470" fill="{SAGE_L}" font-family="Outfit" font-weight="700" font-size="34">YOUR CHECK</text>
        <text id="ml" x="50" y="230" fill="{CORAL}" font-family="Outfit" font-weight="700" font-size="34">MARKET</text>
      </svg>
      <div id="sp" style="display:inline-block; margin-top:6px; font-weight:800; font-size:84px; color:{SAGE_L}">STILL PAID ✓</div>
      <div class="disc" style="margin-top:10px">Illustration only. Not investment advice.</div>
    </div>""", f"""    const dash = (id) => {{ const el = document.querySelector(id); const L = el.getTotalLength(); el.style.strokeDasharray = L; el.style.strokeDashoffset = L; return L; }};
    dash("#mk"); dash("#cr"); dash("#ck");
    tl.to("#ck", {{ strokeDashoffset: 0, duration: {tc + 0.3:.2f}, ease: "none" }}, 0.05);
    tl.to("#mk", {{ strokeDashoffset: 0, duration: {tc - 0.05:.2f}, ease: "none" }}, 0.05);
    tl.to("#cr", {{ strokeDashoffset: 0, duration: 0.35, ease: "power2.in" }}, {tc:.2f});
    tl.fromTo("#sp", {{ opacity: 0, scale: 0.7 }}, {{ opacity: 1, scale: 1, duration: 0.22, ease: "back.out(2.2)" }}, {tc + 0.55:.2f});""", z=5)

# G3 the longer you live, the more you collect
g = G["G3"]; d = g["dur"]; tm = w_at("collect")["start"] - g["start"] - 0.35
add("g3", g["start"], d, f"""    <div style="position:absolute; left:80px; right:80px; top:280px; text-align:center">
      <div class="kick">THE LONGER YOU LIVE</div>
      <div style="font-weight:800; font-size:64px; margin-top:30px; color:rgba(255,255,255,0.8)">AGE</div>
      <div id="age" style="font-weight:800; font-size:230px; line-height:0.95">80</div>
      <div class="kick" style="margin-top:40px">THE MORE YOU COLLECT</div>
      <div style="font-weight:800; font-size:120px; line-height:1.05; color:{SAGE_L}">+<span id="ch">0</span> CHECKS</div>
      <div class="disc" style="margin-top:22px">Hypothetical example for illustration only.<br>Monthly checks from age 80 to 100.</div>
    </div>""", f"""    const o = {{ a: 80, c: 0 }};
    tl.to(o, {{ a: 100, c: 240, duration: {d - 0.35:.2f}, ease: "power1.inOut", onUpdate: () => {{ document.querySelector("#age").textContent = Math.round(o.a); document.querySelector("#ch").textContent = Math.round(o.c); }} }}, 0.1);""", z=5)

# CTA: COMMENT / PLAN bold in glass (chest band, faces stay clear above)
cta_s = w_at("comment")["start"] - 0.1
add("cta", cta_s, TOTAL - cta_s, f"""    <div class="glass" id="cg" style="position:absolute; left:90px; right:90px; top:690px; text-align:center; padding:26px 30px 24px">
      <div class="kick" style="color:#fff">HOW DO YOU SET ONE UP?</div>
      <div style="font-weight:800; font-size:96px; line-height:1; margin-top:14px">COMMENT</div>
      <div id="pl" style="font-weight:800; font-size:220px; line-height:0.92; color:{SAGE_L}">PLAN</div>
      <div style="font-weight:400; font-size:32px; margin-top:12px">for my free retirement quiz · hello.financekeem.com</div>
      <div class="disc" style="margin-top:12px">Guarantees are subject to the claims-paying ability of the issuing insurer.</div>
    </div>""", f"""    tl.fromTo("#cg", {{ opacity: 0, y: 30 }}, {{ opacity: 1, y: 0, duration: 0.3, ease: "power3.out" }}, 0);
    tl.fromTo("#pl", {{ scale: 0.6 }}, {{ scale: 1, duration: 0.35, ease: "back.out(2.4)" }}, {w_at("plan")["start"] - cta_s:.2f});""", z=7)

# punch words (money/payoff words), big sage under the caption line
PUNCH = [(w_at("alarm")["start"] - 0.25, 0.9, "NO ALARM"), (w_at("nothing")["start"] - 0.3, 1.0, "NOTHING."),
         (w_at("trip")["start"] - 0.3, 0.9, "THE TRIP"), (w_at("live")["start"] if False else WORDS[129]["start"] - 0.25, 1.0, "YOU LIVE.")]
body = "\n".join(f'    <div class="pw" id="pw{k}" style="opacity:0">{t}</div>' for k, (s, dd, t) in enumerate(PUNCH))
js = []
for k, (s, dd, t) in enumerate(PUNCH):
    js += [f'    tl.fromTo("#pw{k}", {{ opacity: 0, scale: 0.7 }}, {{ opacity: 1, scale: 1, duration: 0.2, ease: "back.out(2.2)" }}, {s:.2f});',
           f'    tl.to("#pw{k}", {{ opacity: 0, duration: 0.1 }}, {s + dd - 0.1:.2f});']
add("punch", 0, TOTAL, body, "\n".join(js), f"""    .pw {{ position: absolute; left: 100px; right: 180px; top: var(--py, 1190px); text-align: center; font-weight: 800; font-size: 128px; color: {SAGE_L}; white-space: nowrap;
          -webkit-text-stroke: 3px {CHAR}; paint-order: stroke fill; text-shadow: 0 8px 26px rgba(0,0,0,0.5); line-height: 1.05; }}""", z=8)

# captions: 2-4 words, charcoal box, one sage keyword; per-shot height (faces / bodies stay clear)
CAPY = {0: 330}  # beach shot: in the sky (title box sits on the sand)
DEF_Y = 1090
KEY = re.compile(r"^(retirement|money|alarm|afford|pension|guaranteed|paycheck|month|life|market|crashes|nothing|check|irrelevant|longer|expected|point|collect|outlive|fear|trip|grandkids|live|plan|yours|day)$", re.I)
groups, cur = [], []
for w in WORDS:
    cur.append(w)
    if len(cur) >= 4 or (len(cur) >= 2 and w["text"][-1] in ",.?!") or w["text"][-1] in ".?!": groups.append(cur); cur = []
if cur: groups.append(cur)
for k in range(len(groups) - 1, 0, -1):  # never leave one word on its own
    if len(groups[k]) == 1 and groups[k - 1][-1]["text"][-1] not in ".?!": groups[k - 1] += groups.pop(k)
def shot_at(t): return next(s for s in SH if s["start"] <= t < s["end"] + 1e-6)
items = []
for k, g_ in enumerate(groups):
    s0 = g_[0]["start"] - 0.04; nxt = groups[k + 1][0]["start"] - 0.04 if k + 1 < len(groups) else TOTAL
    e0 = min(nxt, g_[-1]["end"] + 0.3)
    if k == len(groups) - 1: e0 = TOTAL
    out, done = [], False
    for w in g_:
        t = w["text"].strip()
        if t.lower().strip(",.?!") == "plan": t = "PLAN" + t[4:]
        if not done and KEY.match(t.strip(",.?!")): t = f"<em>{t}</em>"; done = True
        out.append(t)
    sh = shot_at(s0 + 0.05)
    items.append([round(s0, 3), round(e0, 3), " ".join(out), 1300 if s0 >= cta_s - 0.25 else CAPY.get(sh["i"], DEF_Y)])
caps = "\n".join(f'    <div class="cap clip" id="cp{k}" data-start="{s:.3f}" data-duration="{e - s:.3f}" data-track-index="0" style="top:{y}px"><span>{t}</span></div>' for k, (s, e, t, y) in enumerate(items))
add("captions", 0, TOTAL, caps, """    document.querySelectorAll(".cap span").forEach(el => { let s = 56; el.style.fontSize = s + "px"; while (el.offsetWidth > 800 && s > 36) { s -= 2; el.style.fontSize = s + "px"; } });
""" + "\n".join(f'    tl.fromTo("#cp{k}", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.06 }}, {s:.3f});' for k, (s, e, t, y) in enumerate(items)),
    f"""    .cap {{ position: absolute; left: 100px; width: 800px; text-align: center; }}
    .cap span {{ display: inline-block; white-space: nowrap; padding: 8px 22px; border-radius: 18px; background: rgba(32,37,45,0.92); font-weight: 600; line-height: 1.15; }}
    .cap em {{ font-style: normal; color: {SAGE_L}; }}""", z=9, kind="captions")
# punch words sit just under the caption of their shot
ptop = {k: (items[[i for i, it in enumerate(items) if it[0] <= s + 0.3][-1]][3] + 96) for k, (s, dd, t) in enumerate(PUNCH)}
p = os.path.join(HF, "compositions", "punch.html"); txt = open(p).read()
for k, y in ptop.items(): txt = txt.replace(f'id="pw{k}" style="opacity:0"', f'id="pw{k}" style="opacity:0; --py:{y}px"')
open(p, "w").write(txt)

# punch-in on long clips (> 2 s) halfway, 1.0 -> 1.06
pj = ['      tl.set("#main", { scale: 1.0, transformOrigin: "50% 40%" }, 0);']
for s in SH:
    pj.append(f'      tl.set("#main", {{ scale: 1.0 }}, {s["start"]:.3f});')
    if s["dur"] > 2.0 and not s["key"].startswith("G"): pj.append(f'      tl.set("#main", {{ scale: 1.06 }}, {s["start"] + s["dur"] / 2:.3f});')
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
      <video id="main" class="clip" src="assets/main.mp4" data-start="0" data-duration="{TOTAL}" data-track-index="0" muted playsinline style="position:absolute; left:0; top:0; width:{WD}px; height:{HT}px; object-fit:cover; z-index:1"></video>
      <audio id="vo" class="clip" src="assets/vo.m4a" data-start="0" data-duration="{TOTAL}" data-track-index="2" data-volume="1"></audio>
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
json.dump(dict(total=TOTAL, captions=items, scenes=SCENES), open(os.path.join(W_, "layout.json"), "w"), indent=1)
print(f"{TOTAL}s, {len(SCENES)} scenes, {len(items)} captions")
