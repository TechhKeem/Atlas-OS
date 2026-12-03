"""SS Overlay reel (overlay + explain). Hakeem's own recording: the other creator's clip floats lower-left over his silent
reaction (0-37 s), then he explains (37-71.6 s). Rules for this one (Hakeem, 2026-12-01): bold Outfit 800 text across
the full width, never over the overlay card or his face; simple illustrations retirees relate to (Social Security
checks, a break-even race, an hourglass). Audio = the recording itself (his voice + the overlay clip), no music.
Run: this -> hyperframes render --sdr -> finish.sh
"""
import json, os, re

E = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(E); HF = os.path.join(E, "hf")
WD, HT, TOTAL = 1080, 1920, 71.6
SAGE, SAGE_L, CHAR, WHITE, BLUE = "#5CA581", "#8FD6AE", "#20252D", "#FFFFFF", "#7FA7D9"
FACE = "@font-face { font-family: 'Outfit'; font-weight: 800; src: url('assets/fonts/outfit-latin-800-normal.woff2') format('woff2'); }"
BASE = f"""    {FACE}
    #root {{ position: absolute; inset: 0; font-family: 'Outfit', sans-serif; color: {WHITE}; }}
    .hl {{ color: {SAGE_L}; }}
    .glass {{ background: linear-gradient(140deg, rgba(92,165,129,0.92), rgba(32,37,45,0.94)); border: 2px solid rgba(255,255,255,0.36); border-radius: 30px; box-shadow: 0 18px 44px rgba(0,0,0,0.35); }}
    .disc {{ font-weight: 400; font-size: 28px; line-height: 1.3; color: rgba(255,255,255,0.92); background: rgba(32,37,45,0.8); padding: 8px 16px; border-radius: 12px; display: inline-block; }}
"""
SCENES = []
for f in os.listdir(os.path.join(HF, "compositions")): os.remove(os.path.join(HF, "compositions", f))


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


# ---------- 1. full-width bold headline band (top of frame: above the beanie in both halves) ----------
# (start, end, line1, line2). Words in [brackets] go sage. Each line is auto-fit to ~960 px wide.
BEATS = [
    (0.10, 6.10, "62 OR 70?", "WHEN SHOULD [MOM] CLAIM?"),
    (6.10, 12.35, "3 CLAIMING AGES", "[62] · [67] · [70]"),
    (12.35, 15.00, "WAIT =", "[BIGGER CHECK]?"),
    (15.00, 21.80, "WAIT TO 67 =", "[5 YEARS] OF CHECKS MISSED"),
    (21.80, 26.40, "WAITING ONLY ADDS", "[+$600]/MONTH"),
    (26.40, 31.45, "$108K MISSED", "÷ [$7,200]/YEAR"),
    (31.45, 37.20, "15 YEARS", "TO BREAK EVEN · AGE [82]"),
    (37.20, 43.65, "THIS IS LEGIT.", "[PER YEAR] ISN'T THE STORY"),
    (43.65, 51.30, "IT'S WHAT YOU [MISS]", "OVER THE LONG TERM"),
    (51.30, 55.40, "BIGGER CHECK LATER", "≠ [MORE MONEY]"),
    (55.40, 62.10, "[TIME]", "IS THE REAL WONDER"),
    (62.10, 65.25, "FOLLOW FOR", "MORE [RETIREMENT] TIPS"),
    (65.25, 71.60, "COMMENT [PLAN]", "FOR MY FREE RETIREMENT QUIZ"),
]
def mark(s): return re.sub(r"\[([^\]]+)\]", r'<span class="hl">\1</span>', s)
body, js = ['    <div id="shade" style="position:absolute; left:0; right:0; top:0; height:470px; background:linear-gradient(to bottom, rgba(32,37,45,0.82) 0%, rgba(32,37,45,0.55) 55%, rgba(32,37,45,0) 100%)"></div>'], []
for k, (a, b, l1, l2) in enumerate(BEATS):
    body.append(f'    <div class="beat" id="b{k}" style="opacity:0"><div class="ln l1">{mark(l1)}</div><div class="ln l2">{mark(l2)}</div></div>')
    js += [f'    tl.fromTo("#b{k}", {{ opacity: 0, y: -18 }}, {{ opacity: 1, y: 0, duration: 0.22, ease: "power3.out", immediateRender: false }}, {a:.2f});',
           f'    tl.to("#b{k}", {{ opacity: 0, duration: 0.14 }}, {b - 0.14:.2f});']
# fit each line to 960 px wide (Outfit 800 caps), capped so short lines don't get huge
js.insert(0, """    document.querySelectorAll(".ln").forEach(el => { const max = el.classList.contains("l1") ? 104 : 74; let s = max;
      el.style.fontSize = s + "px"; while (el.scrollWidth > 960 && s > 30) { s -= 2; el.style.fontSize = s + "px"; } });""")
add("headline", 0, TOTAL, "\n".join(body), "\n".join(js), """    .beat { position: absolute; left: 60px; right: 60px; top: 84px; text-align: center; }
    .ln { font-weight: 800; line-height: 1.02; letter-spacing: -0.01em; white-space: nowrap; text-transform: uppercase;
          -webkit-text-stroke: 2px rgba(32,37,45,0.85); paint-order: stroke fill; text-shadow: 0 6px 22px rgba(0,0,0,0.45); }
    .l2 { margin-top: 10px; }""", z=6)

# ---------- 2. illustrations (second half, below his chin: y >= 1290) ----------
CHECK = lambda x, y, w, label="SOCIAL SECURITY", amt="": f'''<g transform="translate({x},{y})">
        <rect width="{w}" height="{w * 0.46:.0f}" rx="{w * 0.05:.0f}" fill="#F6F7F9" stroke="{SAGE}" stroke-width="{max(2, w // 60)}"/>
        <rect x="{w * 0.06:.0f}" y="{w * 0.07:.0f}" width="{w * 0.18:.0f}" height="{w * 0.07:.0f}" rx="3" fill="{SAGE}"/>
        <text x="{w * 0.94:.0f}" y="{w * 0.14:.0f}" text-anchor="end" font-family="Outfit" font-weight="700" font-size="{w * 0.065:.0f}" fill="{CHAR}">{label}</text>
        <text x="{w * 0.06:.0f}" y="{w * 0.33:.0f}" font-family="Outfit" font-weight="800" font-size="{w * 0.12:.0f}" fill="{CHAR}">{amt}</text>
        <line x1="{w * 0.55:.0f}" y1="{w * 0.36:.0f}" x2="{w * 0.94:.0f}" y2="{w * 0.36:.0f}" stroke="{CHAR}" stroke-width="2" opacity="0.5"/></g>'''

# 2a. one check vs a lifetime of checks (38.6 - 47.7): "per year" vs "missing out over the long term"
a, b = 38.6, 47.7
stack = "\n".join(f'      <g class="stk" style="opacity:0">{CHECK(620 + (k % 2) * 14, 1540 - k * 24, 300, label="SOCIAL SECURITY" if k == 8 else "", amt="$1,800" if k == 8 else "")}</g>' for k in range(9))
add("ill_checks", a, b - a, f'''    <svg width="{WD}" height="{HT}" viewBox="0 0 {WD} {HT}" style="position:absolute; inset:0">
      <g id="one" style="opacity:0">{CHECK(110, 1420, 340, amt="$1,800")}</g>
{stack}
    </svg>
    <div class="lbl" id="c1" style="left:90px; top:1610px; width:400px">ONE CHECK<br><span style="font-weight:400; font-size:30px">what you see per month</span></div>
    <div class="lbl" id="c2" style="left:600px; top:1700px; width:420px">ALL THE CHECKS<br><span style="font-weight:400; font-size:30px">what you collect over time</span></div>''',
    "\n".join(['    tl.fromTo("#one", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.35, ease: "back.out(1.7)" }, 0.1);',
               '    tl.fromTo("#c1", { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.3);',
               '    tl.fromTo(".stk", { opacity: 0, y: -40 }, { opacity: 1, y: 0, duration: 0.25, ease: "power2.out", stagger: 0.45 }, 5.1);',
               '    tl.fromTo("#c2", { opacity: 0 }, { opacity: 1, duration: 0.3 }, 5.3);',
               f'    tl.to("#root", {{ opacity: 0, duration: 0.2 }}, {b - a - 0.2:.2f});']),
    f"    .lbl {{ position: absolute; font-weight: 800; font-size: 40px; line-height: 1.1; text-shadow: 0 4px 16px rgba(0,0,0,0.6); }}", z=5)

# 2b. the break-even race (47.7 - 55.4): start at 62 vs wait to 67, totals meet at 82
a, b = 47.7, 55.4
X0, X1, Y0 = 120, 960, 1335
def ax(age): return X0 + (X1 - X0) * (age - 62) / (85 - 62)
race_css = f"""    .lab {{ position: absolute; font-weight: 800; font-size: 34px; white-space: nowrap; text-shadow: 0 4px 14px rgba(0,0,0,0.6); }}
    .bar {{ position: absolute; height: 64px; border-radius: 14px; transform-origin: left center; }}
    .tick {{ position: absolute; font-weight: 600; font-size: 28px; color: rgba(255,255,255,0.92); text-shadow: 0 3px 10px rgba(0,0,0,0.7); }}"""
add("ill_race", a, b - a, f'''    <div style="position:absolute; left:80px; right:80px; top:{Y0 - 30}px; height:430px; border-radius:30px; background:rgba(32,37,45,0.72)"></div>
    <div class="lab" style="left:{X0}px; top:{Y0}px">Start at <span style="color:{BLUE}">62</span></div>
    <div class="bar" id="r1" style="left:{ax(62):.0f}px; top:{Y0 + 48}px; width:{ax(82) - ax(62):.0f}px; background:{BLUE}"></div>
    <div class="lab" style="left:{X0}px; top:{Y0 + 136}px">Wait to <span class="hl">67</span></div>
    <div class="bar" id="r2" style="left:{ax(67):.0f}px; top:{Y0 + 184}px; width:{ax(82) - ax(67):.0f}px; background:{SAGE}"></div>
    <div style="position:absolute; left:{ax(82) - 3:.0f}px; top:{Y0 + 30}px; width:6px; height:240px; background:#F6F7F9; border-radius:3px" id="fl"></div>
    <div class="lab" id="be" style="left:{ax(82) - 210:.0f}px; top:{Y0 + 270}px; color:#F6F7F9">BREAK-EVEN: AGE 82</div>
    <div class="tick" style="left:{ax(62) - 14:.0f}px; top:{Y0 + 330}px">62</div><div class="tick" style="left:{ax(67) - 14:.0f}px; top:{Y0 + 330}px">67</div>
    <div class="tick" style="left:{ax(72) - 14:.0f}px; top:{Y0 + 330}px">72</div><div class="tick" style="left:{ax(77) - 14:.0f}px; top:{Y0 + 330}px">77</div>
    <div style="position:absolute; left:80px; right:80px; top:1790px; text-align:center"><span class="disc">Hypothetical, using the numbers in the clip. Not financial advice.</span></div>''',
    "\n".join(['    tl.fromTo("#root", { opacity: 0 }, { opacity: 1, duration: 0.25 }, 0);',
               '    tl.fromTo("#r1", { scaleX: 0 }, { scaleX: 1, duration: 3.6, ease: "none", immediateRender: false }, 0.3);',
               f'    tl.fromTo("#r2", {{ scaleX: 0 }}, {{ scaleX: 1, duration: 3.6 * {(ax(82) - ax(67)) / (ax(82) - ax(62)):.3f}, ease: "none", immediateRender: false }}, 0.3 + 3.6 * {(ax(67) - ax(62)) / (ax(82) - ax(62)):.3f});',
               '    tl.fromTo(["#fl", "#be"], { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(2)", immediateRender: false }, 4.0);',
               f'    tl.to("#root", {{ opacity: 0, duration: 0.2 }}, {b - a - 0.2:.2f});']), race_css, z=5)

# 2c. time (55.4 - 62.1): hourglass + a calendar ticking up birthdays
a, b = 55.4, 62.1
add("ill_time", a, b - a, f'''    <div style="position:absolute; left:80px; right:80px; top:1310px; height:420px; border-radius:30px; background:rgba(32,37,45,0.72)"></div>
    <svg width="{WD}" height="{HT}" viewBox="0 0 {WD} {HT}" style="position:absolute; inset:0">
      <g transform="translate(170,1360)">
        <rect x="0" y="0" width="200" height="22" rx="8" fill="{SAGE}"/><rect x="0" y="300" width="200" height="22" rx="8" fill="{SAGE}"/>
        <path d="M24 22 C24 120 100 130 100 161 C100 192 24 202 24 300 L176 300 C176 202 100 192 100 161 C100 130 176 120 176 22 Z" fill="none" stroke="#F6F7F9" stroke-width="8"/>
        <path id="sandT" d="M40 40 L160 40 C160 110 100 130 100 158 C100 130 40 110 40 40 Z" fill="{SAGE_L}"/>
        <path id="sandB" d="M100 300 L40 300 C40 250 100 220 100 200 C100 220 160 250 160 300 Z" fill="{SAGE_L}" style="transform-origin:100px 300px"/>
      </g>
    </svg>
    <div style="position:absolute; left:470px; top:1370px; width:440px; height:300px; border-radius:24px; background:#F6F7F9; overflow:hidden; box-shadow:0 10px 30px rgba(0,0,0,0.35)">
      <div style="height:70px; background:{SAGE}; color:{WHITE}; font-weight:800; font-size:36px; text-align:center; line-height:70px">AGE</div>
      <div id="age" style="font-weight:800; font-size:170px; color:{CHAR}; text-align:center; line-height:220px">62</div></div>''',
    "\n".join(['    tl.fromTo("#root", { opacity: 0 }, { opacity: 1, duration: 0.25 }, 0);',
               '    tl.fromTo("#sandT", { scaleY: 1 }, { scaleY: 0.15, duration: 5.6, ease: "none", transformOrigin: "100px 158px", immediateRender: false }, 0.3);',
               '    tl.fromTo("#sandB", { scaleY: 0.1 }, { scaleY: 1, duration: 5.6, ease: "none", immediateRender: false }, 0.3);',
               '    const ag = { v: 62 };',
               '    tl.to(ag, { v: 85, duration: 5.6, ease: "none", onUpdate: () => { document.querySelector("#age").textContent = Math.floor(ag.v); } }, 0.3);',
               f'    tl.to("#root", {{ opacity: 0, duration: 0.2 }}, {b - a - 0.2:.2f});']), z=5)

# 2d. name card (65.3 - 70.2): who he is, approved proof line
a, b = 65.3, 70.2
add("name", a, b - a, '    <div style="position:absolute; left:110px; right:110px; top:1330px; text-align:center"><div class="glass" id="nc" style="display:inline-block; padding:18px 34px"><div style="font-weight:800; font-size:52px">FINANCE <span class="hl">KEEM</span></div><div style="font-weight:400; font-size:32px; margin-top:4px">Licensed fiduciary · 200+ families helped</div></div></div>',
    '    tl.fromTo("#nc", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.35, ease: "back.out(1.6)", immediateRender: false }, 0.05);\n'
    f'    tl.to("#nc", {{ opacity: 0, duration: 0.2 }}, {b - a - 0.2:.2f});', z=5)

# ---------- 3. captions for his explanation only (the clip has its own); under his chin ----------
W = json.load(open(os.path.join(R, "transcripts", "raw.json")))
W = [w for w in (W["words"] if isinstance(W, dict) else W) if w["text"].strip() and w["start"] >= 37.0]
for w in W:
    if w["text"].startswith("Caiman"): w["text"] = "Keem."
groups, cur = [], []
for w in W:
    cur.append(w)
    if len(cur) >= 3 or w["text"][-1] in ",.?!": groups.append(cur); cur = []
if cur: groups.append(cur)
items = []
for k, g in enumerate(groups):
    s0 = g[0]["start"]; nxt = groups[k + 1][0]["start"] if k + 1 < len(groups) else TOTAL
    items.append((s0, min(nxt, g[-1]["end"] + 0.45, TOTAL) - s0, " ".join(w["text"] for w in g)))
caps = "\n".join(f'    <div class="cap clip" id="cp{k}" data-start="{s:.3f}" data-duration="{d:.3f}" data-track-index="0"><span>{t}</span></div>' for k, (s, d, t) in enumerate(items))
add("captions", 0, TOTAL, caps, "\n".join(f'    tl.fromTo("#cp{k}", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.06 }}, {s:.3f});' for k, (s, d, t) in enumerate(items)),
    f"""    .cap {{ position: absolute; left: 110px; right: 110px; top: 1258px; text-align: center; }}
    .cap span {{ display: inline-block; padding: 8px 22px; border-radius: 18px; background: {CHAR}; color: {WHITE}; font-weight: 600; font-size: 40px; line-height: 1.12; }}""",
    z=7, kind="captions")

# ---------- root ----------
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
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
""")
print(f"{len(SCENES)} scenes, {len(BEATS)} headline beats, {len(items)} captions")
