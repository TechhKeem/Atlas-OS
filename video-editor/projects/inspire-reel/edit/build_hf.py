"""12 s inspirational piece: five slow-motion shots, one line per shot landing on a drum hit, theatrical score.
Text placed per shot where nobody is (see place). No voice; b-roll muted; music by request (tools/theatrical.py)."""
import os
E = os.path.dirname(os.path.abspath(__file__)); HF = os.path.join(E, "hf")
WD, HT, TOTAL, SLOT = 1080, 1920, 12.0, 2.4
SAGE_L, CHAR = "#8FD6AE", "#20252D"
LINES = [("One day,", 100, 300, "left"), ("your paycheck <span class='hl'>stops.</span>", 100, 300, "left"),
         ("Your life<br><span class='hl'>doesn't.</span>", 560, 300, "left"), ("Build the <span class='hl'>income</span>", 0, 330, "center"),
         ("that outlives<br>the <span class='hl'>job.</span>", 0, 360, "center")]
for f in os.listdir(os.path.join(HF, "compositions")): os.remove(os.path.join(HF, "compositions", f))
blocks, js = [], []
for i, (txt, x, y, al) in enumerate(LINES):
    t0 = i * SLOT
    pos = f"left:{x}px; top:{y}px" if al == "left" else f"left:100px; right:180px; top:{y}px; text-align:center"
    blocks.append(f'    <div style="position:absolute; {pos}"><div class="box" id="l{i}">{txt}</div></div>')
    js.append(f'    tl.fromTo("#l{i}", {{ opacity: 0, scale: 1.18, filter: "blur(12px)" }}, {{ opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.55, ease: "power3.out" }}, {t0 + 0.12:.2f});')
    if i < len(LINES) - 1:
        js.append(f'    tl.to("#l{i}", {{ opacity: 0, filter: "blur(8px)", duration: 0.3, ease: "power2.in" }}, {t0 + SLOT - 0.32:.2f});')
blocks.append('    <div style="position:absolute; left:100px; right:180px; top:650px; text-align:center"><div id="mk" style="display:inline-block; background:#20252D; border-radius:18px; padding:10px 22px; font-weight:300; font-size:32px; letter-spacing:0.22em; color:#fff"><span style="font-weight:700; color:#8FD6AE">FK</span> MANAGEMENT</div></div>')
js.append('    tl.fromTo("#mk", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, 9.85);')
css = f"""    #root {{ position:absolute; inset:0; font-family:'Outfit', sans-serif; color:#fff; }}
    .box {{ display:inline-block; background:{CHAR}; border-radius:24px; padding:16px 30px; font-weight:700; font-size:76px; line-height:1.08;
            letter-spacing:-0.015em; box-shadow:0 14px 40px rgba(0,0,0,0.35); transform-origin: left center; }}
    .hl {{ color:{SAGE_L}; }}"""
open(os.path.join(HF, "compositions", "text.html"), "w").write(f"""<template>
  <style>
{css}
  </style>
  <div id="root" data-composition-id="text" data-width="{WD}" data-height="{HT}">
{chr(10).join(blocks)}
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
{chr(10).join(js)}
    window.__timelines["text"] = tl;
  </script>
</template>
""")
style = f"position:absolute; left:0; top:0; width:{WD}px; height:{HT}px; object-fit:cover; z-index:1; transform-origin:50% 45%"
vids = "\n".join(f'      <video id="s{i}" class="clip" src="assets/s{i}.mp4" data-start="{i * SLOT:.2f}" data-duration="{SLOT:.2f}" data-track-index="0" muted playsinline style="{style}"></video>' for i in range(5))
DY = {}   # shot 3 (birthday candle): slide the frame down so the text sits over the window, not his head
push = "\n".join(f'      tl.fromTo("#s{i}", {{ scale: {1.3 if i in DY else 1.0}, y: {DY.get(i, 0)} }}, {{ scale: {1.34 if i in DY else 1.07}, y: {DY.get(i, 0)}, duration: {SLOT}, ease: "none" }}, {i * SLOT:.2f});' for i in range(5))
open(os.path.join(HF, "index.html"), "w").write(f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width={WD}, height={HT}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * {{ margin:0; padding:0; box-sizing:border-box; }}
      html, body {{ width:{WD}px; height:{HT}px; overflow:hidden; background:{CHAR}; }}
      #root {{ position:relative; width:100%; height:100%; background:{CHAR}; overflow:hidden; }}
      #vig {{ position:absolute; inset:0; z-index:2; pointer-events:none; background: radial-gradient(130% 90% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%); }}
      #fadeout {{ position:absolute; inset:0; z-index:9; background:#000; opacity:0; pointer-events:none; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{TOTAL}" data-width="{WD}" data-height="{HT}">
{vids}
      <div id="vig"></div>
      <div id="fadeout"></div>
      <audio id="music" class="clip" src="assets/music.m4a" data-start="0" data-duration="{TOTAL}" data-track-index="2" data-volume="1"></audio>
      <div id="text" data-composition-id="text" data-composition-src="compositions/text.html" data-start="0" data-duration="{TOTAL}" data-track-index="1" data-track-kind="graphics" data-width="{WD}" data-height="{HT}" style="z-index:6"></div>
    </div>
    <script>
      const tl = gsap.timeline({{ paused: true }});
{push}
      tl.fromTo("#fadeout", {{ opacity: 1 }}, {{ opacity: 0, duration: 0.5, ease: "power2.out" }}, 0);
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
""")
print("ok")
