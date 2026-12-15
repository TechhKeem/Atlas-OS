"""LBIR Instagram reel, illustrated (2026-12-15). Talking head + FK illustrations on every story beat:
  Amanda: family card (5 icons, diagnosis) -> full-screen policy -> $343,000 tax-free check -> where the money went (family /
  treatment buckets) -> her real story.  Basim: real story -> full-screen flight + heart + wife's shield -> paychecks kept
  coming while off work.  Heather: real story -> $220,000 card -> conventional + alternative treatment.  Christmas gift swap
  (video game / shoes -> living benefits policy).  Recap of the three checks, then COMMENT / PLAN.
Camera (talking-head brand edits): open zoom 1.0->1.10 over 0-3 s, reflective pushes that snap out on the realization,
hard cuts closer/wide through the final explanation; punch-ins 1.0/1.08 at other cuts. Voice only; title, black-and-white
open and riser are added after the render (render.sh).
"""
import json, os, re, shutil
E = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(E); W_ = os.path.join(R, "work"); HF = os.path.join(E, "hf")
MAP = json.load(open(os.path.join(W_, "map.json"))); IV = MAP["iv"]; TOTAL = MAP["total"]
WORDS = json.load(open(os.path.join(R, "..", "lbir-ad", "transcripts", "raw.json")))["words"]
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
    .glass {{ background: linear-gradient(140deg, rgba(92,165,129,0.93), rgba(32,37,45,0.95)); border: 2px solid rgba(255,255,255,0.36); border-radius: 30px; box-shadow: 0 18px 44px rgba(0,0,0,0.35); }}
    .bg {{ position: absolute; inset: 0; background: radial-gradient(120% 70% at 50% 30%, #2B3A3A 0%, {CHAR} 60%); }}
    .kick {{ font-weight: 800; font-size: 30px; letter-spacing: .16em; text-align: center; }}
    .disc {{ font-weight: 400; font-size: 28px; line-height: 1.3; color: rgba(255,255,255,0.9); background: rgba(32,37,45,0.8); padding: 6px 14px; border-radius: 12px; display: inline-block; }}
    .lbl {{ font-weight: 800; font-size: 34px; letter-spacing: .06em; text-align: center; }}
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


def fade_io(d, sel="#root", fin=0.14, fout=0.14):
    return (f'    tl.fromTo("{sel}", {{ opacity: 0 }}, {{ opacity: 1, duration: {fin} }}, 0);\n'
            f'    tl.to("{sel}", {{ opacity: 0, duration: {fout} }}, {d - fout:.2f});\n')


def pop(sel, t, d=0.32, y=20):
    return f'    tl.fromTo("{sel}", {{ opacity: 0, y: {y}, scale: 0.9 }}, {{ opacity: 1, y: 0, scale: 1, duration: {d}, ease: "back.out(1.8)" }}, {max(0, t):.2f});\n'


def count(sel, t, to, d=0.9, prefix="$", sep=True):
    fmt = "Math.round(o.v).toLocaleString('en-US')" if sep else "Math.round(o.v)"
    return (f'    {{ const o = {{ v: 0 }}; const el = document.querySelector("{sel}"); el.textContent = "{prefix}0";\n'
            f'      tl.to(o, {{ v: {to}, duration: {d}, ease: "power2.out", onUpdate: () => el.textContent = "{prefix}" + {fmt} }}, {t:.2f}); }}\n')


# ---------- icons (stroke style, white / sage) ----------
def person(c=WHITE, s=1.0):
    return (f'<svg width="{int(70*s)}" height="{int(100*s)}" viewBox="0 0 70 100"><circle cx="35" cy="22" r="17" fill="{c}"/>'
            f'<path d="M6 98 Q6 50 35 48 Q64 50 64 98 Z" fill="{c}"/></svg>')


HOUSE = f'<svg width="150" height="140" viewBox="0 0 150 140"><path d="M12 66 L75 12 L138 66" fill="none" stroke="{WHITE}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/><rect x="30" y="62" width="90" height="70" rx="6" fill="none" stroke="{WHITE}" stroke-width="10"/><rect x="62" y="90" width="26" height="42" fill="{SAGE_L}"/></svg>'
CROSS = f'<svg width="140" height="140" viewBox="0 0 140 140"><rect x="8" y="8" width="124" height="124" rx="26" fill="none" stroke="{WHITE}" stroke-width="10"/><path d="M70 34 V106 M34 70 H106" stroke="{SAGE_L}" stroke-width="18" stroke-linecap="round"/></svg>'
SHIELD = f'<svg width="200" height="230" viewBox="0 0 200 230"><path d="M100 10 L184 42 V112 Q184 180 100 222 Q16 180 16 112 V42 Z" fill="rgba(92,165,129,0.25)" stroke="{SAGE_L}" stroke-width="10" stroke-linejoin="round"/><path d="M62 116 L90 144 L142 88" fill="none" stroke="{WHITE}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>'
PLANE = f'<svg width="120" height="120" viewBox="0 0 120 120"><path d="M60 6 C66 6 68 14 68 22 V46 L112 72 V84 L68 70 V96 L84 108 V116 L60 110 L36 116 V108 L52 96 V70 L8 84 V72 L52 46 V22 C52 14 54 6 60 6 Z" fill="{WHITE}"/></svg>'
HEART = f'<svg width="150" height="135" viewBox="0 0 150 135"><path d="M75 128 C20 88 6 62 6 40 C6 20 22 6 42 6 C56 6 68 14 75 26 C82 14 94 6 108 6 C128 6 144 20 144 40 C144 62 130 88 75 128 Z" fill="{SAGE_L}"/></svg>'
GIFT = f'<svg width="200" height="200" viewBox="0 0 200 200"><rect x="20" y="86" width="160" height="104" rx="10" fill="none" stroke="{WHITE}" stroke-width="10"/><rect id="lid" x="10" y="56" width="180" height="36" rx="8" fill="{SAGE}" stroke="{WHITE}" stroke-width="8"/><path d="M100 56 V190" stroke="{WHITE}" stroke-width="10"/><path d="M100 56 C70 10 40 30 60 56 M100 56 C130 10 160 30 140 56" fill="none" stroke="{WHITE}" stroke-width="8"/></svg>'
PAD = f'<svg width="170" height="110" viewBox="0 0 170 110"><path d="M40 14 H130 C156 14 166 40 162 70 C158 100 138 104 124 86 L112 72 H58 L46 86 C32 104 12 100 8 70 C4 40 14 14 40 14 Z" fill="none" stroke="{WHITE}" stroke-width="9"/><path d="M44 38 V64 M31 51 H57" stroke="{WHITE}" stroke-width="9" stroke-linecap="round"/><circle cx="118" cy="44" r="7" fill="{WHITE}"/><circle cx="134" cy="58" r="7" fill="{WHITE}"/></svg>'
SHOE = f'<svg width="190" height="110" viewBox="0 0 190 110"><path d="M10 92 V40 C10 30 18 22 30 24 L62 30 C72 50 96 56 120 58 C156 60 180 70 180 88 V92 Z" fill="none" stroke="{WHITE}" stroke-width="9" stroke-linejoin="round"/><path d="M10 92 H180" stroke="{WHITE}" stroke-width="12" stroke-linecap="round"/></svg>'
STRIKE = f'<svg class="x" width="190" height="130" viewBox="0 0 190 130" style="position:absolute; left:50%; top:50%; transform:translate(-50%,-50%)"><path d="M12 118 L178 12" stroke="#E07A6A" stroke-width="12" stroke-linecap="round" stroke-dasharray="200" stroke-dashoffset="200" class="xs"/></svg>'

# ---------- 1. Amanda family card (top band; after the title clears) ----------
a, b = 3.05, ws(15) - 0.05
icons = "".join(f'<div class="kid" style="display:inline-block; margin:0 6px; opacity:0">{person(SAGE_L if k == 0 else WHITE, 0.82 if k == 0 else 0.62)}</div>' for k in range(6))
add("fam", a, b - a, f'''    <div class="glass" id="g" style="position:absolute; left:80px; right:80px; top:150px; height:400px; text-align:center; padding-top:26px">
      <div class="kick">AMANDA · 33 · NURSE</div>
      <div style="margin-top:18px; height:110px; display:flex; justify-content:center; align-items:flex-end">{icons}</div>
      <div class="lbl" style="margin-top:12px">WIFE &amp; <span class="hl">MOM OF 5</span></div>
      <div id="dx" class="lbl" style="margin-top:10px; font-size:44px; opacity:0">DIAGNOSED: <span class="hl">THORACIC CANCER</span></div></div>''',
    fade_io(b - a) + pop("#g", 0, 0.3) + "".join(pop(f".kid:nth-child({k+1})", 0.12 + 0.08 * k, 0.26, 14) for k in range(6))
    + pop("#dx", max(0.4, ws(11) - a), 0.3), z=6)

# ---------- 2. Full-screen: policy -> tax-free check $343,000 ----------
a, b = ws(15) - 0.05, we(34) + 0.25
add("policy", a, b - a, f'''    <div class="bg"></div>
    <div class="kick hl" style="position:absolute; left:0; right:0; top:170px">HOW AMANDA GOT PAID</div>
    <div id="doc" style="position:absolute; left:110px; top:300px; width:330px; height:430px; background:#F6F7F9; border-radius:22px; box-shadow:0 20px 50px rgba(0,0,0,.45); padding:34px 30px; color:{CHAR}">
      <div style="font-weight:800; font-size:34px; line-height:1.1">LIFE<br>INSURANCE</div>
      <div style="height:12px; background:#C1C4C8; border-radius:6px; margin-top:26px"></div><div style="height:12px; width:80%; background:#C1C4C8; border-radius:6px; margin-top:14px"></div>
      <div style="height:12px; background:#C1C4C8; border-radius:6px; margin-top:14px"></div><div style="height:12px; width:60%; background:#C1C4C8; border-radius:6px; margin-top:14px"></div>
      <div id="rib" style="margin-top:40px; background:{SAGE}; color:{WHITE}; font-weight:800; font-size:30px; padding:12px 10px; border-radius:12px; text-align:center">LIVING BENEFITS</div></div>
    <svg id="arr" style="position:absolute; left:462px; top:470px" width="150" height="80" viewBox="0 0 150 80"><path d="M6 40 H120 M96 14 L130 40 L96 66" fill="none" stroke="{SAGE_L}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="230" stroke-dashoffset="230" id="ap"/></svg>
    <div id="dx2" class="lbl" style="position:absolute; left:470px; width:150px; top:560px; font-size:28px; line-height:1.15; opacity:0">CANCER<br>DIAGNOSIS</div>
    <div id="chk" style="position:absolute; left:630px; top:340px; width:360px; height:360px; border-radius:26px; border:3px solid rgba(255,255,255,.5); background:linear-gradient(150deg, {SAGE}, #2E5A47); padding:30px 26px; text-align:left">
      <div style="font-weight:800; font-size:26px; letter-spacing:.14em">PAY TO</div><div style="font-weight:800; font-size:40px">AMANDA</div>
      <div id="amt" style="font-weight:800; font-size:62px; margin-top:26px; white-space:nowrap">$343,000</div>
      <div style="height:4px; background:rgba(255,255,255,.6); margin-top:10px"></div><div style="font-weight:800; font-size:24px; letter-spacing:.1em; margin-top:12px">WHILE SHE'S ALIVE</div></div>
    <div id="tf" style="position:absolute; left:0; right:0; top:800px; text-align:center"><span style="display:inline-block; border:6px solid {SAGE_L}; color:{SAGE_L}; border-radius:18px; padding:8px 30px; font-weight:800; font-size:96px; transform:rotate(-4deg)">TAX-FREE</span></div>
    <div style="position:absolute; left:80px; right:80px; top:1500px; text-align:center"><span class="disc">Benefits and tax treatment vary by policy, insurer and state.</span></div>''',
    fade_io(b - a) + pop("#doc", 0.05, 0.4, 30) + pop("#rib", max(0.3, ws(21) - a), 0.3, 0)
    + f'    tl.to("#ap", {{ strokeDashoffset: 0, duration: 0.4, ease: "power2.out" }}, {max(0.6, ws(23) - a - 0.3):.2f});\n'
    + pop("#dx2", max(0.6, ws(23) - a - 0.3), 0.3, 8) + pop("#chk", max(0.9, ws(23) - a), 0.4, 30)
    + pop("#tf", max(1.0, ws(26) - a), 0.3, 0) + count("#amt", max(1.2, ws(33) - a), 343000, 0.9), z=6)

# ---------- 3. Where the money went (top band) - reflective push runs underneath ----------
a, b = ws(35) - 0.05, we(60) + 0.15
add("went", a, b - a, f'''    <div class="glass" id="g" style="position:absolute; left:80px; right:80px; top:150px; height:400px; padding:26px 40px">
      <div class="kick" id="k1">UNABLE TO WORK. THE CHECK COVERED:</div>
      <div style="display:flex; justify-content:space-around; margin-top:26px">
        <div id="b1" style="text-align:center; opacity:0">{HOUSE}<div class="lbl" style="margin-top:12px">HER <span class="hl">FAMILY</span></div></div>
        <div id="b2" style="text-align:center; opacity:0">{CROSS}<div class="lbl" style="margin-top:12px">HER <span class="hl">TREATMENT</span></div></div></div></div>''',
    fade_io(b - a) + pop("#g", 0, 0.3) + pop("#b1", max(0.3, ws(48) - a), 0.32) + pop("#b2", max(0.6, ws(53) - a), 0.32), z=6)

# ---------- 4. Proof cards (his testimonial screenshots) ----------
def proof(cid, a, b, img, kick, src):
    add(cid, a, b - a, f'''    <div style="position:absolute; inset:0; background:{CHAR}"></div>
    <div class="hl" style="position:absolute; left:0; right:0; top:150px; text-align:center; font-weight:800; font-size:44px; letter-spacing:.14em">{kick}</div>
    <div style="position:absolute; left:0; right:0; top:230px; height:930px; display:flex; justify-content:center; align-items:flex-start">
      <img id="im" src="assets/{img}" style="height:900px; border-radius:26px; box-shadow:0 24px 60px rgba(0,0,0,0.5); border:3px solid rgba(255,255,255,0.5)"/></div>
    <div style="position:absolute; left:80px; right:80px; top:1500px; text-align:center"><span class="disc">Policyholder story as published by {src}.</span></div>''',
        fade_io(b - a, fin=0.12, fout=0.12) + f'    tl.fromTo("#im", {{ scale: 0.94 }}, {{ scale: 1.0, duration: {b - a:.2f}, ease: "none" }}, 0);', z=5)


proof("pa", ws(61) - 0.05, we(71) + 0.1, "p_amanda.png", "AMANDA'S REAL STORY", "Alliance Group")
proof("pb", ws(72) - 0.05, ws(77) - 0.05, "p_basim.png", "BASIM'S REAL STORY", "National Life Group")
proof("pc", ws(126) - 0.05, we(136) + 0.1, "p_heather.png", "HEATHER'S REAL STORY", "Alliance Group")

# ---------- 5. Full-screen: Basim - pilot, heart attack after a 36-hour flight, wife's policy ----------
a, b = ws(77) - 0.05, we(101) + 0.2
add("basim", a, b - a, f'''    <div class="bg"></div>
    <div class="kick hl" style="position:absolute; left:0; right:0; top:170px">BASIM · PILOT</div>
    <svg style="position:absolute; left:90px; top:300px" width="900" height="300" viewBox="0 0 900 300"><path id="route" d="M20 260 Q450 -60 880 260" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="6" stroke-dasharray="18 16"/></svg>
    <div id="pl" style="position:absolute; left:0; top:0; width:120px; height:120px">{PLANE}</div>
    <div id="hrs" style="position:absolute; left:0; right:0; top:470px; text-align:center; opacity:0"><span id="hn" style="font-weight:800; font-size:120px">0</span><span style="font-weight:800; font-size:56px"> HOUR FLIGHT</span></div>
    <div id="ht" style="position:absolute; left:0; right:0; top:660px; text-align:center; opacity:0">{HEART}</div>
    <svg style="position:absolute; left:90px; top:820px" width="900" height="160" viewBox="0 0 900 160"><path id="ecg" d="M0 90 H300 L330 90 L350 20 L380 150 L410 60 L430 90 H900" fill="none" stroke="{SAGE_L}" stroke-width="8" stroke-linejoin="round" stroke-dasharray="1100" stroke-dashoffset="1100"/></svg>
    <div id="ha" class="lbl" style="position:absolute; left:0; right:0; top:990px; font-size:56px; opacity:0">MASSIVE <span class="hl">HEART ATTACK</span></div>
    <div id="sh" style="position:absolute; inset:0; background:#20252D; opacity:0"><div style="position:absolute; left:0; right:0; top:330px; text-align:center">{SHIELD}</div>
      <div class="lbl" style="position:absolute; left:60px; right:60px; top:600px; font-size:54px; line-height:1.2">HIS WIFE MADE SURE HE HAD<br><span class="hl">LIVING BENEFITS</span></div></div>''',
    fade_io(b - a)
    + f'    gsap.set("#pl", {{ x: 90, y: 520, rotation: 45 }});\n'
    + f'    {{ const fp = {{ p: 0 }}; tl.to(fp, {{ p: 1, duration: {max(1.5, ws(89) - a - 0.2):.2f}, ease: "none", onUpdate: () => {{ const p = fp.p; const x = 20 + 860 * p, y = 260 - 640 * p * (1 - p); const ang = Math.atan2(-(1 - 2 * p) * 640, 860) * 180 / Math.PI; gsap.set("#pl", {{ x: 90 + x - 60, y: 300 + y - 60, rotation: 90 + ang }}); }} }}, 0.1); }}\n'
    + pop("#ha", max(0.4, ws(81) - a), 0.3, 10) + pop("#ht", max(0.4, ws(82) - a), 0.3, 0)
    + f'    tl.to("#ecg", {{ strokeDashoffset: 0, duration: 0.8, ease: "power1.inOut" }}, {max(0.4, ws(81) - a):.2f});\n'
    + f'    tl.fromTo("#ht", {{ scale: 1 }}, {{ scale: 1.15, duration: 0.25, yoyo: true, repeat: 3, ease: "sine.inOut" }}, {max(0.8, ws(83) - a):.2f});\n'
    + pop("#hrs", max(0.8, ws(85) - a), 0.3, 0) + count("#hn", max(0.9, ws(86) - a), 36, 0.6, prefix="", sep=False)
    + f'    tl.to("#sh", {{ opacity: 1, duration: 0.25 }}, {max(1.6, ws(90) - a):.2f});\n' + pop("#sh svg", max(1.7, ws(90) - a + 0.1), 0.35, 0), z=6)

# ---------- 6. Basim's paychecks kept coming (top band) ----------
a, b = ws(102) - 0.05, we(125) + 0.2
bars = "".join(f'<div class="bar" style="width:84px; height:150px; margin:0 10px; border-radius:12px; background:{WHITE}; position:relative"><div class="fill" style="position:absolute; inset:0; border-radius:12px; background:{SAGE_L}; opacity:0"></div></div>' for k in range(6))
add("income", a, b - a, f'''    <div class="glass" id="g" style="position:absolute; left:80px; right:80px; top:150px; height:400px; padding:26px 30px; text-align:center">
      <div class="kick">BASIM · <span class="hl">TAX-FREE CHECK</span></div>
      <div style="display:flex; justify-content:center; align-items:flex-end; margin-top:30px">{bars}</div>
      <div style="display:flex; justify-content:center; margin-top:14px"><div class="lbl" style="width:312px">WORKING</div><div class="lbl" id="ow" style="width:312px; opacity:0">OFF WORK</div></div>
      <div id="rp" class="lbl hl" style="margin-top:6px; opacity:0">INCOME REPLACED</div></div>''',
    fade_io(b - a) + pop("#g", 0, 0.3)
    + f'    tl.to(".bar:nth-child(n+4)", {{ backgroundColor: "rgba(255,255,255,0.12)", duration: 0.3 }}, {max(0.5, ws(117) - a):.2f});\n'
    + pop("#ow", max(0.5, ws(117) - a), 0.25, 0)
    + "".join(f'    tl.fromTo(".bar:nth-child({k}) .fill", {{ opacity: 0, scaleY: 0, transformOrigin: "50% 100%" }}, {{ opacity: 1, scaleY: 1, duration: 0.3, ease: "power2.out" }}, {max(0.9, ws(123) - a) + 0.12 * (k - 4):.2f});\n' for k in (4, 5, 6))
    + pop("#rp", max(1.0, ws(124) - a), 0.3, 0), z=6)

# ---------- 7. Heather $220,000 (top band) ----------
a, b = ws(137) - 0.05, we(154) + 0.2
add("heather", a, b - a, f'''    <div class="glass" id="g" style="position:absolute; left:80px; right:80px; top:150px; height:400px; text-align:center; padding-top:28px">
      <div class="kick">HEATHER · COLON CANCER</div>
      <div id="amt" style="font-weight:800; font-size:170px; line-height:1.05; margin-top:10px">$220,000</div>
      <div class="lbl" style="font-size:52px">TAX-FREE <span class="hl">CHECK</span></div>
      <div style="margin-top:10px"><span class="disc" style="background:rgba(32,37,45,0.55)">Benefits and tax treatment vary by policy, insurer and state.</span></div></div>''',
    fade_io(b - a) + pop("#g", 0, 0.3) + count("#amt", max(0.3, ws(144) - a - 0.2), 220000, 0.8), z=6)

# ---------- 8. Heather's treatment choices (top band) ----------
a, b = ws(155) - 0.05, we(176) + 0.2
def pill(i, t): return f'<div id="t{i}" style="opacity:0; display:flex; align-items:center; justify-content:center; margin-top:18px"><svg width="70" height="70" viewBox="0 0 70 70"><circle cx="35" cy="35" r="31" fill="{SAGE}"/><path d="M20 36 L31 47 L51 25" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg><div class="lbl" style="margin-left:22px; font-size:46px; text-align:left">{t}</div></div>'
add("treat", a, b - a, f'''    <div class="glass" id="g" style="position:absolute; left:80px; right:80px; top:150px; height:400px; padding:30px 40px">
      <div class="kick">IN HEATHER'S OWN WORDS, SHE COULD AFFORD</div>
      <div style="margin-top:22px">{pill(1, 'CONVENTIONAL <span class="hl">TREATMENT</span>')}{pill(2, 'ALTERNATIVE <span class="hl">TREATMENT</span>')}</div></div>''',
    fade_io(b - a) + pop("#g", 0, 0.3) + pop("#t1", max(0.4, ws(168) - a), 0.3, 0) + pop("#t2", max(0.8, ws(173) - a), 0.3, 0), z=6)

# ---------- 9. Christmas gift swap (top band) - reflective push, snap out on "Get yourself..." ----------
a, b = ws(177) - 0.05, we(207) + 0.25
def item(i, svg, t): return f'<div id="i{i}" style="opacity:0; text-align:center; position:relative; width:250px"><div style="position:relative; height:140px; display:flex; align-items:center; justify-content:center">{svg}{STRIKE}</div><div class="lbl" style="font-size:30px">{t}</div></div>'
add("xmas", a, b - a, f'''    <div class="glass" id="g" style="position:absolute; left:80px; right:80px; top:150px; height:400px; padding:26px 20px">
      <div class="kick">A GIFT FOR YOUR FAMILY THIS <span class="hl">CHRISTMAS</span></div>
      <div id="row" style="display:flex; justify-content:space-around; margin-top:36px">{item(1, PAD, 'ANOTHER VIDEO GAME')}{item(2, SHOE, 'ANOTHER PAIR OF SHOES')}</div>
      <div id="win" style="position:absolute; inset:0; display:flex; align-items:center; justify-content:center; opacity:0">
        <div id="gb">{GIFT}</div><div style="margin-left:30px"><div class="lbl" style="font-size:50px; text-align:left">LIFE INSURANCE</div><div class="lbl hl" style="font-size:50px; text-align:left">+ LIVING BENEFITS</div></div></div></div>''',
    fade_io(b - a) + pop("#g", 0, 0.3) + pop("#i1", max(0.4, ws(193) - a), 0.28, 10) + pop("#i2", max(0.6, ws(196) - a), 0.28, 10)
    + f'    tl.to("#i1 .xs", {{ strokeDashoffset: 0, duration: 0.25 }}, {max(0.7, ws(195) - a):.2f});\n'
    + f'    tl.to("#i2 .xs", {{ strokeDashoffset: 0, duration: 0.25 }}, {max(0.9, ws(198) - a):.2f});\n'
    + f'    tl.to("#row", {{ opacity: 0, duration: 0.15 }}, {max(1.0, ws(199) - a - 0.05):.2f});\n'
    + f'    tl.to("#win", {{ opacity: 1, duration: 0.2 }}, {max(1.05, ws(199) - a):.2f});\n'
    + f'    tl.fromTo("#gb", {{ scale: 0.6, rotation: -8 }}, {{ scale: 1, rotation: 0, duration: 0.4, ease: "back.out(2)" }}, {max(1.05, ws(199) - a):.2f});\n'
    + f'    tl.to("#lid", {{ y: -26, rotation: -10, transformOrigin: "0% 100%", duration: 0.3, ease: "power2.out" }}, {max(1.3, ws(202) - a):.2f});\n', z=6)

# ---------- 10. Recap of the three checks (top band) ----------
a, b = ws(221) - 0.05, ws(241) - 0.05
def mini(i, n, v, l): return f'<div id="m{i}" style="opacity:0; flex:1; margin:0 10px; text-align:center; background:rgba(32,37,45,.55); border-radius:20px; padding:18px 6px"><div class="kick" style="font-size:28px">{n}</div><div style="font-weight:800; font-size:{60 if len(v) < 9 else 56}px; margin-top:8px; white-space:nowrap">{v}</div><div class="lbl hl" style="font-size:28px; margin-top:6px">{l}</div></div>'
add("recap", a, b - a, f'''    <div class="glass" id="g" style="position:absolute; left:80px; right:80px; top:150px; height:400px; padding:26px 20px">
      <div class="kick">ALL REAL PEOPLE. ALL <span class="hl">LIVING BENEFITS</span>.</div>
      <div style="display:flex; margin-top:34px">{mini(1, 'AMANDA', '$343K', 'TAX-FREE')}{mini(2, 'BASIM', 'INCOME', 'REPLACED')}{mini(3, 'HEATHER', '$220K', 'TAX-FREE')}</div></div>''',
    fade_io(b - a) + pop("#g", 0, 0.3) + "".join(pop(f"#m{k}", 0.25 + 0.2 * k, 0.3) for k in (1, 2, 3)), z=6)

# ---------- 11. CTA: COMMENT / PLAN (bold in glass, top band) ----------
a, b = ws(241) - 0.05, TOTAL
add("cta", a, b - a, f'''    <div class="glass" id="g" style="position:absolute; left:90px; right:90px; top:110px; height:460px; text-align:center; padding-top:22px">
      <div class="kick" style="font-size:28px">PROTECT YOUR FAMILY BEFORE YOU NEED IT</div>
      <div style="font-weight:800; font-size:92px; line-height:1; margin-top:14px">COMMENT</div>
      <div class="hl" style="font-weight:800; font-size:200px; line-height:.95">PLAN</div>
      <div style="font-weight:800; font-size:30px; margin-top:8px">for my free retirement quiz · hello.financekeem.com</div></div>''',
    pop("#g", 0, 0.35), z=7)

# ---------- captions: bold caps under his chin; hidden while a full-screen card owns the screen? no, they run under ----------
toks = []
for w in WORDS:
    t = w["text"]
    if toks and (t.startswith(",") or t.startswith("-")): toks[-1]["text"] += t; toks[-1]["end"] = w["end"]; continue
    toks.append(dict(w))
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
caps = "\n".join(f'    <div class="cap clip" id="cp{k}" data-start="{s:.3f}" data-duration="{e - s:.3f}" data-track-index="0"><span>{t}</span></div>' for k, (s, e, t) in enumerate(items))
add("captions", 0, TOTAL, caps, """    document.querySelectorAll(".cap span").forEach(el => { let s = 84; el.style.fontSize = s + "px"; while (el.offsetWidth > 860 && s > 40) { s -= 2; el.style.fontSize = s + "px"; } });
""" + "\n".join(f'    tl.fromTo("#cp{k}", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.06 }}, {s:.3f});' for k, (s, e, t) in enumerate(items)),
    f"""    .cap {{ position: absolute; left: 110px; width: 860px; top: 1350px; text-align: center; }}
    .cap span {{ display: inline-block; white-space: nowrap; padding: 6px 20px; border-radius: 18px; background: rgba(32,37,45,0.6); font-weight: 800; line-height: 1.1;
                 -webkit-text-stroke: 3px {CHAR}; paint-order: stroke fill; }}
    .cap em {{ font-style: normal; color: {SAGE_L}; }}""", z=9, kind="captions")

# ---------- camera ----------
cuts, off = [], 0.0
for a_, b_ in IV[:-1]:
    off += b_ - a_; cuts.append(round(off, 3))
PUSH = [(ws(35), ws(61)), (ws(177), ws(199))]        # reflective set-ups; snap out on the realization
FINAL = ws(221)                                       # final explanation: hard cuts closer / wide
HARD = [ws(221), ws(226), ws(237), ws(241), ws(248)]
pj = ['      tl.set("#main", { scale: 1.0, transformOrigin: "50% 60%" }, 0);',
      '      tl.to("#main", { scale: 1.10, duration: 3.0, ease: "sine.inOut" }, 0);',
      '      tl.set("#main", { scale: 1.0 }, 3.0);']
k = 0
for t in cuts:
    if t < 3.05 or t >= FINAL - 0.05 or any(p0 - 0.05 <= t <= p1 + 0.3 for p0, p1 in PUSH): continue
    pj.append(f'      tl.set("#main", {{ scale: {1.08 if k % 2 == 0 else 1.0} }}, {t:.3f});'); k += 1
for p0, p1 in PUSH:
    pj.append(f'      tl.fromTo("#main", {{ scale: 1.0 }}, {{ scale: {min(1.12, 1 + 0.04 * (p1 - p0)):.3f}, duration: {p1 - p0:.2f}, ease: "none" }}, {p0:.3f});')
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
json.dump(dict(total=TOTAL, captions=items, scenes=SCENES, cuts=cuts), open(os.path.join(W_, "layout.json"), "w"), indent=1)
print(f"{TOTAL}s, {len(SCENES)} scenes, {len(items)} captions")
for c, s, d, _, _ in SCENES: print(f"  {c:9s} {s:6.2f} -> {s + d:6.2f}")
