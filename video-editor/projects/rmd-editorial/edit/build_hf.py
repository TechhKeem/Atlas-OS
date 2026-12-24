"""RMD reel in the editorial style (2026-12-24). Hakeem's kitchen recording (Raw Footage "RMDs.mp4", 34 s -> 24.5 s).
Editorial look (approved sample: projects/editorial-sample): huge stacked Outfit 800 caps squeezed to 78 %, white with one
light-sage word, staggered lines, section kicker + sage rule, spoken sentence as a small line under the headline,
charcoal fade over the ceiling. His framing leaves the ceiling free, so no shift. Captions fix: "You require" ->
"Your required", "as just one more sign" -> "it's just one more sign".
"""
import json, os, shutil
E = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(E); W_ = os.path.join(R, "work"); HF = os.path.join(E, "hf")
MAP = json.load(open(os.path.join(W_, "map.json"))); TOTAL = MAP["total"]; PIECES = MAP["pieces"]
WORDS = [w for w in json.load(open(os.path.join(W_, "words.json")))["words"] if w["type"] == "word"]
WD, HT = 1080, 1920
SAGE, CHAR = "#8FD6AE", "#20252D"
for d in ("compositions", "assets/fonts"): os.makedirs(os.path.join(HF, d), exist_ok=True)
for f in os.listdir(os.path.join(HF, "compositions")): os.remove(os.path.join(HF, "compositions", f))
FONTS = os.path.join(R, "..", "..", "tools", "fonts")
for f in os.listdir(FONTS):
    if f.endswith(".woff2"): shutil.copy(os.path.join(FONTS, f), os.path.join(HF, "assets", "fonts"))
shutil.copy(os.path.join(W_, "main.mp4"), os.path.join(HF, "assets", "main.mp4"))
os.system(f'ffmpeg -v error -y -i "{W_}/vo.wav" -c:a aac -b:a 192k "{HF}/assets/vo.m4a"')


def after(word, t):
    return min(w["start"] for w in WORDS if w["text"].strip(",.").lower() == word and w["start"] >= t)


def at(word, n=0):
    """start of the n-th occurrence of word"""
    hits = [w for w in WORDS if w["text"].strip(",.").lower() == word]
    return hits[n]["start"]


FACES = "".join(f"@font-face {{ font-family: 'Outfit'; font-weight: {w}; src: url('assets/fonts/outfit-latin-{w}-normal.woff2') format('woff2'); }}\n"
                for w in (400, 800) if os.path.exists(os.path.join(FONTS, f"outfit-latin-{w}-normal.woff2")))
CSS = f"""    {FACES}
    #root {{ position: absolute; inset: 0; font-family: 'Outfit', sans-serif; color: #FFFFFF; }}
    .shade {{ position: absolute; left: 0; right: 0; top: 0; height: 960px; background: linear-gradient(180deg, rgba(32,37,45,.85) 0%, rgba(32,37,45,.66) 58%, rgba(32,37,45,0) 100%); }}
    .kick {{ position: absolute; left: 70px; top: 120px; font-weight: 800; font-size: 28px; letter-spacing: .22em; }}
    .kick b {{ color: {SAGE}; }}
    .rule {{ position: absolute; left: 70px; top: 166px; width: 120px; height: 5px; background: {SAGE}; transform-origin: left; }}
    .hed {{ position: absolute; left: 60px; top: 195px; width: 1400px; transform: scaleX(.78); transform-origin: left top; }}
    .ln {{ overflow: hidden; height: 1.0em; line-height: .98; font-weight: 800; letter-spacing: -.02em; text-transform: uppercase; white-space: nowrap; }}
    .ln span {{ display: inline-block; }}
    .s {{ color: {SAGE}; }}
    .sub {{ position: absolute; left: 70px; width: 860px; font-weight: 400; font-size: 38px; line-height: 1.2; }}
"""
SCENES = []


def scene(cid, start, end, kicker, heds, subs):
    """heds: list of (t_on, [(indent_px, html)], size_px); subs: list of (t_on, text). Times absolute."""
    d = end - start; body, js = [], []
    body.append('<div class="shade"></div>')
    body.append(f'<div class="kick" id="k">{kicker}</div><div class="rule" id="r"></div>')
    js.append('tl.fromTo("#k", { opacity: 0, x: -20 }, { opacity: 1, x: 0, duration: 0.3, ease: "power3.out" }, 0);')
    js.append('tl.fromTo("#r", { scaleX: 0 }, { scaleX: 1, duration: 0.4, ease: "power3.out" }, 0.05);')
    for h, (t0, lines, size) in enumerate(heds):
        t1 = heds[h + 1][0] - start if h + 1 < len(heds) else d
        rows = "".join(f'<div class="ln" style="font-size:{size}px; padding-left:{ind}px"><span>{txt}</span></div>' for ind, txt in lines)
        body.append(f'<div class="hed" id="h{h}">{rows}</div>')
        js.append(f'tl.set("#h{h}", {{ opacity: 1 }}, 0);')
        for i in range(len(lines)):
            if cid == 'p1' and h == 0: continue  # frame-0 title: fully on screen at frame 0
            js.append(f'tl.fromTo("#h{h} .ln:nth-child({i+1}) span", {{ yPercent: 105 }}, {{ yPercent: 0, duration: 0.34, ease: "power3.out" }}, {max(0, t0 - start) + 0.07 * i:.3f});')
        if h + 1 < len(heds):
            js.append(f'tl.to("#h{h} .ln span", {{ yPercent: -105, duration: 0.22, ease: "power2.in" }}, {t1 - 0.2:.3f});')
    sub_top = max(195 + int(sz * 0.98 * len(ls)) + 26 for _, ls, sz in heds)
    for i, (t0, txt) in enumerate(subs):
        t1 = (subs[i + 1][0] if i + 1 < len(subs) else end) - start
        body.append(f'<div class="sub" id="s{i}" style="top:{sub_top}px; opacity:0">{txt}</div>')
        js.append(f'tl.fromTo("#s{i}", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.08 }}, {max(0, t0 - start):.3f});')
        if i + 1 < len(subs): js.append(f'tl.set("#s{i}", {{ opacity: 0 }}, {t1:.3f});')
    open(os.path.join(HF, "compositions", f"{cid}.html"), "w").write(f"""<template>
  <style>
{CSS}
  </style>
  <div id="root" data-composition-id="{cid}" data-width="{WD}" data-height="{HT}">
    {''.join(body)}
  </div>
  <script>
    document.querySelectorAll(".hed").forEach(h => {{ const rows = [...h.querySelectorAll(".ln")]; let f = parseFloat(rows[0].style.fontSize);
      const wide = () => Math.max(...rows.map(r => (r.querySelector("span").offsetWidth + parseFloat(r.style.paddingLeft)) * 0.78));
      while (wide() > 950 && f > 80) {{ f -= 4; rows.forEach(r => r.style.fontSize = f + "px"); }} }});
    const tl = gsap.timeline({{ paused: true }});
    {chr(10).join('    ' + j for j in js)}
    window.__timelines["{cid}"] = tl;
  </script>
</template>
""")
    SCENES.append((cid, round(start, 3), round(end - start, 3)))


p = PIECES
scene("p1", 0, p[1][0], "01 · <b>THE DEADLINE</b>",
      [(0.0, [(0, "Approaching"), (70, '<span class="s">73</span>?')], 150),
       (at("december") - 0.05, [(0, "Deadline:"), (70, 'Dec <span class="s">31</span>.')], 150)],
      [(0.0, "If you&rsquo;re approaching 73, you may have a deadline on your hands&hellip;"), (at("december"), "&hellip;December 31st.")])
scene("p2", p[1][0], p[2][0], "02 · <b>RMDs</b>",
      [(p[1][0], [(0, "Required minimum"), (70, '<span class="s">distributions</span>.')], 130)],
      [(p[1][0], "Your required minimum distributions.")])
scene("p3", p[2][0], p[3][0], "03 · <b>THE PENALTY</b>",
      [(p[2][0], [(0, "Miss it?"), (70, 'Up to <span class="s">25%</span>.')], 150)],
      [(p[2][0], "Miss it, and the penalty can be steep."), (at("can") + 0.3, "IRS penalty: up to 25% of the amount you didn&rsquo;t take.")])
scene("p4", p[3][0], p[4][0], "04 · <b>THE TAX BILL</b>",
      [(p[3][0], [(0, "Take it"), (70, 'the <span class="s">wrong</span> way&hellip;')], 150),
       (at("pay") - 0.05, [(0, "Pay more"), (70, 'in <span class="s">taxes</span>.')], 150)],
      [(p[3][0], "Take it the wrong way&hellip;"), (at("pay"), "&hellip;and you could pay more in taxes than you need to.")])
scene("p5", p[4][0], p[5][0], "05 · <b>THE FIX</b>",
      [(p[4][0], [(0, 'A <span class="s">plan</span>.'), (70, "Not just a balance.")], 140)],
      [(p[4][0], "It&rsquo;s just one more sign&hellip;"), (after("your", p[4][0]), "&hellip;your money needs a plan, not just a balance.")])
scene("p6", p[5][0], TOTAL, "06 · <b>YOUR NEXT STEP</b>",
      [(p[5][0], [(0, "Comment"), (70, '<span class="s">Plan</span>.')], 160)],
      [(p[5][0], "Comment PLAN for my free retirement quiz."), (at("it", 2) if len([w for w in WORDS if w["text"].strip(",.").lower()=="it"])>2 else p[5][0]+3.5, "2 minutes. Know exactly where you stand.")])

# camera: open zoom 1.0 -> 1.08 + riser; reflective push over the penalty + tax lines, snap out on "just one more sign";
# hard cuts 1.15 / 1.0 through the fix + CTA (no gradual zooms)
pj = ['tl.set("#main", { scale: 1.0, transformOrigin: "50% 40%" }, 0);',
      'tl.to("#main", { scale: 1.08, duration: 3.0, ease: "sine.inOut" }, 0);',
      'tl.set("#main", { scale: 1.0 }, %.3f);' % p[1][0],
      'tl.set("#main", { scale: 1.08 }, %.3f);' % p[2][0]]
a, b = p[3][0], p[4][0]
pj.append('tl.fromTo("#main", { scale: 1.0 }, { scale: 1.12, duration: %.2f, ease: "none" }, %.3f);' % (b - a, a))
pj.append('tl.to("#main", { scale: 1.0, duration: 0.22, ease: "power4.out" }, %.3f);' % b)
for i, t in enumerate([after("your", p[4][0]), p[5][0], at("send"), at("takes") if any(w["text"].lower().startswith("takes") for w in WORDS) else p[5][0] + 3.6]):
    pj.append('tl.set("#main", { scale: %s }, %.3f);' % ("1.15" if i % 2 == 0 else "1.0", t))
hosts = "\n".join(f'      <div id="{c}" data-composition-id="{c}" data-composition-src="compositions/{c}.html" data-start="{s:.3f}" data-duration="{d:.3f}" '
                  f'data-track-index="{3 + i}" data-track-kind="graphics" data-width="{WD}" data-height="{HT}" style="z-index:6"></div>' for i, (c, s, d) in enumerate(SCENES))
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
      #root {{ position: relative; width: 100%; height: 100%; font-family: 'Outfit', sans-serif; overflow: hidden; }}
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
      {chr(10).join('      ' + j for j in pj)}
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
""")
print(TOTAL, SCENES)
