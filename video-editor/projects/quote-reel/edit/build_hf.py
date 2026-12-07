"""Quote reel in the style of Hakeem's 'Text on Screen' (one candid continuous shot, one centred quote held the whole
time, soft instrumental). Clip IMG_3294 (car, reflective) — never used before. Outfit (house rule), white with a dark
outline like the reference. B-roll muted; piano bed because the reference format carries music."""
import os
E = os.path.dirname(os.path.abspath(__file__)); HF = os.path.join(E, "hf")
WD, HT, TOTAL = 1080, 1920, 10.6
QUOTE = "“Retirement isn't an age.<br>It's a number — and most<br>people never sit down long<br>enough to <span class='hl'>find theirs.</span>”"
css = """    #root { position:absolute; inset:0; font-family:'Outfit', sans-serif; }
    #q { position:absolute; left:90px; right:90px; top:1035px; text-align:center; color:#fff; font-weight:600; font-size:62px; line-height:1.13;
         letter-spacing:-0.005em; -webkit-text-stroke: 2.5px rgba(20,22,26,0.95); paint-order: stroke fill;
         text-shadow: 0 3px 14px rgba(0,0,0,0.55), 0 0 2px rgba(0,0,0,0.8); }
    .hl { color:#5CA581; }
    #scrim { position:absolute; left:0; right:0; top:930px; height:520px;
             background: radial-gradient(60% 50% at 50% 50%, rgba(32,37,45,0.62) 0%, rgba(32,37,45,0.45) 55%, rgba(32,37,45,0) 100%); }"""
for f in os.listdir(os.path.join(HF, "compositions")): os.remove(os.path.join(HF, "compositions", f))
open(os.path.join(HF, "compositions", "quote.html"), "w").write(f"""<template>
  <style>
{css}
  </style>
  <div id="root" data-composition-id="quote" data-width="{WD}" data-height="{HT}">
    <div id="scrim"></div>
    <div id="q">{QUOTE}</div>
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
    tl.fromTo("#q", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.25 }}, 0);
    window.__timelines["quote"] = tl;
  </script>
</template>
""")
open(os.path.join(HF, "index.html"), "w").write(f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width={WD}, height={HT}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * {{ margin:0; padding:0; box-sizing:border-box; }}
      html, body {{ width:{WD}px; height:{HT}px; overflow:hidden; background:#20252D; }}
      #root {{ position:relative; width:100%; height:100%; background:#20252D; overflow:hidden; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{TOTAL}" data-width="{WD}" data-height="{HT}">
      <video id="clip" class="clip" src="assets/clip.mp4" data-start="0" data-duration="{TOTAL}" data-track-index="0" muted playsinline style="position:absolute; left:0; top:0; width:{WD}px; height:{HT}px; object-fit:cover; z-index:1"></video>
      <audio id="music" class="clip" src="assets/music.m4a" data-start="0" data-duration="{TOTAL}" data-track-index="2" data-volume="1"></audio>
      <div id="quote" data-composition-id="quote" data-composition-src="compositions/quote.html" data-start="0" data-duration="{TOTAL}" data-track-index="1" data-track-kind="graphics" data-width="{WD}" data-height="{HT}" style="z-index:6"></div>
    </div>
    <script>
      const tl = gsap.timeline({{ paused: true }});
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
""")
print("ok")
