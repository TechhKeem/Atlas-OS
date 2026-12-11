"""python build_hf.py <reel>: HyperFrames project in work/<reel>/hf from base.mp4 + words/lines.
Layers: base video (camera moves), cards (cut-out lines, top half), captions (bold full-width caps: top band during the
frame-0 title, under the card on cut-out lines, below the chin on full-frame lines), punch words, top-band extras,
disclaimers, COMMENT / PLAN glass card on the CTA line."""
import json, os, re, shutil, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../bank-reels"))
import gfx
from plan import REELS
from cards import CARDS
RK = sys.argv[1]; R = REELS[RK]
D = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(D, "..", "work", RK); HF = os.path.join(O, "hf")
os.makedirs(os.path.join(HF, "assets", "fonts"), exist_ok=True); os.makedirs(os.path.join(HF, "compositions"), exist_ok=True)
FD = os.path.join(D, "../../acronym-reels/fonts")
for w in (600, 800): shutil.copy(os.path.join(FD, f"outfit-latin-{w}-normal.woff2"), os.path.join(HF, "assets/fonts/"))
if not os.path.exists(os.path.join(HF, "assets/fonts/outfit-latin-400-normal.woff2")):
    shutil.copy(os.path.join(D, "../../carousel-sequence-risk/fonts/outfit-latin-400-normal.woff2"), os.path.join(HF, "assets/fonts/"))
base = os.path.join(HF, "assets/base.mp4")
if os.path.exists(base): os.remove(base)
os.link(os.path.join(O, "base.mp4"), base)
words = json.load(open(os.path.join(O, "words.json"))); lines = json.load(open(os.path.join(O, "lines.json")))
mw = []   # whisper splits "2 ,800": glue ",800" back onto the number
for w in words:
    if mw and re.match(r"^\s*,\d", w["text"]) and mw[-1]["line"] == w["line"]: mw[-1] = dict(mw[-1], text=mw[-1]["text"] + w["text"].strip(), end=w["end"])
    else: mw.append(dict(w))
words = mw
TOTAL = lines[-1]["end"]; WD, HT = 1080, 1920
SAGE, SAGE_L, CHAR, WHITE = "#5CA581", "#8FD6AE", "#20252D", "#FFFFFF"
L = {l["id"]: l for l in lines}
def word_t(lid, w):
    for x in words:
        if x["line"] == lid and re.sub(r"[^\w$]", "", x["text"]).lower().startswith(w.lower()): return x["start"]
    raise KeyError((lid, w))

# ---- camera (base layer only) ----
cam, alt, close_k = [], 0, 0
for l in lines:
    a, b, c, cut = l["start"], l["end"], l["cam"], l["layout"] == "cut"
    if a < 0.01:
        cam.append(f'tl.fromTo("#base", {{ scale: 1.0 }}, {{ scale: 1.10, duration: 3.0, ease: "sine.inOut", immediateRender: true }}, 0);')
        continue
    if a < 3.0:   # still inside the opening zoom
        continue
    if c == "push":
        cam.append(f'tl.fromTo("#base", {{ scale: 1.0 }}, {{ scale: {1.06 if cut else 1.10}, duration: {b - a:.3f}, ease: "none", immediateRender: false }}, {a:.3f});')
    elif c == "snap":
        cam.append(f'tl.fromTo("#base", {{ scale: {1.08 if cut else 1.14} }}, {{ scale: 1.0, duration: 0.22, ease: "power4.out", immediateRender: false }}, {a:.3f});')
    elif c == "close":
        s = (1.05 if close_k % 2 == 0 else 1.0) if cut else (1.20 if close_k % 2 == 0 else 1.06); close_k += 1
        cam.append(f'tl.set("#base", {{ scale: {s} }}, {a:.3f});')
    else:
        s = 1.0 if alt % 2 == 0 else (1.04 if cut else 1.08); alt += 1
        cam.append(f'tl.set("#base", {{ scale: {s} }}, {a:.3f});')
    if a >= 3.0 and c not in ("push", "snap") and False: pass
if lines[0]["end"] < 3.0:
    cam.insert(1, f'tl.set("#base", {{ scale: 1.0 }}, 3.0);')

# ---- overlays ----
FACE = "\n".join(f"@font-face {{ font-family: 'Outfit'; font-weight: {w}; src: url('assets/fonts/outfit-latin-{w}-normal.woff2') format('woff2'); }}" for w in (400, 600, 800))
BASE = f"""{FACE}
    #root {{ position: absolute; inset: 0; font-family: 'Outfit', sans-serif; color: {WHITE}; }}
    .glass {{ background: linear-gradient(140deg, rgba(92,165,129,0.92), rgba(32,37,45,0.95)); border: 2px solid rgba(255,255,255,0.36); border-radius: 34px; box-shadow: 0 20px 50px rgba(0,0,0,0.35); }}
    .disc {{ font-weight:400; font-size:28px; line-height:1.3; color:rgba(255,255,255,0.92); display:inline-block; background:rgba(32,37,45,0.82); padding:8px 16px; border-radius:12px; }}"""
SCENES = []
for old in os.listdir(os.path.join(HF, "compositions")): os.remove(os.path.join(HF, "compositions", old))
def add(cid, start, dur, body, js, css="", z=6):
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
    SCENES.append((cid, round(start, 3), round(dur, 3), z))

# captions
KEY = re.compile(rf"^({R['key']})$", re.I)
fix = R.get("fix", {})
def cap_word(w):
    t = w["text"]; bare = re.sub(r"[,.?!]+$", "", t); tail = t[len(bare):]
    k = f'{w["line"]}:{bare.lower()}'
    if k in fix: return fix[k] + tail
    if bare.lower() in fix: return fix[bare.lower()] + tail
    if t in fix: return fix[t]
    return t.upper().replace(" ,", ",")
groups, cur = [], []
for w in words:
    if w["line"] == "cta": continue
    if cur and cur[-1]["line"] != w["line"]: groups.append(cur); cur = []
    cur.append(w)
    if len(cur) >= 3 or w["text"][-1] in ",.?!" or (len(cur) >= 2 and len(" ".join(x["text"] for x in cur)) > 16): groups.append(cur); cur = []
if cur: groups.append(cur)
items = []
for k, g in enumerate(groups):
    s0 = g[0]["start"]; nxt = groups[k + 1][0]["start"] if k + 1 < len(groups) else L["cta"]["start"]
    e0 = min(nxt, g[-1]["end"] + 0.45, L[g[-1]["line"]]["end"])
    done, parts, plain = False, [], []
    for w in g:
        tx = cap_word(w).upper(); plain.append(tx)
        bare = re.sub(r"[,.?!]+$", "", w["text"])
        if not done and (KEY.match(bare) or KEY.match(w["text"])): parts.append(f"<b>{tx}</b>"); done = True
        else: parts.append(tx)
    size = int(min(92, 940 / (0.66 * max(len(" ".join(plain)), 6))))
    lay = L[g[0]["line"]]["layout"]
    top = 250 if s0 < 3.0 else (830 if lay == "cut" else 1325)
    items.append((s0, max(0.2, e0 - s0), " ".join(parts), size, top))
cap_css = f"""    .cap {{ position:absolute; left:50px; right:50px; text-align:center; }}
    .cap span {{ display:inline-block; padding:6px 22px 10px; border-radius:20px; background:rgba(32,37,45,0.55); font-weight:800; line-height:1.05;
                 color:{WHITE}; -webkit-text-stroke:3px {CHAR}; paint-order:stroke fill; text-shadow:0 6px 18px rgba(0,0,0,0.45); letter-spacing:0.01em; }}
    .cap b {{ color:{SAGE_L}; font-weight:800; }}"""
caps = [f'    <div class="cap clip" id="cap{k}" data-start="{s0:.3f}" data-duration="{d:.3f}" data-track-index="0" style="top:{top}px"><span style="font-size:{size}px">{txt}</span></div>'
        for k, (s0, d, txt, size, top) in enumerate(items)]
add("captions", 0, L["cta"]["start"], "\n".join(caps), "\n".join(f'    tl.fromTo("#cap{k}", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.06 }}, {s0:.3f});' for k, (s0, *_x) in enumerate(items)), cap_css, z=7)

# punch words (full-frame lines only: top band above his cap)
for k, (lid, (wd, txt)) in enumerate(R["punch"].items()):
    if L[lid]["layout"] == "cut": continue
    t0 = word_t(lid, wd); size = int(min(128, 980 / (0.66 * len(txt))))
    add(f"pw{k}", t0, 1.4, f'    <div id="p" style="position:absolute; left:30px; right:30px; top:{260 - size // 2}px; text-align:center; font-weight:800; font-size:{size}px; line-height:1; color:{SAGE_L}; -webkit-text-stroke:3px {CHAR}; paint-order:stroke fill; text-shadow:0 8px 24px rgba(0,0,0,0.45); white-space:nowrap">{txt}</div>',
        '    tl.fromTo("#p", { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.22, ease: "back.out(2.4)" }, 0);\n    tl.to("#p", { opacity: 0, duration: 0.15 }, 1.25);', z=8)

# top-band extras on full-frame lines
EXTRA = {"number": {"million": gfx.chips([("million", "$1 MILLION?"), ("2", "$2 MILLION?")], top=110, size=50),
                    "proof": gfx.counter_top("200", 200, "FAMILIES HELPED", "LICENSED FIDUCIARY")},
         "401k": {"intro": gfx.chips([("licensed", "LICENSED FIDUCIARY")], ("three", "3 THINGS TO CHECK"), top=150, size=50)}}
for lid, b in EXTRA.get(RK, {}).items():
    a, e = L[lid]["start"], L[lid]["end"]
    body, js, css = b(lambda w, lid=lid, a=a: word_t(lid, w) - a, e - a)
    add(f"x_{lid}", a, e - a, body, js, css, z=8)

# cards on cut-out lines
for lid, b in CARDS[RK].items():
    a, e = L[lid]["start"], L[lid]["end"]
    body, js, css = b(lambda w, lid=lid, a=a: word_t(lid, w) - a, e - a)
    js = '    tl.fromTo("#root", { opacity: 0 }, { opacity: 1, duration: 0.12 }, 0);\n' + js
    add(f"c_{lid}", a, e - a, body, js, css, z=6)

# disclaimers (small, very top)
for k, (l0, l1, txt) in enumerate(R["disc"]):
    a = L[l0]["start"]; b = L[l1]["end"]
    add(f"disc{k}", a, b - a, f'    <div style="position:absolute; left:100px; right:100px; top:70px; text-align:center"><span class="disc" id="d">{txt}</span></div>',
        '    tl.fromTo("#d", { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0);', z=9)

# CTA: COMMENT / PLAN bold in glass, top half, over the cut-out set
a, e = L["cta"]["start"], TOTAL
add("cta", a, e - a, f'''    <div id="card" class="glass" style="position:absolute; left:90px; right:90px; top:170px; padding:42px 40px 40px; text-align:center">
      <div style="font-weight:600; font-size:32px; letter-spacing:0.16em; color:{SAGE_L}">{R["ask"]}</div>
      <div style="font-weight:800; font-size:96px; line-height:1; margin-top:22px">COMMENT</div>
      <div style="font-weight:800; font-size:220px; line-height:0.95; color:{SAGE_L}; -webkit-text-stroke:3px {CHAR}; paint-order:stroke fill">PLAN</div>
      <div style="font-weight:400; font-size:36px; margin-top:18px">for my free retirement quiz</div>
      <div style="font-weight:600; font-size:34px; margin-top:6px; color:{SAGE_L}">hello.financekeem.com</div>
    </div>
    <div style="position:absolute; left:110px; right:110px; top:880px; text-align:center"><span class="disc" id="cd">For educational purposes only. Not investment, tax or legal advice.</span></div>''',
    '    tl.fromTo("#card", { opacity: 0, scale: 0.9, y: 30 }, { opacity: 1, scale: 1, y: 0, duration: 0.35, ease: "back.out(1.7)" }, 0);\n    tl.fromTo("#cd", { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.3);', z=9)

hosts = "\n".join(f'      <div id="{c}" data-composition-id="{c}" data-composition-src="compositions/{c}.html" data-start="{s:.3f}" data-duration="{dd:.3f}" '
                  f'data-track-index="{5 + i}" data-width="{WD}" data-height="{HT}" style="z-index:{z}"></div>' for i, (c, s, dd, z) in enumerate(SCENES))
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
      <video id="base" class="clip" src="assets/base.mp4" data-start="0" data-duration="{TOTAL}" data-track-index="0" muted playsinline style="position:absolute; left:0; top:0; width:{WD}px; height:{HT}px; object-fit:cover; transform-origin:50% 62%; z-index:1"></video>
{hosts}
    </div>
    <script>
      const tl = gsap.timeline({{ paused: true }});
{chr(10).join("      " + j for j in cam)}
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
""")
print(f"{RK}: {TOTAL}s, {len(items)} captions, {len(SCENES)} scenes")
