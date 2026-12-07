"""Vacation-referral reel ("Anywhere in the world, on me"): Hakeem on camera + vacation b-roll on every travel line +
Authority b-roll on every who-he-is line. Each clip once, cut on his words, one caption layer, glass pin tags for the
two trips (his real text-message screenshots stay visible), end card on the beach. No music; natural clip audio low.
Run: build_aroll.py -> prep_inserts.py -> this.
"""
import os, re, sys

E = os.path.dirname(os.path.abspath(__file__)); HF = os.path.join(E, "hf"); sys.path.insert(0, E)
from plan import PIC, PUNCH, CAP_SHIFT, W as words, st, en, wt, END0, TOTAL

WD, HT = 1080, 1920
SAGE, SAGE_L, CHAR, WHITE, PLAT = "#5CA581", "#5CA581", "#20252D", "#FFFFFF", "#C1C4C8"
FONT = "'Outfit', sans-serif"
BASE_CSS = f"""
    #root {{ position: absolute; inset: 0; font-family: {FONT}; color: {WHITE}; }}
    .glass {{ background: linear-gradient(140deg, rgba(92,165,129,0.9), rgba(32,37,45,0.94)); border: 2px solid rgba(255,255,255,0.36);
              backdrop-filter: blur(20px); border-radius: 30px; box-shadow: 0 18px 44px rgba(0,0,0,0.35); }}
    .box {{ display: inline-block; background: {CHAR}; color: {WHITE}; border-radius: 22px; box-shadow: 0 10px 30px rgba(0,0,0,0.3); }}
    .hl {{ color: {SAGE_L}; }}
"""
PIN = '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" style="vertical-align:-6px"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>'
PLANE = '<svg width="38" height="38" viewBox="0 0 24 24" fill="currentColor" style="vertical-align:-8px"><path d="M21 15.5v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V8.5l-8 5v2l8-2.5V18l-2 1.5V21l3.5-1 3.5 1v-1.5L13 18v-5z"/></svg>'


def scene(cid, body, js, css=""):
    return f"""<template>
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
"""


SCENES = []


def add(cid, start, dur, body, js, css="", z=6, kind="graphics", lane=1):
    with open(os.path.join(HF, "compositions", f"{cid}.html"), "w") as f:
        f.write(scene(cid, body, js, css))
    SCENES.append((cid, round(start, 3), round(dur, 3), kind, z, lane))


def fin(sel, t, d=0.35, y=20):
    return f'    tl.fromTo("{sel}", {{ opacity: 0, y: {y} }}, {{ opacity: 1, y: 0, duration: {d}, ease: "power3.out", immediateRender: false }}, {max(t, 0):.2f});'


for old in os.listdir(os.path.join(HF, "compositions")):
    os.remove(os.path.join(HF, "compositions", old))

# hook title over the takeoff shot (sky): plane + "Anywhere in the world. On me."
k = [p for p in PIC if p[1] == "IMG_2885"][0]
add("title", k[2], k[3] - k[2], f'    <div style="position:absolute; left:100px; right:180px; top:330px; text-align:center"><div class="box" id="tt" style="padding:14px 28px; font-weight:600; font-size:50px; line-height:1.15">{PLANE} Anywhere in the world.<br><span class="hl">On me.</span></div></div>',
    '    tl.fromTo("#tt", { opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(2)" }, 0.02);')

# proof chip on the stage shot
k = [p for p in PIC if p[1] == "IMG_0635"][0]
add("chip", k[2], k[3] - k[2], '    <div style="position:absolute; left:100px; top:320px"><div class="box" id="ch" style="padding:12px 22px; font-size:32px">Finance Keem &middot; <span class="hl">licensed fiduciary</span></div></div>',
    fin("#ch", 0.1, 0.3, 12))

# glass pin tags for the two trips, above his head (his own text-message screenshots stay on screen below)
a, b = st("sent"), wt("sent", "all")
add("trips", a, b - a, f'''    <div style="position:absolute; left:100px; right:180px; top:300px; display:flex; flex-direction:column; align-items:flex-start; gap:16px">
      <div class="glass" id="p1" style="padding:14px 26px; font-weight:600; font-size:44px">{PIN} Santorini, Greece</div>
      <div class="glass" id="p2" style="padding:14px 26px; font-weight:600; font-size:44px">{PIN} Hawaii</div></div>''',
    "\n".join([fin("#p1", wt("sent", "santorini") - a, 0.35, 30), fin("#p2", wt("sent", "hawaii") - a, 0.35, 30)]))

# end card on the beach photo: logo + glass CTA in the sky, clear of him
a = END0
end_css = f"""
    .logo {{ position: absolute; left: 330px; right: 360px; top: 250px; padding: 12px 18px; border-radius: 26px; background: rgba(246,247,249,0.97); }}
    .logo img {{ display: block; width: 100%; }}
    .cta {{ position: absolute; left: 230px; right: 230px; top: 370px; padding: 20px 26px; text-align: center; }}
    .q {{ font-weight: 500; font-size: 34px; }}
    .c2 {{ font-weight: 700; font-size: 66px; margin: 2px 0; }}
    .c3 {{ font-weight: 400; font-size: 30px; }}
    .url {{ font-weight: 600; font-size: 30px; color: {SAGE_L}; margin-top: 2px; }}
    .disc {{ font-weight: 300; font-size: 28px; line-height: 1.25; color: rgba(255,255,255,0.88); margin-top: 10px; }}"""
add("endcard", a, TOTAL - a, f'''    <div class="logo" id="lg"><img src="assets/logo.png" alt="FK Management by Finance Keem"></div>
    <div class="cta glass" id="cta"><div class="q">Know someone retiring?</div><div class="c2" id="kw">Comment <span class="hl">PLAN</span></div>
      <div class="c3">for my free retirement quiz</div><div class="url">hello.financekeem.com</div>
      <div class="disc">Not investment advice. Referral rewards subject to terms and applicable rules.</div></div>''',
    "\n".join([fin("#lg", 0.2, 0.4, -20), fin("#cta", 0.45, 0.45, 30),
               '    tl.fromTo("#kw", { scale: 1 }, { scale: 1.07, duration: 0.3, yoyo: true, repeat: 3, ease: "sine.inOut", immediateRender: false }, 1.2);']), end_css, z=8)

# captions: one layer, no bounce
toks = []
for w in words:
    t = w["text"]
    if toks and re.match(r"^[,.%&]", t) and toks[-1]["label"] == w["label"]:
        toks[-1] = dict(toks[-1], text=toks[-1]["text"] + t, end=w["end"])
    else:
        toks.append(dict(w))
KEY = re.compile(r"^(anywhere|world|dime|serious|celebrated|santorini|greece|hawaii|secret|vacation|refer|retiring|simple|celebrated|advisor|business)$", re.I)
groups, cur = [], []
for w in toks:
    cur.append(w)
    if len(cur) >= 3 or w["text"][-1] in ",.?!":
        groups.append(cur); cur = []
if cur: groups.append(cur)
items = []
for i, g in enumerate(groups):
    s0 = g[0]["start"]; nxt = groups[i + 1][0]["start"] if i + 1 < len(groups) else g[-1]["end"] + 0.3
    e0 = min(nxt, g[-1]["end"] + 0.4, END0)
    done, parts = False, []
    for w in g:
        if not done and KEY.match(re.sub(r"[,.?!]+$", "", w["text"])): parts.append(f"<i>{w['text']}</i>"); done = True
        else: parts.append(w["text"])
    items.append((s0, e0 - s0, " ".join(parts)))
shifts = []
for t0, t1, dy in CAP_SHIFT:
    shifts += [f'    tl.set("#cw", {{ y: {dy} }}, {t0:.3f});', f'    tl.set("#cw", {{ y: 0 }}, {t1:.3f});']
k = [p for p in PIC if p[1] == "IMG_1734"][0]
shifts += [f'    tl.set("#cw", {{ x: 170 }}, {k[2]:.3f});', f'    tl.set("#cw", {{ x: 0 }}, {k[3]:.3f});']   # he stands left: captions to the right
cap_css = f"""    .cap {{ position: absolute; left: 140px; right: 140px; bottom: 700px; text-align: center; }}
    .cap span {{ display: inline-block; padding: 12px 26px; border-radius: 22px; background: {CHAR}; color: {WHITE}; font-weight: 600; font-size: 52px; line-height: 1.12; }}
    .cap i {{ font-style: normal; color: {SAGE}; }}"""
add("captions", 0, END0, '    <div id="cw" style="position:absolute; inset:0">\n' + "\n".join(
    f'    <div class="cap clip" id="cap{i}" data-start="{s0:.3f}" data-duration="{d:.3f}" data-track-index="0"><span>{t}</span></div>' for i, (s0, d, t) in enumerate(items)) + "\n    </div>",
    "\n".join(shifts) + "\n" + "\n".join(f'    tl.fromTo("#cap{i}", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.06 }}, {s0:.3f});' for i, (s0, d, t) in enumerate(items)),
    cap_css, z=7, kind="captions", lane=2)

# root
media, sets = [], []
style = f"position:absolute; left:0; top:0; width:{WD}px; height:{HT}px; object-fit:cover"
media.append(f'      <video id="aroll" class="clip" src="assets/aroll.mp4" data-start="0" data-duration="{END0}" data-track-index="0" muted playsinline style="{style}; z-index:1; transform-origin:50% 75%"></video>')
for i, (kind, key, a, b, ms, vol) in enumerate(PIC):
    if kind == "clip":
        audio = f'data-has-audio="true" data-volume="{vol}"' if vol else "muted"
        media.append(f'      <video id="v{i}" class="clip" src="assets/ins{i:02d}.mp4" data-start="{a:.3f}" data-duration="{b - a:.3f}" data-track-index="1" {audio} playsinline style="{style}; z-index:2; transform-origin:50% 40%"></video>')
        if b - a > 3.4:
            sets.append(f'      tl.set("#v{i}", {{ scale: 1.0 }}, {a:.3f});\n      tl.set("#v{i}", {{ scale: 1.14 }}, {a + (b - a) / 2:.3f});')
    elif kind in ("photo", "end"):
        media.append(f'      <img id="v{i}" class="clip" src="assets/ins{i:02d}.jpg" data-start="{a:.3f}" data-duration="{b - a:.3f}" data-track-index="{1 if kind == "photo" else 3}" alt="" style="{style}; z-index:2; transform-origin:50% 30%">')
        if kind == "photo":
            sets.append(f'      tl.fromTo("#v{i}", {{ scale: 1.0 }}, {{ scale: 1.08, duration: {b - a:.3f}, ease: "none" }}, {a:.3f});')
        else:   # end card: drift down slowly so his head stays clear of the card
            sets.append(f'      tl.fromTo("#v{i}", {{ scale: 1.15, y: 70 }}, {{ scale: 1.18, y: 80, duration: {b - a:.3f}, ease: "none" }}, {a:.3f});')
for t, s in PUNCH:
    sets.append(f'      tl.set("#aroll", {{ scale: {s} }}, {t:.3f});')
hosts = "\n".join(f'      <div id="{c}" data-composition-id="{c}" data-composition-src="compositions/{c}.html" data-start="{s:.3f}" data-duration="{d:.3f}" '
                  f'data-track-index="{lane}" data-track-kind="{k}" data-width="{WD}" data-height="{HT}" style="z-index:{z}"></div>' for c, s, d, k, z, lane in SCENES)
with open(os.path.join(HF, "index.html"), "w") as f:
    f.write(f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width={WD}, height={HT}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ width: {WD}px; height: {HT}px; overflow: hidden; background: {CHAR}; }}
      #root {{ position: relative; width: 100%; height: 100%; font-family: {FONT}; background: {CHAR}; overflow: hidden; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{TOTAL}" data-width="{WD}" data-height="{HT}">
{chr(10).join(media)}
      <audio id="vo" class="clip" src="assets/vo.m4a" data-start="0" data-duration="{TOTAL}" data-track-index="5" data-volume="1"></audio>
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
print(f"{len(SCENES)} scenes, {len(items)} captions, total {TOTAL}s")
