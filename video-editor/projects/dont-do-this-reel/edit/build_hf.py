"""Don't Do This — talking head (fk-edit-talking-head defaults). Reverse-psychology list of 4 steps.
Top band (above his cap): hook title, step labels, name card, CTA ("follow for more", what he says).
Captions: bold Outfit 800 caps spanning the width, sage key word, charcoal stroke + soft band, just below his chin.
Punch words on the money lines; alternate 1.0/1.08 punch-ins at cuts. Voice only, no music.
Run: plan.py -> build_aroll.py -> this -> hyperframes render --sdr -> finish.sh
"""
import json, os, re

E = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(E); HF = os.path.join(E, "hf")
WD, HT = 1080, 1920
SAGE, SAGE_L, CHAR, WHITE = "#5CA581", "#8FD6AE", "#20252D", "#FFFFFF"
cuts = json.load(open(os.path.join(R, "work", "cuts.json")))
TOTAL = round(cuts[-1]["start"] + cuts[-1]["src_out"] - cuts[-1]["src_in"], 3)
W = json.load(open(os.path.join(R, "work", "words.json")))


def norm(t): return re.sub(r"[^\w$%']", "", t).lower()
def wt(word, tag=None, n=0): return [w for w in W if norm(w["text"]) == word and (tag is None or w["tag"] == tag)][n]["start"]
def st(tag): return next(c["start"] for c in cuts if c["tag"] == tag)


FACE = "@font-face { font-family: 'Outfit'; font-weight: 800; src: url('assets/fonts/outfit-latin-800-normal.woff2') format('woff2'); }"
BASE = f"""    {FACE}
    #root {{ position: absolute; inset: 0; font-family: 'Outfit', sans-serif; color: {WHITE}; }}
    .hl {{ color: {SAGE_L}; }}
    .box {{ display: inline-block; background: {CHAR}; border-radius: 22px; box-shadow: 0 10px 30px rgba(0,0,0,0.3); }}
    .glass {{ background: linear-gradient(140deg, rgba(92,165,129,0.92), rgba(32,37,45,0.94)); border: 2px solid rgba(255,255,255,0.36); border-radius: 30px; box-shadow: 0 18px 44px rgba(0,0,0,0.35); }}"""
SCENES = []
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


def pop(sel, t=0.05, d=0.3):
    return f'    tl.fromTo("{sel}", {{ opacity: 0, y: -18, scale: 0.94 }}, {{ opacity: 1, y: 0, scale: 1, duration: {d}, ease: "back.out(1.8)", immediateRender: false }}, {t:.2f});'


# ---------- top band (above his cap, y < 400): hook, step labels, name, CTA ----------
def band(cid, a, b, html, top=150):
    add(cid, a, b, f'    <div style="position:absolute; left:70px; right:70px; top:{top}px; text-align:center">{html}</div>', [pop("#bx")])


band("hook", 0.02, st("s1") - 0.05, '<div class="box" id="bx" style="padding:14px 30px; font-weight:600; font-size:54px; line-height:1.15">4 ways to <span class="hl">NOT</span> retire peacefully</div>')
LABELS = [("s1", "1", "Don&#39;t contribute up to the match"), ("s2", "2", "Don&#39;t use tax-free accounts"),
          ("s3", "3", "Don&#39;t plan your expenses"), ("s4", "4", "Don&#39;t use a private pension account")]
ends = [st("s2"), st("s3"), st("s4"), st("close")]
for (tag, n, txt), b in zip(LABELS, ends):
    a = st(tag) if tag != "s4" else wt("don't", "s4")
    band(f"step{n}", a, b - 0.05, f'<div class="box" id="bx" style="padding:12px 28px; font-weight:600; font-size:46px; line-height:1.15"><span class="hl" style="font-weight:800">{n}</span> &middot; {txt}</div>')
band("name", st("name"), st("cta") - 0.05, '<div class="glass" id="bx" style="display:inline-block; padding:18px 34px"><div style="font-weight:800; font-size:58px">FINANCE <span class="hl">KEEM</span></div><div style="font-weight:400; font-size:30px; margin-top:6px">Licensed fiduciary &middot; 200+ families helped</div></div>', top=120)
band("cta", wt("follow", "cta") - 0.6, TOTAL, '<div class="glass" id="bx" style="display:inline-block; padding:14px 46px 18px"><div style="font-weight:800; font-size:110px; line-height:1">FOLLOW</div><div class="hl" style="font-weight:800; font-size:60px; line-height:1.1">FOR MORE</div></div>', top=110)

# ---------- punch words (under the caption line) ----------
PUNCH = [(wt("match", "s1"), "THE MATCH"), (wt("tax", "s2"), "TAX-FREE"), (wt("every", "s4"), "EVERY MONTH"), (wt("200", "name"), "200 FAMILIES")]
pw = "\n".join(f'    <div class="pw clip" id="pw{k}" data-start="{t:.3f}" data-duration="1.3" data-track-index="0">{x}</div>' for k, (t, x) in enumerate(PUNCH))
add("punch", 0, TOTAL, pw, [f'    tl.fromTo("#pw{k}", {{ opacity: 0, scale: 0.6 }}, {{ opacity: 1, scale: 1, duration: 0.22, ease: "back.out(2.4)" }}, {t:.3f});' for k, (t, _) in enumerate(PUNCH)],
    f"    .pw {{ position: absolute; left: 40px; right: 40px; top: 1370px; text-align: center; font-weight: 800; font-size: 124px; line-height: 1; color: {SAGE_L}; -webkit-text-stroke: 4px {CHAR}; paint-order: stroke fill; text-shadow: 0 8px 24px rgba(0,0,0,0.45); white-space: nowrap; }}",
    z=7, fade=False)

# ---------- captions: bold, spanning the width, below his chin ----------
toks = []
for w in W:
    t = w["text"]
    if toks and re.match(r"^[-,.%]", t): toks[-1] = dict(toks[-1], text=toks[-1]["text"] + t, end=w["end"]); continue
    toks.append(dict(w))
FIX = {"king.": "Keem.", "scheme,": "Keem,", "finding": "Finance", "out,": "out,"}
for k, w in enumerate(toks):
    low = w["text"].lower()
    if low in FIX: w["text"] = FIX[low]
    if low == "roll" and k + 1 < len(toks) and toks[k + 1]["text"].lower().startswith("out"): w["text"] = "run"
    if low == "a" and k + 1 < len(toks) and toks[k + 1]["text"].lower().startswith("scheme"): w["text"] = ""
toks = [w for w in toks if w["text"]]
KEY = re.compile(r"^(peacefully|this|retirement|match|tax-free|accounts|expenses|years|big|private|pension|month|stress-free|four|steps|keem|200|families|seven|follow|more|don't)$", re.I)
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
        if not done and KEY.match(bare): parts.append(f'<span class="hl">{w["text"]}</span>'); done = True
        else: parts.append(w["text"])
    items.append((s0, min(nxt, g[-1]["end"] + 0.45, TOTAL) - s0, " ".join(parts)))
caps = "\n".join(f'    <div class="cap clip" id="cp{k}" data-start="{s:.3f}" data-duration="{d:.3f}" data-track-index="1"><div class="ln">{t}</div></div>' for k, (s, d, t) in enumerate(items))
fit = """    document.querySelectorAll(".ln").forEach(el => { let s = 96; el.style.fontSize = s + "px"; while (el.scrollWidth > 940 && s > 40) { s -= 2; el.style.fontSize = s + "px"; } });"""
add("captions", 0, TOTAL, '    <div class="band"></div>\n' + caps, [fit] + [f'    tl.fromTo("#cp{k}", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.05 }}, {s:.3f});' for k, (s, d, t) in enumerate(items)],
    f"""    .band {{ position: absolute; left: 0; right: 0; top: 1190px; height: 330px; background: linear-gradient(to bottom, rgba(32,37,45,0) 0%, rgba(32,37,45,0.45) 35%, rgba(32,37,45,0.45) 70%, rgba(32,37,45,0) 100%); }}
    .cap {{ position: absolute; left: 70px; right: 70px; top: 1235px; text-align: center; }}
    .ln {{ display: inline-block; font-weight: 800; line-height: 1.05; text-transform: uppercase; white-space: nowrap; -webkit-text-stroke: 3px {CHAR}; paint-order: stroke fill; text-shadow: 0 6px 22px rgba(0,0,0,0.5); }}""",
    z=6, kind="captions", fade=False)

# ---------- root ----------
sets = [f'      tl.set("#aroll", {{ scale: {1.0 if k % 2 == 0 else 1.08} }}, {c["start"]:.3f});' for k, c in enumerate(cuts)]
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
      <video id="aroll" class="clip" src="assets/aroll.mp4" data-start="0" data-duration="{TOTAL}" data-track-index="0" muted playsinline style="position:absolute; left:0; top:0; width:{WD}px; height:{HT}px; object-fit:cover; z-index:1; transform-origin:50% 35%"></video>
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
print(f"{len(SCENES)} scenes, {len(items)} captions, {len(PUNCH)} punch words, total {TOTAL}s")
