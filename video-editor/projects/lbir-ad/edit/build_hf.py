"""LBIR TikTok ad (talking head template). Layers: hook title, bold full-width captions under his chin (kept inside
TikTok's safe area: x 150-930, nothing below y 1500), punch words, three bold glass number cards in the top band
(Amanda $343,000 / Basim tax-free / Heather $220,000), three full-screen proof cards from the testimonial screenshots he
composited, punch-ins alternating 1.0/1.08 at each cut. Voice only.
"""
import json, os, re, shutil
E = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(E); W_ = os.path.join(R, "work"); HF = os.path.join(E, "hf")
MAP = json.load(open(os.path.join(W_, "map.json"))); IV = MAP["iv"]; TOTAL = MAP["total"]
WORDS = json.load(open(os.path.join(R, "transcripts", "raw.json")))["words"]
WD, HT = 1080, 1920
SAGE, SAGE_L, CHAR, WHITE = "#5CA581", "#8FD6AE", "#20252D", "#FFFFFF"
for d in ("compositions", "assets/fonts"): os.makedirs(os.path.join(HF, d), exist_ok=True)
for f in os.listdir(os.path.join(HF, "compositions")): os.remove(os.path.join(HF, "compositions", f))
shutil.copy(os.path.join(R, "..", "deal-close-reel", "edit", "hf", "assets", "fonts", "outfit-latin-800-normal.woff2"), os.path.join(HF, "assets", "fonts"))
for n in ("main.mp4", "p_amanda.png", "p_basim.png", "p_heather.png"):
    d = os.path.join(HF, "assets", n)
    if os.path.lexists(d): os.remove(d)
    shutil.copy(os.path.join(W_, n), d)
os.system(f'ffmpeg -v error -y -i "{W_}/vo.wav" -c:a aac -b:a 192k "{HF}/assets/vo.m4a"')


def M(t):
    off = 0.0
    for a, b in IV:
        if t < a: return round(off, 3)
        if t <= b: return round(off + t - a, 3)
        off += b - a
    return round(off, 3)


def ws(i): return M(WORDS[i]["start"])
def we(i): return M(WORDS[i]["end"])


FACE = "@font-face { font-family: 'Outfit'; font-weight: 800; src: url('assets/fonts/outfit-latin-800-normal.woff2') format('woff2'); }"
BASE = f"""    {FACE}
    #root {{ position: absolute; inset: 0; font-family: 'Outfit', sans-serif; color: {WHITE}; }}
    .hl {{ color: {SAGE_L}; }}
    .glass {{ background: linear-gradient(140deg, rgba(92,165,129,0.92), rgba(32,37,45,0.94)); border: 2px solid rgba(255,255,255,0.36); border-radius: 30px; box-shadow: 0 18px 44px rgba(0,0,0,0.35); }}
    .disc {{ font-weight: 400; font-size: 28px; line-height: 1.3; color: rgba(255,255,255,0.92); background: rgba(32,37,45,0.8); padding: 6px 14px; border-radius: 12px; display: inline-block; }}
"""
SCENES, HIDE = [], []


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


def mark(s): return re.sub(r"\[([^\]]+)\]", r'<span class="hl">\1</span>', s)


# 1. hook title (above his cap, first line)
a, b = 0.0, we(14) + 0.2
add("title", a, b - a, f'    <div style="position:absolute; left:60px; right:110px; top:250px; text-align:center"><div id="tt" style="display:inline-block; background:{CHAR}; border-radius:22px; padding:16px 30px">'
    f'<div style="font-weight:600; font-size:50px; line-height:1.15">3 REAL FAMILIES.</div><div style="font-weight:800; font-size:50px; line-height:1.1; white-space:nowrap">{mark("[LIVING BENEFITS] PAID OUT.")}</div></div></div>',
    f'    tl.fromTo("#tt", {{ opacity: 0, y: -14 }}, {{ opacity: 1, y: 0, duration: 0.25, ease: "power3.out" }}, 0.05);\n    tl.to("#tt", {{ opacity: 0, duration: 0.15 }}, {b - a - 0.15:.2f});', z=7)

# 2. bold glass number cards in the top band (his cap starts at y ~585)
CARDS = [("ca", ws(26) - 0.1, we(60), "AMANDA · NURSE · MOM OF 5", "$343,000", "TAX-FREE CHECK"),
         ("cb", ws(102) - 0.1, we(125) + 0.2, "BASIM · PILOT · HEART ATTACK", "TAX-FREE", "INCOME REPLACED"),
         ("cc", ws(137) - 0.1, we(154) + 0.2, "HEATHER · COLON CANCER", "$220,000", "TAX-FREE CHECK")]
for cid, a, b, kick, val, line in CARDS:
    add(cid, a, b - a, f'''    <div class="glass" id="g" style="position:absolute; left:80px; right:150px; top:150px; height:400px; text-align:center; padding-top:28px">
      <div style="font-weight:800; font-size:28px; letter-spacing:.16em">{kick}</div>
      <div class="v" style="display:inline-block; font-weight:800; line-height:1.05; margin-top:10px">{val}</div>
      <div style="font-weight:800; font-size:52px">{line}</div>
      <div style="margin-top:12px"><span class="disc" style="background:rgba(32,37,45,0.55)">Benefits and tax treatment vary by policy and state.</span></div></div>''',
        """    document.querySelectorAll(".v").forEach(el => { let s = 160; el.style.fontSize = s + "px"; while (el.scrollWidth > 760 && s > 60) { s -= 4; el.style.fontSize = s + "px"; } });
    tl.fromTo("#g", { opacity: 0, y: -24, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.35, ease: "back.out(1.6)" }, 0.02);
""" + f'    tl.to("#g", {{ opacity: 0, duration: 0.18 }}, {b - a - 0.18:.2f});', z=6)

# 3. full-screen proof cards (the testimonials he showed), each held ~3 s; captions keep running underneath
PROOF = [("pa", ws(61) - 0.05, M(23.9), "p_amanda.png", "AMANDA'S REAL STORY", "Alliance Group"),
         ("pb", ws(75) - 0.05, ws(82), "p_basim.png", "BASIM'S REAL STORY", "National Life Group"),
         ("pc", ws(130) - 0.05, we(136) + 0.1, "p_heather.png", "HEATHER'S REAL STORY", "Alliance Group")]
for cid, a, b, img, kick, src in PROOF:
    add(cid, a, b - a, f'''    <div style="position:absolute; inset:0; background:{CHAR}"></div>
    <div style="position:absolute; left:0; right:0; top:150px; text-align:center; font-weight:800; font-size:44px; letter-spacing:.14em" class="hl">{kick}</div>
    <div style="position:absolute; left:0; right:0; top:230px; height:930px; display:flex; justify-content:center; align-items:flex-start">
      <img id="im" src="assets/{img}" style="height:900px; border-radius:26px; box-shadow:0 24px 60px rgba(0,0,0,0.5); border:3px solid rgba(255,255,255,0.5)"/></div>
    <div style="position:absolute; left:80px; right:150px; top:1200px; text-align:center"><span class="disc">Policyholder story as published by {src}.</span></div>''',
        f'''    tl.fromTo("#root", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.12 }}, 0);
    tl.fromTo("#im", {{ scale: 0.94 }}, {{ scale: 1.0, duration: {b - a:.2f}, ease: "none" }}, 0);
    tl.to("#root", {{ opacity: 0, duration: 0.12 }}, {b - a - 0.12:.2f});''', z=5)

# 4. punch words (money/payoff words), the caption steps aside while one is up
PUNCH = [(ws(187), 1.3, "CHRISTMAS"), (ws(206), 1.5, "LIVING BENEFITS"), (ws(224), 1.3, "REAL PEOPLE"), (ws(248), 1.5, "BEFORE IT HAPPENS")]
body = "\n".join(f'    <div class="pw" id="pw{k}" style="opacity:0">{t}</div>' for k, (s, d, t) in enumerate(PUNCH))
js = ["""    document.querySelectorAll(".pw").forEach(el => { let s = 128; el.style.fontSize = s + "px"; while (el.scrollWidth > 780 && s > 50) { s -= 4; el.style.fontSize = s + "px"; } });"""]
for k, (s, d, t) in enumerate(PUNCH):
    js += [f'    tl.fromTo("#pw{k}", {{ opacity: 0, scale: 0.7 }}, {{ opacity: 1, scale: 1, duration: 0.22, ease: "back.out(2.2)" }}, {s:.2f});',
           f'    tl.to("#pw{k}", {{ opacity: 0, duration: 0.12 }}, {s + d - 0.12:.2f});']
    HIDE.append((s, s + d))
add("punch", 0, TOTAL, body, "\n".join(js), f"""    .pw {{ position: absolute; left: 150px; width: 780px; top: 1290px; text-align: center; font-weight: 800; color: {SAGE_L}; white-space: nowrap;
          -webkit-text-stroke: 4px {CHAR}; paint-order: stroke fill; text-shadow: 0 8px 26px rgba(0,0,0,0.5); line-height: 1.05; }}""", z=8)

# 5. captions: bold caps, 2-4 words, fit to 780 px, under his chin
toks = []
for w in WORDS:
    t = w["text"]
    if toks and (t.startswith(",") or t.startswith("-")): toks[-1]["text"] += t; toks[-1]["end"] = w["end"]; continue
    toks.append(dict(w))
FIX = {"ensure": "insure", "from": "for"}   # "insure the risk"; "get one for your family" (mis-hear)
for k, w in enumerate(toks):
    base = w["text"].strip(",.").lower()
    if base == "ensure": w["text"] = w["text"].replace("ensure", "insure")
    if base == "from" and k + 1 < len(toks) and toks[k + 1]["text"].lower() == "your" and toks[k - 1]["text"].lower() == "one": w["text"] = "for"
KEY = re.compile(r"^(nurse|cancer|\$343,000|living|benefits|tax-free|amanda|basim|pilot|heart|attack|income|heather|\$220,000|christmas|yourself|family|real|smart|risk|insure|treatment)$", re.I)
groups, cur = [], []
for w in toks:
    cur.append(w)
    if len(cur) >= 3 or w["text"][-1] in ",.?!": groups.append(cur); cur = []
if cur: groups.append(cur)
items = []
for k, g in enumerate(groups):
    s0 = M(g[0]["start"]); nxt = M(groups[k + 1][0]["start"]) if k + 1 < len(groups) else TOTAL
    e0 = min(nxt, M(g[-1]["end"]) + 0.35, TOTAL)
    out, done = [], False
    for w in g:
        t = w["text"].rstrip(",.").upper()
        if not done and KEY.match(w["text"].strip(",.").lower()): t = f"<em>{t}</em>"; done = True
        out.append(t)
    items.append([s0, e0, " ".join(out)])
items = [it for it in items if not any(a - 0.05 <= it[0] < b for a, b in HIDE)]
for it in items:
    for a, b in HIDE:
        if it[0] < a < it[1]: it[1] = a
caps = "\n".join(f'    <div class="cap clip" id="cp{k}" data-start="{s:.3f}" data-duration="{e - s:.3f}" data-track-index="0"><span>{t}</span></div>' for k, (s, e, t) in enumerate(items))
add("captions", 0, TOTAL, caps, """    document.querySelectorAll(".cap span").forEach(el => { let s = 88; el.style.fontSize = s + "px"; while (el.offsetWidth > 780 && s > 40) { s -= 2; el.style.fontSize = s + "px"; } });
""" + "\n".join(f'    tl.fromTo("#cp{k}", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.06 }}, {s:.3f});' for k, (s, e, t) in enumerate(items)),
    f"""    .cap {{ position: absolute; left: 150px; width: 780px; top: 1300px; text-align: center; }}
    .cap span {{ display: inline-block; white-space: nowrap; padding: 6px 20px; border-radius: 18px; background: rgba(32,37,45,0.55); font-weight: 800; line-height: 1.1;
                 -webkit-text-stroke: 3px {CHAR}; paint-order: stroke fill; }}
    .cap em {{ font-style: normal; color: {SAGE_L}; }}""", z=9, kind="captions")

# 6. punch-ins at the cuts (1.0 / 1.08, origin 50% 35%)
cuts, off = [], 0.0
for a, b in IV[:-1]:
    off += b - a; cuts.append(round(off, 3))
pj = ['      tl.set("#main", { scale: 1.0, transformOrigin: "50% 35%" }, 0);']
for k, t in enumerate(cuts):
    pj.append(f'      tl.set("#main", {{ scale: {1.08 if k % 2 == 0 else 1.0} }}, {t:.3f});')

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
json.dump(dict(total=TOTAL, captions=items, scenes=SCENES, cuts=cuts), open(os.path.join(W_, "layout.json"), "w"), indent=1)
print(f"{TOTAL}s, {len(SCENES)} scenes, {len(items)} captions, {len(cuts)} cuts")
