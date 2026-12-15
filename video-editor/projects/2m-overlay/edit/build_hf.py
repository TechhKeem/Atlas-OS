"""HyperFrames layer for one variant: python build_hf.py v2  ->  hf_<v>/ (render with hyperframes render --sdr).
Layers: bold captions on Hakeem's lines (the clip has its own); for graphics variants also a full-width headline band at the
top (claims and red flags, timed to the clip), two full-screen explainers (the average trap; sequence of returns with
withdrawals), up-year / down-year cards, and the COMMENT PLAN glass card. Nothing over his face or the overlay card.
"""
import json, os, re, shutil, sys
from variants import VARIANTS, WORDS, R

V = sys.argv[1]; CFG = VARIANTS[V]; GFX = CFG["graphics"]
E = os.path.dirname(os.path.abspath(__file__)); W_ = os.path.join(R, "work", V); HF = os.path.join(E, f"hf_{V}")
MAP = json.load(open(os.path.join(W_, "map.json"))); SEGS = MAP["segs"]; TOTAL = round(MAP["total"], 3)
WD, HT = 1080, 1920
SAGE, SAGE_L, CHAR, WHITE, CORAL, PLAT = "#5CA581", "#8FD6AE", "#20252D", "#FFFFFF", "#E8806F", "#C1C4C8"
os.makedirs(os.path.join(HF, "compositions"), exist_ok=True); os.makedirs(os.path.join(HF, "assets", "fonts"), exist_ok=True)
for f in os.listdir(os.path.join(HF, "compositions")): os.remove(os.path.join(HF, "compositions", f))
shutil.copy(os.path.join(R, "..", "deal-close-reel", "edit", "hf", "assets", "fonts", "outfit-latin-800-normal.woff2"), os.path.join(HF, "assets", "fonts"))
for n in ("main.mp4",):
    d = os.path.join(HF, "assets", n)
    if os.path.lexists(d): os.remove(d)
    os.link(os.path.join(W_, n), d)
os.system(f'ffmpeg -v error -y -i "{W_}/vo.wav" -c:a aac -b:a 192k "{HF}/assets/vo.m4a"')


def M(src, t):
    """Source time -> output time (None if that part of the source isn't in this variant)."""
    for sg in SEGS:
        if sg["src"] != src or not (sg["s"] - 0.05 <= t <= sg["e"] + 0.05): continue
        off = 0.0
        for a, b in sg["iv"]:
            if t < a: return round(sg["t0"] + off, 3)
            if t <= b: return round(sg["t0"] + off + t - a, 3)
            off += b - a
        return round(sg["t0"] + sg["dur"], 3)
    return None


def Ms(sg, t):
    """Source time -> output time inside one segment (clamped to it)."""
    t = min(max(t, sg["s"]), sg["e"]); off = 0.0
    for a, b in sg["iv"]:
        if t < a: return round(sg["t0"] + off, 3)
        if t <= b: return round(sg["t0"] + off + t - a, 3)
        off += b - a
    return round(sg["t0"] + sg["dur"], 3)


def seg_of(src, t):
    for sg in SEGS:
        if sg["src"] == src and sg["s"] - 0.05 <= t <= sg["e"] + 0.05: return sg


def WT(src, i, end=False):
    w = WORDS[src][i]; return M(src, w["end"] if end else w["start"])


FACE = "@font-face { font-family: 'Outfit'; font-weight: 800; src: url('assets/fonts/outfit-latin-800-normal.woff2') format('woff2'); }"
BASE = f"""    {FACE}
    #root {{ position: absolute; inset: 0; font-family: 'Outfit', sans-serif; color: {WHITE}; }}
    .hl {{ color: {SAGE_L}; }} .co {{ color: {CORAL}; }}
    .glass {{ background: linear-gradient(140deg, rgba(92,165,129,0.92), rgba(32,37,45,0.94)); border: 2px solid rgba(255,255,255,0.36); border-radius: 30px; box-shadow: 0 18px 44px rgba(0,0,0,0.35); }}
    .disc {{ font-weight: 400; font-size: 28px; line-height: 1.3; color: rgba(255,255,255,0.92); background: rgba(32,37,45,0.8); padding: 8px 16px; border-radius: 12px; display: inline-block; }}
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


def mark(s): return re.sub(r"\{([^}]+)\}", r'<span class="co">\1</span>', re.sub(r"\[([^\]]+)\]", r'<span class="hl">\1</span>', s))


HIDE = []      # (a, b) windows where captions step aside (cards in the caption band)

# ---------------------------------------------------------------- graphics (variants 2-4)
if GFX:
    t3 = lambda i, end=False: WT("t3", i, end)
    # A. full-screen: the average trap (EX + BAL): $100K, +100% -> $200K, -100% -> $0; average 0%, balance $0
    a, b = t3(10) - 0.05, t3(79, True) + 0.25
    rel = lambda t: round(t - a, 3)
    BX, BY, BW, BH = 210, 520, 200, 560   # bar geometry (bottom at BY+BH)
    add("g_avg", a, b - a, f'''    <div style="position:absolute; inset:0; background:{CHAR}"></div>
    <div style="position:absolute; left:0; right:0; top:250px; text-align:center; font-weight:800; font-size:76px; letter-spacing:-0.01em">THE <span class="hl">AVERAGE</span> TRAP</div>
    <div class="col" style="left:{BX - 70}px">START</div><div class="col" style="left:{BX + 270}px">YEAR 1</div><div class="col" style="left:{BX + 540}px">YEAR 2</div>
    <div class="bar" id="b0" style="left:{BX - 60}px; height:{BH // 2}px; background:{PLAT}"></div>
    <div class="bar" id="b1" style="left:{BX + 280}px; height:{BH}px; background:{SAGE}"></div>
    <div class="bar" id="b2" style="left:{BX + 550}px; height:8px; background:{CORAL}"></div>
    <div class="val" id="v0" style="left:{BX - 90}px; top:{BY + BH // 2 - 80}px">$100K</div>
    <div class="val" id="v1" style="left:{BX + 250}px; top:{BY - 80}px">$200K</div>
    <div class="val co" id="v2" style="left:{BX + 560}px; top:{BY + BH - 90}px">$0</div>
    <div class="pct" id="p1" style="left:{BX + 270}px; top:{BY + 60}px">+100%</div>
    <div class="pct co" id="p2" style="left:{BX + 530}px; top:{BY + 260}px">-100%</div>
    <div class="chip" id="c1" style="top:1150px">AVERAGE RETURN: <span class="hl">0%</span></div>
    <div class="chip" id="c2" style="top:1250px">YOUR BALANCE: <span class="co">$0</span></div>
    <div style="position:absolute; left:80px; right:80px; top:1370px; text-align:center"><span class="disc">Hypothetical example for illustration only. Not investment advice.</span></div>''',
        "\n".join([
            '    tl.fromTo("#root", { opacity: 0 }, { opacity: 1, duration: 0.15 }, 0);',
            '    tl.fromTo(["#b0", "#v0"], { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3, ease: "power3.out" }, 0.1);',
            f'    tl.fromTo("#b1", {{ scaleY: 0 }}, {{ scaleY: 1, duration: 0.55, ease: "power3.out" }}, {rel(t3(33)):.2f});',
            f'    tl.fromTo(["#v1", "#p1"], {{ opacity: 0, scale: 0.7 }}, {{ opacity: 1, scale: 1, duration: 0.3, ease: "back.out(2)" }}, {rel(t3(33)) + 0.3:.2f});',
            f'    tl.fromTo("#b2", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.2 }}, {rel(t3(49)):.2f});',
            f'    tl.fromTo(["#v2", "#p2"], {{ opacity: 0, scale: 0.7 }}, {{ opacity: 1, scale: 1, duration: 0.3, ease: "back.out(2)" }}, {rel(t3(49)) + 0.2:.2f});',
            f'    tl.fromTo("#c1", {{ opacity: 0, y: 24 }}, {{ opacity: 1, y: 0, duration: 0.3, ease: "power3.out" }}, {rel(t3(52)):.2f});',
            f'    tl.fromTo("#c2", {{ opacity: 0, y: 24 }}, {{ opacity: 1, y: 0, duration: 0.3, ease: "power3.out" }}, {rel(t3(69)):.2f});',
            f'    tl.to("#root", {{ opacity: 0, duration: 0.15 }}, {b - a - 0.15:.2f});']),
        f"""    .col {{ position: absolute; top: {BY + BH + 24}px; width: 200px; text-align: center; font-weight: 800; font-size: 40px; color: {PLAT}; }}
    .bar {{ position: absolute; bottom: {HT - BY - BH}px; width: 180px; border-radius: 18px 18px 6px 6px; transform-origin: 50% 100%; }}
    .val {{ position: absolute; width: 240px; text-align: center; font-weight: 800; font-size: 64px; }}
    .pct {{ position: absolute; width: 220px; text-align: center; font-weight: 800; font-size: 50px; }}
    .chip {{ position: absolute; left: 140px; right: 140px; text-align: center; font-weight: 800; font-size: 56px; padding: 10px 0; border-radius: 22px; background: rgba(255,255,255,0.07); border: 2px solid rgba(255,255,255,0.18); }}""",
        z=5)

    # B. full-screen: sequence of returns (SEQ + PULLUP up to "money"), $2M, $80K/yr rising 3%, same 7% average
    def run(seq, b0=2e6, w=80000):
        b, out = b0, [b0]
        for y, r in enumerate(seq):
            b = max(0.0, b * (1 + r / 100) - w * 1.03 ** y); out.append(b)
        return out
    BAD = [-20, -15, -10, -3, 12, 23, 10, -1, 16, 11, 18, 7, -7, 13, 12, 8, 14, -1, 20, 11, 5, 18, 10, 7, 13, -2, 16, 6, 12, 7]
    assert abs(sum(BAD) / 30 - 7) < 1e-9
    flat, rough = run([7] * 30), run(BAD)
    out_year = next(i for i, v in enumerate(rough) if v <= 0)
    X0, X1, Y0, Y1, VMAX = 140, 940, 1180, 520, 5.2e6
    px = lambda i: X0 + (X1 - X0) * i / 30; py = lambda v: Y0 - (Y0 - Y1) * v / VMAX
    path = lambda vals: "M" + " L".join(f"{px(i):.1f},{py(v):.1f}" for i, v in enumerate(vals[:out_year + 1] if vals is rough else vals))
    a, b = t3(96) - 0.05, t3(139) - 0.1
    rel = lambda t: round(t - a, 3)
    grid = "".join(f'<line x1="{X0}" x2="{X1}" y1="{py(v):.0f}" y2="{py(v):.0f}" stroke="rgba(255,255,255,0.12)" stroke-width="2"/><text x="{X0 - 14}" y="{py(v) + 10:.0f}" text-anchor="end" font-family="Outfit" font-weight="700" font-size="28" fill="{PLAT}">${v / 1e6:.0f}M</text>' for v in (0, 1e6, 2e6, 3e6, 4e6, 5e6))
    xt = "".join(f'<text x="{px(i):.0f}" y="{Y0 + 44}" text-anchor="middle" font-family="Outfit" font-weight="700" font-size="28" fill="{PLAT}">YR {i}</text>' for i in (0, 10, 20, 30))
    add("g_seq", a, b - a, f'''    <div style="position:absolute; inset:0; background:{CHAR}"></div>
    <div style="position:absolute; left:0; right:0; top:230px; text-align:center; font-weight:800; font-size:64px; line-height:1.05">SAME <span class="hl">7%</span> AVERAGE.<br>DIFFERENT <span class="co">ORDER</span>.</div>
    <svg width="{WD}" height="{HT}" viewBox="0 0 {WD} {HT}" style="position:absolute; inset:0">{grid}{xt}
      <path id="lf" d="{path(flat)}" fill="none" stroke="{WHITE}" stroke-width="8" stroke-dasharray="18 14" stroke-linecap="round"/>
      <path id="lr" d="{path(rough)}" fill="none" stroke="{CORAL}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
    <div class="tag" id="tf" style="left:{px(30) - 330:.0f}px; top:{py(flat[-1]) - 108:.0f}px; width:330px; text-align:right">THEIR MATH<br><span style="font-size:52px">$4.85M</span></div>
    <div class="tag co" id="tr" style="left:{px(out_year) - 260:.0f}px; top:{py(2.75e6):.0f}px; width:400px; text-align:center">ROUGH YEARS FIRST<br><span style="font-size:52px">$0 AT YEAR {out_year}</span></div>
    <div class="note" id="n1" style="top:1245px">7% EVERY YEAR <span style="color:{PLAT}">vs</span> <span class="co">-20%, -15%, -10% FIRST</span></div>
    <div class="note" id="n2" style="top:1310px">PLUS <span class="hl">$80K/YEAR</span> COMING OUT, RISING 3%</div>
    <div style="position:absolute; left:80px; right:80px; top:1372px; text-align:center"><span class="disc">Hypothetical: same 30 returns averaging 7%. Not investment advice.</span></div>''',
        "\n".join([
            '    tl.fromTo("#root", { opacity: 0 }, { opacity: 1, duration: 0.15 }, 0);',
            '    ["#lf", "#lr"].forEach(id => { const p = document.querySelector(id); const L = p.getTotalLength(); p.style.strokeDasharray = id === "#lf" ? "18 14" : L; if (id === "#lr") p.style.strokeDashoffset = L; });',
            '    tl.fromTo("#lf", { opacity: 0 }, { opacity: 1, duration: 0.6 }, 0.2);',
            '    tl.fromTo("#tf", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.3 }, 0.6);',
            f'    tl.to("#lr", {{ strokeDashoffset: 0, duration: 2.2, ease: "none" }}, {rel(t3(108)) - 0.4:.2f});',
            f'    tl.fromTo("#n1", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.25 }}, {rel(t3(108)) - 0.4:.2f});',
            f'    tl.fromTo("#tr", {{ opacity: 0, scale: 0.7 }}, {{ opacity: 1, scale: 1, duration: 0.3, ease: "back.out(2)" }}, {rel(t3(108)) + 1.8:.2f});',
            f'    tl.fromTo("#n2", {{ opacity: 0, y: 16 }}, {{ opacity: 1, y: 0, duration: 0.3 }}, {rel(t3(128)):.2f});',
            f'    tl.to("#root", {{ opacity: 0, duration: 0.15 }}, {b - a - 0.15:.2f});']),
        f"""    .tag {{ position: absolute; font-weight: 800; font-size: 32px; line-height: 1.05; text-shadow: 0 4px 14px rgba(0,0,0,0.6); }}
    .note {{ position: absolute; left: 60px; right: 60px; text-align: center; font-weight: 800; font-size: 36px; }}""", z=5)

    # C. up year vs down year cards (from "up year" to the end of "taking a loss"), his face stays clear above
    a, b = t3(139) - 0.1, min(t3(162, True) + 0.5, next(sg for sg in SEGS if sg["src"] == "tsp")["t0"])
    rel = lambda t: round(t - a, 3)
    add("g_updown", a, b - a, f'''    <div class="card glass" id="cu" style="left:70px"><div class="k">UP YEAR</div><div class="big hl">+15%</div><div class="s">take out $80K</div><div class="res hl">= PROFIT</div></div>
    <div class="card" id="cd" style="left:560px; background:linear-gradient(140deg, rgba(232,128,111,0.92), rgba(32,37,45,0.95)); border:2px solid rgba(255,255,255,0.36)"><div class="k">DOWN YEAR</div><div class="big">-20%</div><div class="s">take out $80K</div><div class="res">= LOCKED-IN LOSS</div></div>''',
        "\n".join([f'    tl.fromTo("#cu", {{ opacity: 0, y: 40 }}, {{ opacity: 1, y: 0, duration: 0.35, ease: "back.out(1.6)" }}, 0.05);',
                   f'    tl.fromTo("#cd", {{ opacity: 0, y: 40 }}, {{ opacity: 1, y: 0, duration: 0.35, ease: "back.out(1.6)" }}, {rel(t3(155)):.2f});',
                   f'    tl.to("#root", {{ opacity: 0, duration: 0.2 }}, {b - a - 0.2:.2f});']),
        f"""    .card {{ position: absolute; top: 1330px; width: 450px; height: 380px; border-radius: 30px; text-align: center; padding-top: 26px; box-shadow: 0 18px 44px rgba(0,0,0,0.35); }}
    .k {{ font-weight: 800; font-size: 30px; letter-spacing: .16em; }} .big {{ font-weight: 800; font-size: 120px; line-height: 1.1; }}
    .s {{ font-weight: 400; font-size: 32px; }} .res {{ font-weight: 800; font-size: 40px; margin-top: 10px; }}""", z=6)
    HIDE.append((a, b))

    # D. CTA card over the borrowed "Comment the word plan" line (his face is in the top half of that shot)
    cta = next(sg for sg in SEGS if sg["src"] == "tsp"); a, b = cta["t0"], TOTAL
    add("g_cta", a, b - a, f'''    <div class="glass" id="ct" style="position:absolute; left:90px; right:90px; top:1180px; height:500px; text-align:center; padding-top:30px">
      <div style="font-weight:800; font-size:30px; letter-spacing:.16em">WANT THE REAL NUMBERS?</div>
      <div style="font-weight:800; font-size:92px; line-height:1.0; margin-top:16px">COMMENT</div>
      <div class="hl" style="font-weight:800; font-size:200px; line-height:0.95">PLAN</div>
      <div style="font-weight:400; font-size:30px; margin-top:8px">for my free retirement quiz · hello.financekeem.com</div></div>''',
        f'    tl.fromTo("#ct", {{ opacity: 0, scale: 0.9 }}, {{ opacity: 1, scale: 1, duration: 0.35, ease: "back.out(1.7)" }}, 0.05);', z=6)
    HIDE.append((a, b))

    # E. headline band (top 330 px, above his cap in every shot). (source, t_start, t_end, line1, line2); t_end None = segment end
    HEAD = {
        "v2": [("src", 71.34, None, "$2M → $4.85M?", "TOO GOOD TO BE [TRUE]"),
               ("t1", 2.6, None, "THIS MATH IS", "{NOT LEGIT}"),
               ("src", 3.36, 9.3, "THEIR PLAN: THE [4%] RULE", "TAKE OUT 4% A YEAR"),
               ("src", 9.4, None, "$2M × 4% =", "[$80K] A YEAR"),
               ("src", 26.8, None, "THE CATCH:", "{7% EVERY SINGLE YEAR}"),
               ("src", 63.18, None, "30 YEARS LATER:", "[$4.85M] LEFT?"),
               ("t1", 16.74, None, "SIMPLE MATH", "IGNORES THE {REAL MARKET}"),
               ("t1", 25.8, None, "SIMPLE MATH", "IGNORES THE {REAL MARKET}")],
        "v3": [("t1", 0.9, None, "THIS VIRAL $2M MATH", "IS {NOT LEGIT}"),
               ("t1", 2.6, None, "THIS VIRAL $2M MATH", "IS {NOT LEGIT}"),
               ("src", 0.0, 9.3, "THE CLAIM:", "$2M LASTS [FOREVER]"),
               ("src", 9.4, 17.1, "[4%] RULE", "$80K A YEAR"),
               ("src", 17.2, None, "PLUS A [3%] RAISE", "EVERY YEAR"),
               ("src", 26.8, None, "ASSUMPTION:", "{7% EVERY YEAR}"),
               ("src", 43.26, None, "NO CRASH. NO BAD YEAR.", "{JUST 7%, 7%, 7%...}"),
               ("src", 65.6, None, "ENDS WITH", "[$4.85M]?"),
               ("t1", 16.74, None, "REAL MARKETS", "DON'T MOVE IN {STRAIGHT LINES}"),
               ("t1", 25.8, None, "REAL MARKETS", "DON'T MOVE IN {STRAIGHT LINES}")],
        "v4": [("t1", 16.74, None, "WHY THIS VIRAL", "$2M MATH IS {WRONG}"),
               ("t1", 25.8, None, "WHY THIS VIRAL", "$2M MATH IS {WRONG}"),
               ("src", 0.0, 9.3, "REALITY CHECK", "WATCH THE [ASSUMPTIONS]"),
               ("src", 9.4, None, "[4%] RULE = $80K/YEAR", "FAIR START"),
               ("src", 26.8, 33.2, "RED FLAG #1", "{7% EVERY SINGLE YEAR}"),
               ("src", 33.2, None, "RED FLAG #2", "{NOT ONE DOWN YEAR}"),
               ("src", 43.26, None, "RED FLAG #3", "{SAME RETURN, EVERY YEAR}"),
               ("src", 63.18, None, "RESULT:", "[$4.85M]... ON PAPER"),
               ("t1", 2.6, None, "HERE'S WHY", "IT'S {NOT LEGIT}")],
    }[V]
    beats = []
    for src, s0, s1, l1, l2 in HEAD:
        sg = seg_of(src, s0)
        if sg is None: continue
        ta = M(src, s0); tb = M(src, s1) if s1 is not None else sg["t0"] + sg["dur"]
        if beats and abs(beats[-1][1] - ta) < 0.05 and tuple(beats[-1][2:]) == (l1, l2): beats[-1][1] = tb; continue
        beats.append([ta, tb, l1, l2])
    body = ['    <div id="shade" style="position:absolute; left:0; right:0; top:0; height:500px; background:linear-gradient(to bottom, rgba(32,37,45,0.9) 0%, rgba(32,37,45,0.7) 60%, rgba(32,37,45,0) 100%)"></div>']
    js = ["""    document.querySelectorAll(".ln").forEach(el => { const max = el.classList.contains("l1") ? 88 : 68; let s = max;
      el.style.fontSize = s + "px"; while (el.scrollWidth > 940 && s > 30) { s -= 2; el.style.fontSize = s + "px"; } });"""]
    gaps = []   # shade off while a full-screen graphic is up
    for k, (ta, tb, l1, l2) in enumerate(beats):
        body.append(f'    <div class="beat" id="h{k}" style="opacity:0"><div class="ln l1">{mark(l1)}</div><div class="ln l2">{mark(l2)}</div></div>')
        js += [f'    tl.fromTo("#h{k}", {{ opacity: 0, y: -16 }}, {{ opacity: 1, y: 0, duration: 0.2, ease: "power3.out", immediateRender: false }}, {ta:.2f});',
               f'    tl.to("#h{k}", {{ opacity: 0, duration: 0.12 }}, {tb - 0.12:.2f});']
    on = sorted((ta, tb) for ta, tb, *_ in beats)
    js.append('    tl.set("#shade", { opacity: 0 }, 0);')
    for ta, tb in on:
        js += [f'    tl.set("#shade", {{ opacity: 1 }}, {ta:.2f});', f'    tl.set("#shade", {{ opacity: 0 }}, {tb:.2f});']
    add("headline", 0, TOTAL, "\n".join(body), "\n".join(js), """    .beat { position: absolute; left: 70px; right: 70px; top: 190px; text-align: center; }
    .ln { font-weight: 800; line-height: 1.02; letter-spacing: -0.01em; white-space: nowrap; text-transform: uppercase;
          -webkit-text-stroke: 4px rgba(32,37,45,0.95); paint-order: stroke fill; text-shadow: 0 6px 22px rgba(0,0,0,0.6); }
    .l2 { margin-top: 10px; }""", z=7)

# ---------------------------------------------------------------- captions (Hakeem's lines + the CTA)
KEY = re.compile(r"^(legit|gears|simple|math|market|zero|100%?|negative|average|balance|lower|sequence|returns|pulling|profit|loss|plan|doubled|personally|why|explain)$", re.I)
items = []
for sg in SEGS:
    if sg["kind"] != "face": continue
    ws = [w for w in WORDS[sg["src"]] if sg["s"] - 0.02 <= w["start"] < sg["e"] - 0.05 ]
    if sg["src"] == "t3": ws = [w for w in ws if w["text"].lower().strip(",.") != "yes"]
    groups, cur = [], []
    for w in ws:
        cur.append(w)
        if len(cur) >= 3 or w["text"][-1] in ",.?!": groups.append(cur); cur = []
    if cur: groups.append(cur)
    seg_end = sg["t0"] + sg["dur"]
    for k, g in enumerate(groups):
        s0 = Ms(sg, g[0]["start"]); nxt = Ms(sg, groups[k + 1][0]["start"]) if k + 1 < len(groups) else seg_end
        e0 = min(nxt, Ms(sg, g[-1]["end"]) + 0.4, seg_end)
        txt, done = [], False
        for w in g:
            t = w["text"].replace("%", "%")
            if not done and KEY.match(t.strip(",.?!").lower()): t = f'<em>{t}</em>'; done = True
            txt.append(t)
        items.append([s0, e0, " ".join(txt)])
# fix the obvious mis-hears and drop the stretch hidden behind cards
for it in items:
    it[2] = it[2].replace("100 %", "100%").replace("Comment the word plan", "Comment the word <em>PLAN</em>")
    if "<em>PLAN</em>" in it[2]: it[2] = it[2].replace("<em>plan</em>", "PLAN")
    it[2] = re.sub(r"<em>plan</em>", "<em>PLAN</em>", it[2])
items = [it for it in items if not any(a - 0.05 <= it[0] < b for a, b in HIDE)]
for it in items:
    for a, b in HIDE:
        if it[0] < a < it[1]: it[1] = a
caps = "\n".join(f'    <div class="cap clip" id="cp{k}" data-start="{s:.3f}" data-duration="{e - s:.3f}" data-track-index="0"><span>{t}</span></div>' for k, (s, e, t) in enumerate(items))
add("captions", 0, TOTAL, caps, "\n".join(f'    tl.fromTo("#cp{k}", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.06 }}, {s:.3f});' for k, (s, e, t) in enumerate(items)),
    f"""    .cap {{ position: absolute; left: 108px; right: 108px; top: 1440px; text-align: center; }}
    .cap span {{ display: inline-block; padding: 10px 26px; border-radius: 20px; background: {CHAR}; color: {WHITE}; font-weight: 800; font-size: 50px; line-height: 1.12; text-transform: none; }}
    .cap em {{ font-style: normal; color: {SAGE_L}; }}""", z=8, kind="captions")

# ---------------------------------------------------------------- root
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
json.dump(dict(total=TOTAL, captions=items, scenes=SCENES), open(os.path.join(W_, "layout.json"), "w"), indent=1)
print(f"{V}: {TOTAL}s, {len(SCENES)} scenes, {len(items)} captions")
