"""All-graphic reel (2026-12-23): "She Retired at 62. And Actually Used It." No footage, no voice: an illustrated story
of Linda (hypothetical) turning her savings into a monthly paycheck and spending her retirement living, in FK colours
and Outfit. Scenes: hook -> 30 years saving, scared to touch it -> paycheck card (SS + private pension account) ->
a year of using it (calendar: Italy, grandkids, garden, road trip, Christmas; paycheck arrives each month) ->
quotable closer -> COMMENT PLAN. Hypothetical numbers + compliance lines on screen. Usage: python build.py
"""
import os, shutil
H = os.path.dirname(os.path.abspath(__file__)); HF = os.path.join(H, "hf")
os.makedirs(os.path.join(HF, "assets", "fonts"), exist_ok=True)
FONTS = os.path.join(H, "..", "..", "tools", "fonts")
for w in (300, 400, 800): shutil.copy(os.path.join(FONTS, f"outfit-latin-{w}-normal.woff2"), os.path.join(HF, "assets", "fonts"))
SAGE, SAGE_L, CHAR, WHITE, PLAT, SOFT = "#5CA581", "#8FD6AE", "#20252D", "#FFFFFF", "#C1C4C8", "#F6F7F9"
SKIN, HAIR, GOLD = "#B9805A", "#E3E5E8", "#F2D06B"
T = 26.0
FACES = "".join(f"@font-face {{ font-family: 'Outfit'; font-weight: {w}; src: url('assets/fonts/outfit-latin-{w}-normal.woff2') format('woff2'); }}\n" for w in (300, 400, 800))

LINDA = f'''<svg id="linda" width="380" height="640" viewBox="0 0 380 640">
  <ellipse cx="190" cy="626" rx="120" ry="12" fill="rgba(0,0,0,.25)"/>
  <path d="M150 470 L140 610 M230 470 L240 610" stroke="{SKIN}" stroke-width="22" stroke-linecap="round"/>
  <path d="M128 612 h34 M218 612 h34" stroke="{CHAR}" stroke-width="16" stroke-linecap="round"/>
  <path d="M120 250 Q190 215 260 250 L300 500 Q190 530 80 500 Z" fill="{SAGE}"/>
  <path d="M120 250 Q190 215 260 250 L262 300 Q190 280 118 300 Z" fill="#4E8F70"/>
  <path id="armL" d="M128 262 Q80 330 92 410" stroke="{SKIN}" stroke-width="22" fill="none" stroke-linecap="round"/>
  <g id="armR"><path d="M252 262 Q320 220 330 150" stroke="{SKIN}" stroke-width="22" fill="none" stroke-linecap="round"/><circle cx="331" cy="140" r="15" fill="{SKIN}"/></g>
  <rect x="172" y="200" width="36" height="40" rx="12" fill="{SKIN}"/>
  <circle cx="190" cy="160" r="62" fill="{SKIN}"/>
  <path d="M126 160 Q122 86 190 84 Q258 86 254 160 Q246 118 190 112 Q134 118 126 160 Z" fill="{HAIR}"/>
  <circle cx="190" cy="82" r="26" fill="{HAIR}"/>
  <circle cx="168" cy="160" r="6" fill="{CHAR}"/><circle cx="212" cy="160" r="6" fill="{CHAR}"/>
  <path d="M156 146 q12 -8 24 0 M200 146 q12 -8 24 0" stroke="{CHAR}" stroke-width="3" fill="none"/>
  <path d="M168 186 Q190 206 212 186" stroke="{CHAR}" stroke-width="6" fill="none" stroke-linecap="round"/>
  <circle cx="152" cy="180" r="9" fill="#D98C7A" opacity=".5"/><circle cx="228" cy="180" r="9" fill="#D98C7A" opacity=".5"/>
</svg>'''
S = f'stroke="{WHITE}" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"'
ICONS = {
    "plane": f'<svg width="220" height="220" viewBox="0 0 120 120"><path d="M14 66 L106 30 L74 98 L60 72 Z" {S}/><path d="M60 72 L106 30" {S}/></svg>',
    "kids": f'<svg width="260" height="220" viewBox="0 0 150 120">' + "".join(f'<circle cx="{x}" cy="{50-s*14}" r="{11+s*3}" fill="{c}"/><path d="M{x-16-s*3} 112 Q{x-16-s*3} {72-s*14} {x} {70-s*14} Q{x+16+s*3} {72-s*14} {x+16+s*3} 112 Z" fill="{c}"/>' for x, s, c in ((32, 0, WHITE), (75, 1, SAGE_L), (118, 0, WHITE))) + '</svg>',
    "garden": f'<svg width="220" height="220" viewBox="0 0 120 120"><path d="M60 110 V56" {S}/><path d="M60 80 Q36 76 30 56 Q52 56 60 76" fill="{SAGE_L}"/><path d="M60 72 Q84 68 90 48 Q68 48 60 68" fill="{SAGE_L}"/>' + "".join(f'<circle cx="{60+18*__import__("math").cos(a*1.2566)}" cy="{38+18*__import__("math").sin(a*1.2566)}" r="11" fill="{GOLD}"/>' for a in range(5)) + f'<circle cx="60" cy="38" r="10" fill="{WHITE}"/></svg>',
    "car": f'<svg width="240" height="200" viewBox="0 0 130 110"><path d="M12 76 V58 L28 34 H92 L112 58 V76 Z" {S}/><circle cx="36" cy="80" r="12" fill="{SAGE_L}"/><circle cx="92" cy="80" r="12" fill="{SAGE_L}"/><path d="M34 38 L42 58 H86" {S}/><path d="M0 100 H130" stroke="{PLAT}" stroke-width="5" stroke-dasharray="14 10"/></svg>',
    "tree": f'<svg width="200" height="230" viewBox="0 0 110 126"><path d="M55 8 L88 58 H70 L96 96 H14 L40 58 H22 Z" fill="{SAGE}" stroke="{WHITE}" stroke-width="5" stroke-linejoin="round"/><rect x="47" y="96" width="16" height="20" fill="{WHITE}"/><circle cx="55" cy="8" r="8" fill="{GOLD}"/><circle cx="44" cy="70" r="5" fill="{GOLD}"/><circle cx="66" cy="82" r="5" fill="{WHITE}"/><circle cx="58" cy="50" r="5" fill="{WHITE}"/><rect x="2" y="102" width="26" height="20" rx="3" fill="#D98C7A"/><rect x="82" y="100" width="24" height="22" rx="3" fill="{SAGE_L}"/></svg>',
}
MONTHS = [("JAN", "plane", "TWO WEEKS<br>IN <span class=hl>ITALY</span>"), ("MAR", "kids", "GRANDKIDS<br><span class=hl>EVERY</span> WEEKEND"),
          ("JUN", "garden", "THE GARDEN<br>SHE <span class=hl>ALWAYS</span> WANTED"), ("SEP", "car", "ROAD TRIP<br>TO SEE <span class=hl>FAMILY</span>"),
          ("DEC", "tree", "CHRISTMAS<br>FOR <span class=hl>EVERYONE</span>")]
months_html = "".join(f'''<div class="mo" id="m{i}"><div class="mtop">{m}</div><div class="mic">{ICONS[ic]}</div><div class="mtx">{tx}</div></div>''' for i, (m, ic, tx) in enumerate(MONTHS))

html = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1080, height=1920" />
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>
{FACES}
* {{ margin: 0; padding: 0; box-sizing: border-box; }}
html, body {{ width: 1080px; height: 1920px; overflow: hidden; background: {CHAR}; }}
#root {{ position: relative; width: 1080px; height: 1920px; overflow: hidden; font-family: 'Outfit', sans-serif; color: {WHITE};
        background: radial-gradient(110% 60% at 50% 34%, #2E4A40 0%, {CHAR} 62%); }}
.sc {{ position: absolute; inset: 0; opacity: 0; }}
.hl {{ color: {SAGE_L}; }}
.glass {{ background: linear-gradient(140deg, rgba(92,165,129,0.93), rgba(32,37,45,0.95)); border: 2px solid rgba(255,255,255,0.36); border-radius: 34px; box-shadow: 0 22px 50px rgba(0,0,0,.4); }}
.big {{ font-weight: 800; text-transform: uppercase; line-height: .98; text-align: center; letter-spacing: -.01em; }}
.kick {{ font-weight: 800; font-size: 30px; letter-spacing: .18em; text-align: center; }}
.disc {{ position: absolute; left: 90px; right: 90px; text-align: center; font-weight: 400; font-size: 28px; line-height: 1.3; color: rgba(255,255,255,.82); }}
.titlebox {{ position: absolute; left: 50%; top: 260px; transform: translateX(-50%); background: {CHAR}; border-radius: 26px; padding: 26px 44px;
            font-weight: 800; font-size: 92px; line-height: 1.04; text-transform: uppercase; text-align: center; white-space: nowrap; box-shadow: 0 18px 40px rgba(0,0,0,.35); }}
.mo {{ position: absolute; left: 140px; top: 520px; width: 800px; height: 760px; border-radius: 40px; background: {SOFT}; color: {CHAR}; overflow: hidden; opacity: 0; box-shadow: 0 30px 70px rgba(0,0,0,.45); }}
.mtop {{ height: 150px; background: {SAGE}; color: {WHITE}; font-weight: 800; font-size: 92px; letter-spacing: .12em; text-align: center; line-height: 150px; }}
.mic {{ height: 330px; display: flex; align-items: center; justify-content: center; background: {CHAR}; margin: 30px; border-radius: 26px; }}
.mtx {{ font-weight: 800; font-size: 64px; line-height: 1.02; text-align: center; }}
.mtx .hl {{ color: {SAGE}; }}
.stamp {{ position: absolute; right: 170px; top: 1320px; transform: rotate(-8deg); border: 6px solid {SAGE_L}; color: {SAGE_L}; border-radius: 18px; padding: 8px 20px; font-weight: 800; font-size: 40px; letter-spacing: .06em; opacity: 0; }}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{T}" data-width="1080" data-height="1920">

  <!-- 1 hook: frame-0 title + Linda -->
  <div class="sc" id="s1" style="opacity:1">
    <div id="sun" style="position:absolute; left:640px; top:640px; width:300px; height:300px; border-radius:50%; background:radial-gradient(circle, {GOLD} 0%, rgba(242,208,107,.35) 45%, rgba(242,208,107,0) 70%)"></div>
    <div style="position:absolute; left:0; right:0; top:1460px; height:460px; background:linear-gradient(180deg, #3D6B57, #2A453A)"></div>
    <div id="lw" style="position:absolute; left:350px; top:860px; transform-origin:50% 100%">{LINDA}</div>
    <div class="titlebox" id="tb">She retired at 62.<br>And actually<br><span class="hl">used</span> it.</div>
  </div>

  <!-- 2 saving for 30 years, scared to spend it -->
  <div class="sc" id="s2">
    <div class="kick" style="position:absolute; left:0; right:0; top:330px">MOST PEOPLE SAVE FOR</div>
    <div class="big" style="position:absolute; left:0; right:0; top:390px; font-size:170px"><span id="yr">0</span> <span class="hl">YEARS</span></div>
    <div style="position:absolute; left:190px; right:190px; top:640px; height:560px; display:flex; align-items:flex-end; gap:18px">
      {''.join(f'<div class="bar" style="flex:1; height:{int(40 + i * 520 / 9)}px; background:linear-gradient(180deg, {SAGE_L}, {SAGE}); border-radius:12px 12px 4px 4px; transform-origin:bottom"></div>' for i in range(10))}
    </div>
    <div class="big" id="bal" style="position:absolute; left:0; right:0; top:1240px; font-size:120px">$850,000</div>
    <div class="big" id="scared" style="position:absolute; left:80px; right:80px; top:1400px; font-size:64px; opacity:0">…THEN THEY&rsquo;RE <span class="hl">SCARED</span> TO TOUCH IT.</div>
    <svg id="lock" width="150" height="180" viewBox="0 0 100 120" style="position:absolute; left:465px; top:860px; opacity:0"><path d="M24 54 V36 a26 26 0 0 1 52 0 V54" stroke="{WHITE}" stroke-width="10" fill="none"/><rect x="12" y="52" width="76" height="62" rx="12" fill="{CHAR}" stroke="{WHITE}" stroke-width="6"/><circle cx="50" cy="80" r="8" fill="{SAGE_L}"/></svg>
  </div>

  <!-- 3 Linda's paycheck -->
  <div class="sc" id="s3">
    <div class="big" style="position:absolute; left:60px; right:60px; top:300px; font-size:84px">LINDA TURNED HERS<br>INTO A <span class="hl">PAYCHECK</span>.</div>
    <div class="glass" id="pc" style="position:absolute; left:90px; right:90px; top:580px; height:650px; padding:44px 54px">
      <div class="kick" style="font-size:28px">LINDA&rsquo;S MONTHLY INCOME</div>
      <div class="row" style="display:flex; justify-content:space-between; font-weight:800; font-size:50px; margin-top:44px"><span>Social Security</span><span>$2,400</span></div>
      <div class="row" style="display:flex; justify-content:space-between; font-weight:800; font-size:50px; margin-top:26px"><span>Private pension account</span><span>$2,600</span></div>
      <div class="row" style="height:4px; background:rgba(255,255,255,.6); margin-top:34px"></div>
      <div class="row" style="text-align:center; margin-top:26px"><span id="tot" style="font-weight:800; font-size:170px; line-height:1">$5,000</span></div>
      <div class="row" style="text-align:center; font-weight:800; font-size:46px; letter-spacing:.06em" ><span class="hl">EVERY MONTH. FOR LIFE.</span></div>
    </div>
    <div class="disc" style="top:1270px">Hypothetical example for illustration only. Not investment advice. Guarantees are subject to the claims-paying ability of the issuing insurer.</div>
  </div>

  <!-- 4 a year of using it -->
  <div class="sc" id="s4">
    <div class="big" style="position:absolute; left:0; right:0; top:300px; font-size:110px">SO SHE <span class="hl">USED</span> IT.</div>
    {months_html}
    <div class="stamp" id="st">✓ PAYCHECK ARRIVED</div>
  </div>

  <!-- 5 closer -->
  <div class="sc" id="s5">
    <div class="big" id="q1" style="position:absolute; left:60px; right:60px; top:560px; font-size:100px">RETIREMENT ISN&rsquo;T<br>A NUMBER.</div>
    <div class="big" id="q2" style="position:absolute; left:60px; right:60px; top:860px; font-size:100px">IT&rsquo;S A LIFE<br>YOU <span class="hl">USE</span>.</div>
  </div>

  <!-- 6 CTA -->
  <div class="sc" id="s6">
    <div class="glass" id="cta" style="position:absolute; left:90px; right:90px; top:420px; height:720px; text-align:center; padding-top:54px">
      <div class="kick" style="font-size:30px">WANT TO KNOW YOUR PAYCHECK?</div>
      <div style="font-weight:800; font-size:110px; line-height:1; margin-top:40px">COMMENT</div>
      <div class="hl" style="font-weight:800; font-size:250px; line-height:.95">PLAN</div>
      <div style="font-weight:400; font-size:38px; margin-top:30px">for my free retirement quiz</div>
      <div style="font-weight:300; font-size:34px; margin-top:44px; letter-spacing:.06em"><b style="font-weight:800; color:{SAGE_L}">FK</b> MANAGEMENT</div>
    </div>
    <div class="disc" style="top:1180px">Hypothetical example for illustration only. Not investment advice.</div>
  </div>
</div>
<script>
const tl = gsap.timeline({{ paused: true }});
const scene = (id, a, b) => {{ if (id !== "#s1") tl.fromTo(id, {{ opacity: 0 }}, {{ opacity: 1, duration: .25 }}, a); tl.to(id, {{ opacity: 0, duration: .25 }}, b - .25); }};
// 1 hook (0-3.2): title on at frame 0, slow push + riser, Linda waves
scene("#s1", 0, 3.2);
tl.to("#s1", {{ scale: 1.08, duration: 3.2, ease: "sine.inOut", transformOrigin: "50% 45%" }}, 0);
tl.to("#armR", {{ rotation: -14, transformOrigin: "252px 262px", duration: .35, yoyo: true, repeat: 5, ease: "sine.inOut" }}, .3);
tl.fromTo("#sun", {{ y: 80, opacity: .5 }}, {{ y: -40, opacity: 1, duration: 3.2, ease: "sine.out" }}, 0);
// 2 saving (3.2-7.2)
scene("#s2", 3.2, 7.2);
{{ const o = {{ v: 0 }}; tl.to(o, {{ v: 30, duration: 1.4, ease: "power2.out", onUpdate: () => document.querySelector("#yr").textContent = Math.round(o.v) }}, 3.35); }}
tl.from(".bar", {{ scaleY: 0, duration: .5, stagger: .1, ease: "power3.out" }}, 3.35);
tl.to("#scared", {{ opacity: 1, duration: .25 }}, 5.2);
tl.fromTo("#lock", {{ opacity: 0, scale: .4 }}, {{ opacity: 1, scale: 1, duration: .35, ease: "back.out(2)" }}, 5.3);
tl.to(".bar", {{ opacity: .35, duration: .3 }}, 5.3);
tl.to("#bal", {{ x: 8, duration: .05, yoyo: true, repeat: 7 }}, 5.6);
// 3 paycheck (7.2-12)
scene("#s3", 7.2, 12.0);
tl.from("#pc", {{ y: 60, opacity: 0, duration: .4, ease: "power3.out" }}, 7.5);
tl.from("#pc .row", {{ opacity: 0, y: 20, duration: .3, stagger: .35 }}, 7.9);
{{ const o = {{ v: 0 }}; tl.to(o, {{ v: 5000, duration: .9, ease: "power2.out", onUpdate: () => document.querySelector("#tot").textContent = "$" + Math.round(o.v).toLocaleString("en-US") }}, 9.0); }}
// 4 the year (12-20.5): 5 months x 1.6 s, paycheck stamp each month
scene("#s4", 12.0, 20.5);
for (let i = 0; i < 5; i++) {{
  const a = 12.4 + i * 1.6;
  tl.fromTo("#m" + i, {{ opacity: 0, rotationX: -70, y: 40, transformPerspective: 1400, transformOrigin: "50% 0%" }}, {{ opacity: 1, rotationX: 0, y: 0, duration: .4, ease: "power3.out" }}, a);
  tl.fromTo("#st", {{ opacity: 0, scale: 1.6 }}, {{ opacity: 1, scale: 1, duration: .22, ease: "back.out(2)" }}, a + .55);
  if (i < 4) {{ tl.to("#m" + i, {{ opacity: 0, y: -30, duration: .25 }}, a + 1.35); tl.to("#st", {{ opacity: 0, duration: .15 }}, a + 1.35); }}
}}
// 5 closer (20.5-23.2)
scene("#s5", 20.5, 23.2);
tl.from("#q1", {{ opacity: 0, y: 30, duration: .35 }}, 20.7);
tl.from("#q2", {{ opacity: 0, y: 30, duration: .35 }}, 21.6);
// 6 CTA (23.2-26)
tl.fromTo("#s6", {{ opacity: 0 }}, {{ opacity: 1, duration: .25 }}, 23.2);
tl.from("#cta", {{ scale: .85, opacity: 0, duration: .4, ease: "back.out(1.7)" }}, 23.3);
window.__timelines["main"] = tl;
</script>
</body>
</html>
"""
open(os.path.join(HF, "index.html"), "w").write(html)
print("ok", T)
