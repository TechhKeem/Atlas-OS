"""How it feels when my client closes a new deal (template A, 12 s): five slow-motion shots, one line per shot landing on a drum hit, theatrical score.
Text placed per shot where nobody is (see place). No voice; b-roll muted; music by request (tools/theatrical.py)."""
import os
E = os.path.dirname(os.path.abspath(__file__)); HF = os.path.join(E, "hf")
WD, HT, TOTAL, SLOT = 1080, 1920, 12.0, 2.4
SAGE_L, CHAR = "#8FD6AE", "#20252D"
# Bold block lines, each sized (Outfit 800, measured) to span ~940 px of the 1080 px width; keyword lines in sage.
LINES = [[("WHEN MY CLIENT", 0, False), ("CLOSES A NEW DEAL", 0, True)],
         [("I CELEBRATE", 0, False), ("LIKE IT'S MINE.", 0, True)],
         [("BECAUSE IT'S", 0, False), ("NEVER JUST", 0, False), ("A DEAL.", 0, True)],
         [("IT'S A FAMILY'S", 0, False), ("FUTURE.", 0, True)],
         [("THAT FEELING", 0, False), ("NEVER GETS OLD.", 0, True)]]
for f in os.listdir(os.path.join(HF, "compositions")): os.remove(os.path.join(HF, "compositions", f))
blocks, js = [], []
for i, rows in enumerate(LINES):
    t0 = i * SLOT
    inner = "".join(f'<div class="ln{" hl" if hl else ""}" id="l{i}r{k}" style="font-size:120px">{txt}</div>' for k, (txt, fs, hl) in enumerate(rows))
    blocks.append(f'    <div class="blk" id="l{i}">{inner}</div>')
    for k in range(len(rows)):
        if i == 0:  # opening title is fully on screen from frame 0 (Hakeem, 2026-12-08)
            js.append(f'    tl.set("#l{i}r{k}", {{ opacity: 1 }}, 0);'); continue
        js.append(f'    tl.fromTo("#l{i}r{k}", {{ opacity: 0, y: 40, filter: "blur(14px)" }}, {{ opacity: 1, y: 0, filter: "blur(0px)", duration: 0.5, ease: "power3.out", immediateRender: false }}, {t0 + 0.1 + k * 0.16:.2f});')
    js.append(f'    tl.set("#l{i}", {{ opacity: 1 }}, {t0:.2f});')
    if i < len(LINES) - 1:
        js.append(f'    tl.to("#l{i}", {{ opacity: 0, scale: 1.06, filter: "blur(10px)", duration: 0.28, ease: "power2.in" }}, {t0 + SLOT - 0.3:.2f});')
blocks.append('    <div style="position:absolute; left:0; right:0; top:1250px; text-align:center"><div id="mk" style="display:inline-block; font-weight:300; font-size:36px; letter-spacing:0.26em; color:#fff"><span style="font-weight:700; color:#8FD6AE">FK</span> MANAGEMENT</div></div>')
js.append('    tl.fromTo("#mk", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, 9.85);')
css = f"""    @font-face {{ font-family: 'Outfit'; font-weight: 800; src: url('assets/fonts/outfit-latin-800-normal.woff2') format('woff2'); }}
    #root {{ position:absolute; inset:0; font-family:'Outfit', sans-serif; color:#fff; }}
    #band {{ position:absolute; left:0; right:0; top:560px; height:800px; background: linear-gradient(to bottom, rgba(32,37,45,0) 0%, rgba(32,37,45,0.6) 28%, rgba(32,37,45,0.6) 72%, rgba(32,37,45,0) 100%); }}
    .blk {{ position:absolute; left:0; right:0; top:960px; transform: translateY(-50%); text-align:center; opacity:0; }}
    .ln {{ font-weight:800; line-height:0.98; letter-spacing:-0.01em; white-space:nowrap; text-shadow: 0 8px 36px rgba(0,0,0,0.45); }}
    .hl {{ color:{SAGE_L}; }}"""
blocks.insert(0, '    <div id="band"></div>')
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
    document.querySelectorAll(".ln").forEach(el => {{ let z = 250; el.style.fontSize = z + "px"; while (el.scrollWidth > 940 && z > 60) {{ z -= 2; el.style.fontSize = z + "px"; }} }});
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
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
""")
print("ok")
