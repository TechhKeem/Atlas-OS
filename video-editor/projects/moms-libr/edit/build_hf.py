"""Moms LIBR reel, illustrated (2026-12-16). Talking head + FK illustrations; two versions that differ only in the CTA:
  a = "Click the link in the bio today to schedule your appointment"   b = "Comment LIFE and I'll DM you my booking link"
Beats: hook (pays only when you die) -> survivors (cancer, stroke, heart attack, car accident) -> months with no paycheck
(lunches / rent / Christmas) -> regular life insurance pays $0 -> Amanda (real story + $343,000 while alive) -> the
"million dollar policy": sick = pays while alive / something happens = kids protected -> toys vs protection -> CTA.
Camera: open zoom 1.0->1.10 + riser, reflective pushes that snap out ("Regular life insurance pays nothing",
"That's what I call a million dollar policy"), hard cuts closer/wide from "So, this year". Usage: python edit/build_hf.py a|b
"""
import json, os, re, shutil, sys
E = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(E); V = sys.argv[1]
W_ = os.path.join(R, "work", V); HF = os.path.join(E, f"hf_{V}")
MAP = json.load(open(os.path.join(W_, "map.json"))); IV = MAP["iv"]; TOTAL = MAP["total"]
WORDS = [w for w in json.load(open(os.path.join(R, "transcripts", f"{V}.json")))["words"] if w["type"] == "word"]
WD, HT = 1080, 1920
SAGE, SAGE_L, CHAR, WHITE, RED = "#5CA581", "#8FD6AE", "#20252D", "#FFFFFF", "#E07A6A"
for d in ("compositions", "assets/fonts"): os.makedirs(os.path.join(HF, d), exist_ok=True)
for f in os.listdir(os.path.join(HF, "compositions")): os.remove(os.path.join(HF, "compositions", f))
shutil.copy(os.path.join(R, "..", "..", "tools", "fonts", "outfit-latin-800-normal.woff2"), os.path.join(HF, "assets", "fonts"))
shutil.copy(os.path.join(W_, "main.mp4"), os.path.join(HF, "assets", "main.mp4"))
shutil.copy(os.path.join(E, "p_amanda.png"), os.path.join(HF, "assets", "p_amanda.png"))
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
    .hl {{ color: {SAGE_L}; }} .rd {{ color: {RED}; }}
    .glass {{ background: linear-gradient(140deg, rgba(92,165,129,0.93), rgba(32,37,45,0.95)); border: 2px solid rgba(255,255,255,0.36); border-radius: 30px; box-shadow: 0 18px 44px rgba(0,0,0,0.35); }}
    .bg {{ position: absolute; inset: 0; background: radial-gradient(120% 70% at 50% 30%, #2B3A3A 0%, {CHAR} 60%); }}
    .kick {{ font-weight: 800; font-size: 30px; letter-spacing: .16em; text-align: center; }}
    .disc {{ font-weight: 400; font-size: 28px; line-height: 1.3; color: rgba(255,255,255,0.9); background: rgba(32,37,45,0.8); padding: 6px 14px; border-radius: 12px; display: inline-block; }}
    .lbl {{ font-weight: 800; font-size: 34px; letter-spacing: .05em; text-align: center; }}
    svg {{ overflow: visible; }}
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


def fade_io(d, fin=0.14, fout=0.14):
    return (f'    tl.fromTo("#root", {{ opacity: 0 }}, {{ opacity: 1, duration: {fin} }}, 0);\n'
            f'    tl.to("#root", {{ opacity: 0, duration: {fout} }}, {d - fout:.2f});\n')


def pop(sel, t, d=0.32, y=20):
    return f'    tl.fromTo("{sel}", {{ opacity: 0, y: {y}, scale: 0.9 }}, {{ opacity: 1, y: 0, scale: 1, duration: {d}, ease: "back.out(1.8)" }}, {max(0, t):.2f});\n'


def count(sel, t, to, d=0.9, prefix="$"):
    return (f'    {{ const o = {{ v: 0 }}; const el = document.querySelector("{sel}"); el.textContent = "{prefix}0";\n'
            f'      tl.to(o, {{ v: {to}, duration: {d}, ease: "power2.out", onUpdate: () => el.textContent = "{prefix}" + Math.round(o.v).toLocaleString("en-US") }}, {t:.2f}); }}\n')


def ico(path, w=110, h=110, vb="0 0 110 110"):
    return f'<svg width="{w}" height="{h}" viewBox="{vb}">{path}</svg>'


S = f'stroke="{WHITE}" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"'
RIBBON = ico(f'<path d="M55 12 C38 12 32 30 40 46 L55 74 L70 46 C78 30 72 12 55 12 Z" {S}/><path d="M42 50 L26 98 M68 50 L84 98" {S}/>')
BRAIN = ico(f'<path d="M50 16 C30 14 18 30 22 46 C10 56 16 78 32 80 C36 96 56 98 60 86 V18 C58 16 54 16 50 16 Z" {S}/><path d="M60 18 C80 14 94 30 88 46 C100 56 94 78 78 80 C74 96 60 96 60 86" {S}/>')
HEART = ico(f'<path d="M55 96 C18 70 8 52 8 36 C8 20 20 10 34 10 C44 10 51 16 55 24 C59 16 66 10 76 10 C90 10 102 20 102 36 C102 52 92 70 55 96 Z" fill="{SAGE_L}"/><path d="M14 52 H36 L44 36 L54 68 L62 46 H96" stroke="{CHAR}" stroke-width="7" fill="none" stroke-linejoin="round"/>')
CAR = ico(f'<path d="M12 70 V54 L26 32 H80 L96 54 V70 Z" {S}/><circle cx="32" cy="74" r="10" fill="{SAGE_L}"/><circle cx="78" cy="74" r="10" fill="{SAGE_L}"/><path d="M30 36 L38 54 H72 L82 54" {S}/>')
LUNCH = ico(f'<path d="M22 40 H88 L82 96 H28 Z" {S}/><path d="M38 40 C38 24 72 24 72 40" {S}/><circle cx="55" cy="66" r="9" fill="{SAGE_L}"/>')
HOUSE = ico(f'<path d="M12 54 L55 16 L98 54" {S}/><path d="M24 48 V96 H86 V48" {S}/><rect x="46" y="66" width="18" height="30" fill="{SAGE_L}"/>')
TREE = ico(f'<path d="M55 10 L84 54 H68 L92 86 H18 L42 54 H26 Z" fill="{SAGE}" stroke="{WHITE}" stroke-width="6" stroke-linejoin="round"/><rect x="48" y="86" width="14" height="16" fill="{WHITE}"/><circle cx="55" cy="10" r="7" fill="#F2D06B"/>')
TOY = ico(f'<rect x="18" y="44" width="74" height="40" rx="12" {S}/><path d="M36 56 V72 M28 64 H44" {S}/><circle cx="70" cy="60" r="5" fill="{WHITE}"/><circle cx="80" cy="70" r="5" fill="{WHITE}"/>')
SHIELD = f'<svg width="190" height="215" viewBox="0 0 200 230"><path d="M100 10 L184 42 V112 Q184 180 100 222 Q16 180 16 112 V42 Z" fill="rgba(92,165,129,0.25)" stroke="{SAGE_L}" stroke-width="10" stroke-linejoin="round"/><path d="M62 116 L90 144 L142 88" fill="none" stroke="{WHITE}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>'


def person(c=WHITE, s=1.0):
    return f'<svg width="{int(70*s)}" height="{int(100*s)}" viewBox="0 0 70 100"><circle cx="35" cy="22" r="17" fill="{c}"/><path d="M6 98 Q6 50 35 48 Q64 50 64 98 Z" fill="{c}"/></svg>'


# 1. survivors: most women survive it (top band, after the title clears)
a, b = max(3.05, ws(22) - 0.05), we(45) + 0.2
def surv(i, svg, t): return f'<div id="s{i}" style="opacity:0; text-align:center; width:190px">{svg}<div class="lbl" style="font-size:28px; margin-top:6px">{t}</div></div>'
add("surv", a, b - a, f'''    <div class="glass" id="g" style="position:absolute; left:70px; right:70px; top:150px; height:390px; padding:24px 20px">
      <div class="kick">MOST WOMEN <span class="hl">SURVIVE</span> THESE TODAY</div>
      <div style="display:flex; justify-content:space-around; margin-top:28px">{surv(1, RIBBON, "CANCER")}{surv(2, BRAIN, "STROKE")}{surv(3, HEART, "HEART ATTACK")}{surv(4, CAR, "CAR ACCIDENT")}</div></div>''',
    fade_io(b - a) + pop("#g", 0, 0.3) + pop("#s1", max(0.2, ws(28) - a), 0.3) + pop("#s2", max(0.4, ws(36) - a), 0.3)
    + pop("#s3", max(0.6, ws(38) - a), 0.3) + pop("#s4", max(0.8, ws(43) - a), 0.3), z=6)

# 2. full-screen: months of recovery, no paycheck, bills keep coming -> regular life insurance pays $0
a, b = ws(46) - 0.05, we(74) + 0.25
def bill(i, svg, t): return f'<div id="b{i}" style="opacity:0; display:flex; align-items:center; margin:16px 0">{svg}<div class="lbl" style="font-size:44px; margin-left:26px; text-align:left">{t}</div><div class="lbl rd" style="font-size:44px; margin-left:auto">DUE</div></div>'
add("bills", a, b - a, f'''    <div class="bg"></div>
    <div class="kick hl" style="position:absolute; left:0; right:0; top:170px">YOU SURVIVED. NOW WHAT?</div>
    <div style="position:absolute; left:110px; right:110px; top:250px; display:flex; gap:18px; justify-content:center">
      <div id="mo" style="text-align:center"><div id="mn" style="font-weight:800; font-size:120px; line-height:1">0</div><div class="lbl">MONTHS OF RECOVERY</div></div></div>
    <div id="pc" style="position:absolute; left:110px; right:110px; top:470px; text-align:center; opacity:0"><span style="display:inline-block; border:5px solid {RED}; color:{RED}; border-radius:16px; padding:6px 24px; font-weight:800; font-size:64px">PAYCHECK: $0</span></div>
    <div style="position:absolute; left:130px; right:130px; top:640px">{bill(1, LUNCH, "LUNCHES PACKED")}{bill(2, HOUSE, "RENT PAID")}{bill(3, TREE, "CHRISTMAS MORNING")}</div>
    <div id="ri" style="position:absolute; inset:0; background:{CHAR}; opacity:0">
      <div class="kick" style="position:absolute; left:0; right:0; top:420px">REGULAR LIFE INSURANCE PAYS</div>
      <div class="rd" style="position:absolute; left:0; right:0; top:480px; text-align:center; font-weight:800; font-size:260px; line-height:1">$0</div>
      <div class="lbl" style="position:absolute; left:80px; right:80px; top:780px; font-size:44px">IF YOU <span class="hl">SURVIVE</span></div></div>''',
    fade_io(b - a) + count("#mn", 0.1, 6, max(0.6, ws(51) - a), prefix="")
    + pop("#pc", max(0.5, ws(53) - a), 0.3, 0) + pop("#b1", max(0.7, ws(59) - a), 0.3, 12) + pop("#b2", max(0.9, ws(62) - a), 0.3, 12)
    + pop("#b3", max(1.1, ws(65) - a), 0.3, 12)
    + f'    tl.to("#pc, #b1, #b2, #b3, #mo", {{ opacity: 0, duration: 0.15 }}, {max(1.4, ws(68) - a):.2f});\n'
    + f'    tl.to("#ri", {{ opacity: 1, duration: 0.2 }}, {max(1.4, ws(68) - a):.2f});\n'
    + f'    tl.fromTo("#ri .rd", {{ scale: 1.4, opacity: 0 }}, {{ scale: 1, opacity: 1, duration: 0.35, ease: "back.out(2)" }}, {max(1.5, ws(71) - a):.2f});\n', z=6)

# 3. Amanda card (top band)
a, b = ws(75) - 0.05, ws(94) - 0.05
icons = "".join(f'<div class="kid" style="display:inline-block; margin:0 6px; opacity:0">{person(SAGE_L if k == 0 else WHITE, 0.82 if k == 0 else 0.62)}</div>' for k in range(6))
add("amanda", a, b - a, f'''    <div class="glass" id="g" style="position:absolute; left:80px; right:80px; top:150px; height:390px; text-align:center; padding-top:24px">
      <div class="kick">AMANDA · 33 · NURSE</div>
      <div style="margin-top:16px; height:110px; display:flex; justify-content:center; align-items:flex-end">{icons}</div>
      <div class="lbl" style="margin-top:10px">MOM OF <span class="hl">5</span></div>
      <div id="dx" class="lbl" style="margin-top:8px; font-size:40px; opacity:0">CANCER TOOK HER <span class="hl">WORK</span>, NOT HER LIFE</div></div>''',
    fade_io(b - a) + pop("#g", 0, 0.3) + "".join(pop(f".kid:nth-child({k+1})", 0.1 + 0.08 * k, 0.26, 14) for k in range(6))
    + pop("#dx", max(0.5, ws(85) - a), 0.3), z=6)

# 4. full-screen: her real story + the check, paid while alive
a, b = ws(94) - 0.05, we(118) + 0.25
add("check", a, b - a, f'''    <div class="bg"></div>
    <div class="kick hl" style="position:absolute; left:0; right:0; top:160px">AMANDA&rsquo;S REAL STORY</div>
    <img id="im" src="assets/p_amanda.png" style="position:absolute; left:70px; top:240px; height:620px; border-radius:22px; border:3px solid rgba(255,255,255,.5); box-shadow:0 24px 60px rgba(0,0,0,.5); transform:rotate(-3deg)"/>
    <div id="lb" style="position:absolute; left:520px; top:300px; width:480px; opacity:0; background:{SAGE}; border-radius:18px; padding:16px 20px; font-weight:800; font-size:38px; text-align:center">POLICY WITH<br>LIVING BENEFITS</div>
    <div id="chk" style="position:absolute; left:500px; top:480px; width:520px; height:330px; border-radius:26px; border:3px solid rgba(255,255,255,.5); background:linear-gradient(150deg, {SAGE}, #2E5A47); padding:26px 28px; opacity:0">
      <div style="font-weight:800; font-size:26px; letter-spacing:.14em">PAY TO AMANDA</div>
      <div id="amt" style="font-weight:800; font-size:96px; margin-top:18px; white-space:nowrap">$343,000</div>
      <div style="height:4px; background:rgba(255,255,255,.6); margin-top:8px"></div><div style="font-weight:800; font-size:32px; letter-spacing:.08em; margin-top:14px">WHILE SHE WAS <span style="color:#fff; background:{CHAR}; padding:0 10px; border-radius:8px">ALIVE</span></div></div>
    <div style="position:absolute; left:0; right:0; top:930px; display:flex; justify-content:center; gap:40px">
      <div id="t1" class="lbl" style="opacity:0; font-size:46px">✓ HER <span class="hl">TREATMENT</span></div><div id="t2" class="lbl" style="opacity:0; font-size:46px">✓ HER <span class="hl">KIDS</span></div></div>
    <div style="position:absolute; left:80px; right:80px; top:1530px; text-align:center"><span class="disc">Policyholder story as published by Alliance Group. Benefits vary by policy, insurer and state.</span></div>''',
    fade_io(b - a) + f'    tl.fromTo("#im", {{ opacity: 0, y: 30 }}, {{ opacity: 1, y: 0, duration: 0.35 }}, 0.05);\n'
    + pop("#lb", max(0.2, ws(97) - a), 0.3) + pop("#chk", max(0.5, ws(99) - a), 0.35, 30) + count("#amt", max(0.6, ws(101) - a), 343000, 0.9)
    + pop("#t1", max(1.2, ws(115) - a), 0.3, 0) + pop("#t2", max(1.4, ws(117) - a), 0.3, 0), z=6)

# 5. the million dollar policy: two outcomes (top band) - reflective push under it, snap out on "That's what I call..."
a, b = ws(119) - 0.05, we(170) + 0.25
def opt(i, head, line): return f'<div id="o{i}" style="opacity:0; flex:1; margin:0 10px; text-align:center; background:rgba(32,37,45,.55); border-radius:20px; padding:18px 10px"><div class="kick" style="font-size:28px">{head}</div><div class="lbl hl" style="font-size:36px; margin-top:10px; line-height:1.15">{line}</div></div>'
add("million", a, b - a, f'''    <div class="glass" id="g" style="position:absolute; left:70px; right:70px; top:140px; height:410px; padding:22px 20px; text-align:center">
      <div id="hd" style="font-weight:800; font-size:64px; line-height:1"><span id="mm">$1,000,000</span> <span style="font-size:40px">POLICY ON <span class="hl">MOM</span></span></div>
      <div style="display:flex; margin-top:26px">{opt(1, "IF YOU GET SICK", "PART PAYS YOU<br>WHILE YOU&rsquo;RE ALIVE")}{opt(2, "IF SOMETHING HAPPENS", "YOUR KIDS ARE<br>STILL PROTECTED")}</div>
      <div id="nm" class="lbl" style="margin-top:16px; font-size:34px; opacity:0">THE <span class="hl">MILLION DOLLAR</span> POLICY</div></div>''',
    fade_io(b - a) + pop("#g", 0, 0.3) + count("#mm", 0.15, 1000000, max(0.6, ws(124) - a))
    + pop("#o1", max(0.5, ws(128) - a), 0.3) + pop("#o2", max(0.8, ws(140) - a), 0.3) + pop("#nm", max(1.2, ws(163) - a), 0.3, 0), z=6)

# 6. toys vs protection (top band)
a, b = ws(171) - 0.05, ws(189) - 0.05
STRIKE = f'<svg width="170" height="130" viewBox="0 0 170 130" style="position:absolute; left:50%; top:50%; transform:translate(-50%,-50%)"><path d="M10 118 L160 12" stroke="{RED}" stroke-width="12" stroke-linecap="round" stroke-dasharray="190" stroke-dashoffset="190" id="xs"/></svg>'
add("toys", a, b - a, f'''    <div class="glass" id="g" style="position:absolute; left:70px; right:70px; top:150px; height:390px; padding:26px 30px">
      <div class="kick">THIS YEAR, YOUR KIDS NEED</div>
      <div style="display:flex; align-items:center; justify-content:space-around; margin-top:24px">
        <div id="ty" style="text-align:center; position:relative">{TOY}{STRIKE}<div class="lbl" style="font-size:30px">MORE TOYS</div></div>
        <div id="sh" style="text-align:center; opacity:0"><div style="transform:scale(.72); height:160px">{SHIELD}</div><div class="lbl hl" style="font-size:34px">A PROTECTED MOM</div></div></div></div>''',
    fade_io(b - a) + pop("#g", 0, 0.3)
    + f'    tl.to("#xs", {{ strokeDashoffset: 0, duration: 0.25 }}, {max(0.4, ws(176) - a):.2f});\n' + pop("#sh", max(0.7, ws(180) - a), 0.35), z=6)

# 7. CTA (his spoken CTA for this version)
a, b = ws(189) - 0.05, TOTAL
if V == "a":
    cta = f'''<div class="kick" style="font-size:28px">I INSURE MOMS WITH YOUNG KIDS</div>
      <div style="font-weight:800; font-size:84px; line-height:1; margin-top:20px">LINK IN <span class="hl">BIO</span></div>
      <div class="lbl" style="font-size:44px; margin-top:18px">BOOK YOUR APPOINTMENT</div>'''
else:
    cta = f'''<div class="kick" style="font-size:28px">I INSURE MOMS WITH YOUNG KIDS</div>
      <div style="font-weight:800; font-size:92px; line-height:1; margin-top:14px">COMMENT</div>
      <div class="hl" style="font-weight:800; font-size:190px; line-height:.95">LIFE</div>
      <div style="font-weight:800; font-size:32px; margin-top:6px">and I&rsquo;ll DM you my booking link</div>'''
add("cta", a, b - a, f'''    <div class="glass" id="g" style="position:absolute; left:90px; right:90px; top:120px; height:430px; text-align:center; padding-top:26px">
      {cta}</div>''', pop("#g", 0, 0.35), z=7)

# captions
toks = []
for w in WORDS:
    t = w["text"]
    if toks and (t.startswith(",") or t.startswith("-")): toks[-1]["text"] += t; toks[-1]["end"] = w["end"]; continue
    toks.append(dict(w))
for k, w in enumerate(toks):
    base = w["text"].strip(",.").lower()
    if base == "ensure": w["text"] = w["text"].replace("ensure", "insure")
    if base == "pack" and toks[k - 1]["text"].lower() == "lunch": toks[k - 1]["text"] = "lunches"; w["text"] = w["text"].replace("pack", "packed")
    if base == "life" and k > 0 and toks[k - 1]["text"].lower() == "comment": w["text"] = w["text"].replace("life", "LIFE")
KEY = re.compile(r"^(mom|moms|die|cancer|survive|stroke|paycheck|christmas|nothing|amanda|nurse|living|benefits|\$343,000|alive|kids|million|protected|covered|toys|insure|bio|life|book)$", re.I)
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
caps = "\n".join(f'    <div class="cap clip" id="cp{k}" data-start="{s:.3f}" data-duration="{e - s:.3f}" data-track-index="0"><span>{t}</span></div>' for k, (s, e, t) in enumerate(items))
add("captions", 0, TOTAL, caps, """    document.querySelectorAll(".cap span").forEach(el => { let s = 84; el.style.fontSize = s + "px"; while (el.offsetWidth > 860 && s > 40) { s -= 2; el.style.fontSize = s + "px"; } });
""" + "\n".join(f'    tl.fromTo("#cp{k}", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.06 }}, {s:.3f});' for k, (s, e, t) in enumerate(items)),
    f"""    .cap {{ position: absolute; left: 110px; width: 860px; top: 1360px; text-align: center; }}
    .cap span {{ display: inline-block; white-space: nowrap; padding: 6px 20px; border-radius: 18px; background: rgba(32,37,45,0.6); font-weight: 800; line-height: 1.1;
                 -webkit-text-stroke: 3px {CHAR}; paint-order: stroke fill; }}
    .cap em {{ font-style: normal; color: {SAGE_L}; }}""", z=9, kind="captions")

# camera
cuts, off = [], 0.0
for a_, b_ in IV[:-1]:
    off += b_ - a_; cuts.append(round(off, 3))
PUSH = [(ws(46), ws(68)), (ws(150), ws(163))]
FINAL = ws(171)
HARD = [ws(171), ws(174), ws(180), ws(189), ws(min(196, len(WORDS) - 2))]
pj = ['      tl.set("#main", { scale: 1.0, transformOrigin: "50% 45%" }, 0);',
      '      tl.to("#main", { scale: 1.10, duration: 3.0, ease: "sine.inOut" }, 0);',
      '      tl.set("#main", { scale: 1.0 }, 3.0);']
k = 0
for t in cuts:
    if t < 3.05 or t >= FINAL - 0.05 or any(p0 - 0.05 <= t <= p1 + 0.3 for p0, p1 in PUSH): continue
    pj.append(f'      tl.set("#main", {{ scale: {1.08 if k % 2 == 0 else 1.0} }}, {t:.3f});'); k += 1
for p0, p1 in PUSH:
    pj.append(f'      tl.fromTo("#main", {{ scale: 1.0 }}, {{ scale: {min(1.12, 1 + 0.02 * (p1 - p0)):.3f}, duration: {p1 - p0:.2f}, ease: "none" }}, {p0:.3f});')
    pj.append(f'      tl.to("#main", {{ scale: 1.0, duration: 0.22, ease: "power4.out" }}, {p1:.3f});')
for i, t in enumerate(HARD):
    pj.append(f'      tl.set("#main", {{ scale: {1.15 if i % 2 == 0 else 1.0} }}, {t:.3f});')

hosts = "\n".join(f'      <div id="{c}" data-composition-id="{c}" data-composition-src="compositions/{c}.html" data-start="{s:.3f}" data-duration="{d:.3f}" '
                  f'data-track-index="{3 + i}" data-track-kind="{k_}" data-width="{WD}" data-height="{HT}" style="z-index:{z}"></div>' for i, (c, s, d, k_, z) in enumerate(SCENES))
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
print(f"{V}: {TOTAL}s, {len(SCENES)} scenes, {len(items)} captions")
for c, s, d, _, _ in SCENES: print(f"  {c:9s} {s:6.2f} -> {s + d:6.2f}")
