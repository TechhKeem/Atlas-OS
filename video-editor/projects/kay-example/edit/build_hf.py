"""Kay Example: a friend demo of the edit system (not FK brand). Hakeem's brief: red, elegant high-contrast serif
(like "Amored"; free match Playfair Display) — NOT cursive; confetti on "Congratulations"; captions at 60 % down; big numbers that spin around her when she starts a new step; captions.
Look: Pacifico (script, legible) in red #D7192A with a white outline; captions red on white pills; each step number
orbits behind her (cutout layered over it) then settles as a badge beside the step title in the top band.
Run: plan.py -> build_aroll.py -> remove-background per orbit -> this -> hyperframes render --sdr -> finish.sh
"""
import json, os, re

E = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(E); HF = os.path.join(E, "hf")
WD, HT = 1080, 1920
RED, DARK, WHITE = "#D7192A", "#7A0C14", "#FFFFFF"
cuts = json.load(open(os.path.join(R, "work", "cuts.json")))
TOTAL = round(cuts[-1]["start"] + cuts[-1]["src_out"] - cuts[-1]["src_in"], 3)
W = json.load(open(os.path.join(R, "work", "words.json")))
ORB = json.load(open(os.path.join(R, "work", "orbits.json")))


def norm(t): return re.sub(r"[^\w%']", "", t).lower()
def wt(word, n=0, after=0.0): return [w for w in W if norm(w["text"]) == word and w["start"] >= after][n]["start"]


FONT = "'Playfair Display', Georgia, serif"
FACE = " ".join(f"@font-face {{ font-family: 'Playfair Display'; font-weight: {w}; src: url('assets/fonts/playfair-display-latin-{w}-normal.woff2') format('woff2'); }}" for w in (600, 700, 900))
INK = f"color: {RED}; font-weight: 700; -webkit-text-stroke: 10px {WHITE}; paint-order: stroke fill; text-shadow: 0 10px 28px rgba(0,0,0,0.35);"
BASE = f"    {FACE}\n    #root {{ position: absolute; inset: 0; font-family: {FONT}; }}\n    .ink {{ {INK} }}"
SCENES = []
for f in os.listdir(os.path.join(HF, "compositions")): os.remove(os.path.join(HF, "compositions", f))


def add(cid, a, b, body, js, css="", z=5, kind="graphics"):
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
{chr(10).join(js)}
    window.__timelines["{cid}"] = tl;
  </script>
</template>
""")
    SCENES.append((cid, round(a, 3), round(b - a, 3), kind, z))


def fin(sel, t, d=0.35):
    return f'    tl.fromTo("{sel}", {{ opacity: 0, scale: 0.85, y: -16 }}, {{ opacity: 1, scale: 1, y: 0, duration: {d}, ease: "back.out(1.8)", immediateRender: false }}, {max(t, 0):.2f});'


# ---------- top band: hook, step titles, closer ----------
STEPS = ["Confirm it's active", "Check your beneficiaries", "Tell somebody", "Set up autopay"]
nums = [o["t"] for o in ORB]
bands = [(0.05, nums[0] - 0.05, "Just got approved?", "Do these 4 things")]
ends = nums[1:] + [wt("listen") - 0.05]
for k, (a, b) in enumerate(zip(nums, ends)):
    bands.append((a + ORB[k]["len"] - 0.05, b - 0.05, None, STEPS[k]))
bands.append((wt("save") - 0.1, TOTAL, "Save this", "& send it to someone"))
for k, (a, b, l1, l2) in enumerate(bands):
    body = f'''    <div id="t" style="position:absolute; left:60px; right:60px; top:{70 if l1 else 120}px; text-align:center">
      {f'<div class="ink" style="font-size:64px; line-height:1.15">{l1}</div>' if l1 else ''}
      <div class="ink" style="font-size:{76 if len(l2) < 20 else 64}px; line-height:1.2">{l2}</div></div>'''
    if l1 is None:   # step title: the step number zooms in large and bold, title under it
        body = body.replace('top:120px', 'top:240px')
        body += f'\n    <div class="ink" id="bd" style="position:absolute; left:60px; right:60px; top:-40px; text-align:center; font-size:250px; font-weight:900; line-height:1.1; transform-origin:50% 60%">{k}</div>'
    add(f"band{k}", a, b, body, [fin("#t", 0.15), ('    tl.fromTo("#bd", { opacity: 0, scale: 0.15 }, { opacity: 1, scale: 1.18, duration: 0.35, ease: "power3.out", immediateRender: false }, 0.0);\n    tl.to("#bd", { scale: 1, duration: 0.25, ease: "power2.inOut" }, 0.35);') if l1 is None else "", f'    tl.to("#root", {{ opacity: 0, duration: 0.15 }}, {b - a - 0.15:.2f});'], z=6)


# ---------- confetti on "Congratulations" ----------
import random
rnd = random.Random(7)
a = wt("congratulations") - 0.05
cols = [RED, WHITE, "#F2C14E", "#FF8FA3", DARK]
bits, js = [], []
for i in range(130):
    x0 = rnd.uniform(40, 1040); w = rnd.uniform(20, 36); h = w * rnd.uniform(0.4, 1.6)
    bits.append(f'    <div class="cf" id="c{i}" style="left:{x0:.0f}px; width:{w:.0f}px; height:{h:.0f}px; background:{rnd.choice(cols)}; border-radius:{rnd.choice([2, 50])}%"></div>')
    d = rnd.uniform(1.6, 2.4); dl = rnd.uniform(0, 0.35)
    js.append(f'    tl.fromTo("#c{i}", {{ y: {rnd.uniform(-260, -40):.0f}, x: 0, rotation: 0, opacity: 1 }}, {{ y: {rnd.uniform(1500, 2000):.0f}, x: {rnd.uniform(-160, 160):.0f}, rotation: {rnd.uniform(-720, 720):.0f}, duration: {d:.2f}, ease: "power1.in", immediateRender: false }}, {dl:.2f});')
add("confetti", a, a + 2.8, "\n".join(bits), js, "    .cf { position: absolute; top: 0; opacity: 0; }", z=8)

# ---------- the spinning numbers (behind her; her cutout sits on top) ----------
CX, CY, RX, RY = 540, 700, 430, 450      # tall ellipse: far side passes behind her head, near side in front of her chest
for k, o in enumerate(ORB):
    n = k + 1
    for layer, z, show in (("b", 3, "Math.sin(th) < 0"), ("f", 5, "Math.sin(th) >= 0")):
        copies = "\n".join(f'    <div class="ink n" id="n{j}" style="font-size:{340 if j == 0 else 230}px; font-weight:900">{n}</div>' for j in range(3))
        add(f"orbit{k}{layer}", o["t"], o["t"] + o["len"], copies, [
            '    const N = [0, 1, 2].map(j => document.querySelector("#n" + j));',
            '    const st = { a: -Math.PI / 2, s: 0 };',
            f'    function place() {{ N.forEach((el, j) => {{ const th = st.a + j * 2 * Math.PI / 3; const depth = (Math.sin(th) + 1) / 2;'
            f' el.style.transform = `translate(${{{CX} + {RX} * Math.cos(th)}}px, ${{{CY} + {RY} * Math.sin(th)}}px) translate(-50%, -50%) scale(${{st.s * (0.72 + 0.4 * depth)}})`;'
            f' el.style.opacity = (st.s > 0.02 && ({show})) ? 1 : 0; }}); }}',
            '    place();',
            '    tl.to(st, { s: 1, duration: 0.3, ease: "back.out(2)", onUpdate: place }, 0.0);',
            '    tl.to(st, { a: 1.5 * Math.PI, duration: 1.75, ease: "power2.inOut", onUpdate: place }, 0.15);',
            f'    tl.to(st, {{ s: 0, duration: 0.3, ease: "power2.in", onUpdate: place }}, {o["len"] - 0.35:.2f});'],
            "    .n { position: absolute; left: 0; top: 0; line-height: 1; opacity: 0; will-change: transform; }", z=z)

# ---------- captions: red script on white pills, below her chin ----------
toks = []
for w in W:
    t = w["text"]
    if toks and re.match(r"^[,.%]", t): toks[-1] = dict(toks[-1], text=toks[-1]["text"] + t, end=w["end"]); continue
    toks.append(dict(w))
KEY = re.compile(r"^(approved|life|insurance|four|active|effective|payment|beneficiaries|beneficiary|correctly|100%|backup|somebody|documents|family|detective|grieving|automatic|payments|lapsing|protects|goal|save|covered)$", re.I)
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
caps = "\n".join(f'    <div class="cap clip" id="cp{k}" data-start="{s:.3f}" data-duration="{d:.3f}" data-track-index="0"><span>{t}</span></div>' for k, (s, d, t) in enumerate(items))
add("captions", 0, TOTAL, caps, [f'    tl.fromTo("#cp{k}", {{ opacity: 0, y: 8 }}, {{ opacity: 1, y: 0, duration: 0.08 }}, {s:.3f});' for k, (s, d, t) in enumerate(items)],
    f"""    .cap {{ position: absolute; left: 90px; right: 90px; top: 1152px; text-align: center; }}
    .cap span {{ display: inline-block; padding: 8px 30px 12px; border-radius: 22px; background: {WHITE}; color: {RED}; font-weight: 700; font-size: 56px; line-height: 1.2; box-shadow: 0 10px 30px rgba(0,0,0,0.25); }}
    .cap i {{ font-style: normal; color: {WHITE}; background: {RED}; border-radius: 14px; padding: 0 12px; }}""", z=7, kind="captions")

# ---------- root ----------
pieces = [(c["start"], 1.0 if k % 2 == 0 else 1.06) for k, c in enumerate(cuts)]
def scale_at(t): return [s for a, s in pieces if a <= t + 1e-6][-1]
for o in ORB: assert not any(o["t"] < a < o["t"] + o["len"] for a, _ in pieces), "cut inside an orbit"
style = f"position:absolute; left:0; top:0; width:{WD}px; height:{HT}px; object-fit:cover; transform-origin:50% 36%"
media = [f'      <video id="aroll" class="clip" src="assets/aroll.mp4" data-start="0" data-duration="{TOTAL}" data-track-index="0" muted playsinline style="{style}; z-index:1"></video>']
media += [f'      <video id="cut{k}" class="clip" src="assets/orb_cut{k}.webm" data-start="{o["t"]:.3f}" data-duration="{o["len"]:.3f}" data-media-start="0" data-track-index="{10 + k}" muted playsinline style="{style}; z-index:4; transform:scale({scale_at(o["t"])})"></video>' for k, o in enumerate(ORB)]
sets = [f'      tl.set("#aroll", {{ scale: {s} }}, {a:.3f});' for a, s in pieces]
hosts = "\n".join(f'      <div id="{c}" data-composition-id="{c}" data-composition-src="compositions/{c}.html" data-start="{s:.3f}" data-duration="{d:.3f}" '
                  f'data-track-index="{20 + i}" data-track-kind="{k}" data-width="{WD}" data-height="{HT}" style="z-index:{z}"></div>' for i, (c, s, d, k, z) in enumerate(SCENES))
open(os.path.join(HF, "index.html"), "w").write(f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width={WD}, height={HT}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      {FACE}
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ width: {WD}px; height: {HT}px; overflow: hidden; background: #111; }}
      #root {{ position: relative; width: 100%; height: 100%; font-family: {FONT}; background: #111; overflow: hidden; }}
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
print(f"{len(SCENES)} scenes, {len(items)} captions, total {TOTAL}s, orbits at", [o["t"] for o in ORB])
