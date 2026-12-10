"""Build one bank reel: python build.py <reel>   (reel = moms | paycheck | steps, see spec.py)
1. a-roll: concat the line pieces (picture + voice cut together), then the CTA voice over a freeze of the last frame
   plus a 2.2 s hold -> <reel>/hf/assets/aroll.mp4 (video only) + <reel>/vo.wav (whole soundtrack, voice only)
2. words retimed to the edit -> <reel>/words.json
3. HyperFrames project: camera moves on the a-roll (open zoom, reflective push + snap, closer hard cuts), bold
   full-width captions below the chin, punch words + step labels + disclaimers in the top band, COMMENT/PLAN glass card.
Then: render --sdr -> finish.sh (voice -14 LUFS) -> title_card.py (frame-0 title + black-and-white open) -> opening_riser.py
"""
import json, os, re, shutil, subprocess, sys
from spec import REELS
RK = sys.argv[1]; R = REELS[RK]
D = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(D, RK); HF = os.path.join(O, "hf")
os.makedirs(os.path.join(HF, "assets", "fonts"), exist_ok=True); os.makedirs(os.path.join(HF, "compositions"), exist_ok=True)
shutil.copy(os.path.join(D, "../stock-gifts-reel/edit/hf/assets/fonts/outfit-latin-800-normal.woff2"), os.path.join(HF, "assets/fonts/"))
S = json.load(open(os.path.join(D, "work/spans.json")))
WD, HT, FPS = 1080, 1920, 30
SAGE, SAGE_L, CHAR, WHITE = "#5CA581", "#8FD6AE", "#20252D", "#FFFFFF"
HOLD = 3.4

# ---------- 1. a-roll ----------
pieces, t, words, lines = [], 0.0, [], []   # pieces: (file, src_in, src_out, edit_start, line, k)
for lid, cam in R["lines"]:
    sp = S[lid]; l0 = t
    for k, (a, b) in enumerate(sp["pieces"]):
        a = round(a * 30) / 30; b = round(b * 30) / 30
        f = os.path.join(D, f"work/seg/{lid}_{k}.mp4")
        n = int(round(float(subprocess.run(["ffprobe", "-v", "error", "-count_packets", "-select_streams", "v:0", "-show_entries",
                                           "stream=nb_read_packets", "-of", "csv=p=0", f], capture_output=True, text=True).stdout.strip())))
        dur = n / FPS
        for w in sp["words"]:
            if a - 0.05 <= w["start"] < b:
                words.append({"text": w["text"], "start": round(t + max(0, w["start"] - a), 3), "end": round(t + min(w["end"], b) - a, 3), "line": lid})
        pieces.append((f, dur, t, lid, k)); t += dur
    lines.append((lid, cam, l0, t))
cta = S[f"CTA-{RK}"]; cta_wavs = [os.path.join(D, f"work/seg/CTA-{RK}_{k}.wav") for k in range(len(cta["pieces"]))]
C0 = t
for k, (a, b) in enumerate(cta["pieces"]):
    a = round(a * 30) / 30; b = round(b * 30) / 30
    for w in cta["words"]:
        if a - 0.05 <= w["start"] < b:
            words.append({"text": w["text"], "start": round(t + max(0, w["start"] - a), 3), "end": round(t + min(w["end"], b) - a, 3), "line": "CTA"})
    t += round((b - a) * 30) / 30
TOTAL = round(t + HOLD, 3)
# concat: bank pieces (v+a), then CTA audio over a frozen last frame
ins, fc, va = [], [], []
for i, (f, dur, *_rest) in enumerate(pieces):
    ins += ["-i", f]; fc.append(f"[{i}:v]setpts=PTS-STARTPTS,trim=duration={dur:.4f}[v{i}];[{i}:a]asetpts=PTS-STARTPTS,atrim=duration={dur:.4f},apad,atrim=duration={dur:.4f}[a{i}]")
    va.append(f"[v{i}][a{i}]")
n = len(pieces)
for k, w in enumerate(cta_wavs): ins += ["-i", w]
fc.append("".join(va) + f"concat=n={n}:v=1:a=1[vc][ac]")
fc.append(f"[vc]tpad=stop_mode=clone:stop_duration={TOTAL - C0 + 0.1:.3f},trim=duration={TOTAL:.3f},eq=contrast=1.04:saturation=1.05,colorbalance=rs=0.01:bs=-0.01,format=yuv420p[v]")
ctas = "".join(f"[{n + k}:a]" for k in range(len(cta_wavs)))
fc.append(f"{ctas}concat=n={len(cta_wavs)}:v=0:a=1[cw];[cw]highpass=f=80,volume=1.0[cw2];[ac]highpass=f=80[ac2];[ac2][cw2]concat=n=2:v=0:a=1,apad,atrim=duration={TOTAL:.3f}[a]")
subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", ";".join(fc), "-map", "[v]", "-an", "-r", "30", "-c:v", "libx264", "-crf", "17",
                "-preset", "medium", "-g", "30", "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
                os.path.join(HF, "assets/aroll.mp4"), "-map", "[a]", "-ac", "1", "-ar", "48000", os.path.join(O, "vo.wav")], check=True)
json.dump(words, open(os.path.join(O, "words.json"), "w"), indent=1)

VO = R.get("vo", False); SHOTS = []   # (start, end, lid, cam, key, opt, is_gfx)
if VO:   # voiceover version: replace the face video with b-roll shots cut to each line (bank audio stays as it is)
    for lid, cam, a, b in lines:
        sh = R["shots"][lid]; f0 = round(a * FPS); f1 = round(b * FPS)
        for j, (key, opt) in enumerate(sh):
            s0 = (f0 + (f1 - f0) * j // len(sh)) / FPS; s1 = (f0 + (f1 - f0) * (j + 1) // len(sh)) / FPS
            SHOTS.append((s0, s1, lid, cam, key, opt, lid in R.get("gfx", {})))
    ins, fc = [], []
    for i, (s0, s1, lid, cam, key, opt, g) in enumerate(SHOTS):
        d = s1 - s0 + (HOLD + t - C0 + 0.2 if i == len(SHOTS) - 1 else 0)
        vid = os.path.join(D, f"work/broll/{key}.mp4")
        if os.path.exists(vid):
            ins += ["-ss", f"{opt:.3f}", "-t", f"{d:.3f}", "-i", vid]
            fc.append(f"[{i}:v]setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration=10,trim=duration={s1 - s0:.4f},setsar=1[s{i}]")
        else:
            ins += ["-loop", "1", "-framerate", "30", "-t", f"{d:.3f}", "-i", os.path.join(D, f"work/broll/{key}.jpg")]
            fc.append(f"[{i}:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920:(iw-1080)*{opt}:(ih-1920)/2,fps=30,"
                      f"trim=duration={s1 - s0:.4f},setsar=1,format=yuv420p[s{i}]")
    fc.append("".join(f"[s{i}]" for i in range(len(SHOTS))) + f"concat=n={len(SHOTS)}:v=1:a=0[vc]")
    fc.append(f"[vc]tpad=stop_mode=clone:stop_duration={TOTAL - C0 + 0.1:.3f},trim=duration={TOTAL:.3f},eq=contrast=1.04:saturation=1.05,format=yuv420p[v]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", ";".join(fc), "-map", "[v]", "-an", "-r", "30", "-c:v", "libx264", "-crf", "17",
                    "-preset", "medium", "-g", "30", "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
                    os.path.join(HF, "assets/aroll.mp4")], check=True)

# level-match the CTA splice to the bank voice (different room/mic distance)
def lufs(path, s, d):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-ss", str(s), "-t", str(d), "-i", path, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1])
vo = os.path.join(O, "vo.wav")
g = lufs(vo, 0, C0) - lufs(vo, C0, t - C0)
tmp = vo + ".tmp.wav"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", vo, "-af", f"volume='if(gte(t,{C0:.3f}),{10 ** (g / 20):.4f},1)':eval=frame", tmp], check=True); os.replace(tmp, vo)
print(f"CTA level-matched {g:+.1f} dB")

# ---------- 2. camera moves (scale on the a-roll layer only) ----------
cam_js, alt, close_k = [], 0, 0
push_run = []
for i, (lid, cam, a, b) in enumerate(lines):
    if cam == "open":
        cam_js.append(f'tl.fromTo("#aroll", {{ scale: 1.0 }}, {{ scale: 1.10, duration: {min(3.0, b - a):.2f}, ease: "sine.inOut", immediateRender: true }}, 0);')
        if b > 3.0: cam_js.append(f'tl.set("#aroll", {{ scale: 1.0 }}, {b:.3f});')   # hard cut out of the zoom
    elif cam == "push":
        if not push_run or push_run[-1][1] != i - 1: push_run.append([i, i])
        else: push_run[-1][1] = i
    elif cam == "snap":
        cam_js.append(f'tl.to("#aroll", {{ scale: 1.0, duration: 0.22, ease: "power4.out" }}, {a:.3f});')
    elif cam == "close":
        s = 1.20 if close_k % 2 == 0 else 1.06; close_k += 1
        cam_js.append(f'tl.set("#aroll", {{ scale: {s} }}, {a:.3f});')
    else:   # alt
        s = 1.0 if alt % 2 == 0 else 1.08; alt += 1
        cam_js.append(f'tl.set("#aroll", {{ scale: {s} }}, {a:.3f});')
    # inside a line, hide the pause cuts with a small punch toggle (never during a push)
    if cam not in ("push", "open"):
        for f, dur, st, l2, k in pieces:
            if l2 == lid and k > 0: cam_js.append(f'tl.to("#aroll", {{ scale: "+=0.05", duration: 0.001 }}, {st:.3f});')
for i0, i1 in push_run:
    a, b = lines[i0][2], lines[i1][3]; end = min(1.12, 1.0 + 0.04 * (b - a))
    cam_js.append(f'tl.set("#aroll", {{ scale: 1.0 }}, {a:.3f});')
    cam_js.append(f'tl.to("#aroll", {{ scale: {end:.3f}, duration: {b - a:.3f}, ease: "none" }}, {a:.3f});')
if VO:   # per shot: open zoom, reflective push, snap out on the realization, gentle drift otherwise; blur + dim behind graphics
    cam_js = []
    for i, (s0, s1, lid, cam, key, opt, g) in enumerate(SHOTS):
        f = '"blur(16px) brightness(0.55)"' if g else '"blur(0px) brightness(1)"'
        cam_js.append(f'tl.set("#aroll", {{ filter: {f} }}, {s0:.3f});')
        if cam == "open": cam_js.append(f'tl.fromTo("#aroll", {{ scale: 1.0 }}, {{ scale: 1.10, duration: {min(3.0, s1 - s0):.2f}, ease: "sine.inOut", immediateRender: true }}, {s0:.3f});')
        elif cam == "snap" and not g: cam_js.append(f'tl.fromTo("#aroll", {{ scale: 1.16 }}, {{ scale: 1.0, duration: 0.22, ease: "power4.out", immediateRender: false }}, {s0:.3f});')
        elif g: cam_js.append(f'tl.set("#aroll", {{ scale: 1.08 }}, {s0:.3f});')
        elif cam == "push": cam_js.append(f'tl.fromTo("#aroll", {{ scale: 1.0 }}, {{ scale: 1.10, duration: {s1 - s0:.3f}, ease: "none", immediateRender: false }}, {s0:.3f});')
        else:
            a0, a1 = (1.0, 1.07) if i % 2 else (1.07, 1.0)
            cam_js.append(f'tl.fromTo("#aroll", {{ scale: {a0} }}, {{ scale: {a1}, duration: {s1 - s0:.3f}, ease: "none", immediateRender: false }}, {s0:.3f});')
    cam_js.append(f'tl.set("#aroll", {{ filter: "blur(0px) brightness(1)" }}, {C0 - 0.01:.3f});')
cam_js.append(f'tl.set("#aroll", {{ scale: 1.0 }}, {C0:.3f});')
cam_js.append(f'tl.fromTo("#aroll", {{ filter: "blur(0px)" }}, {{ filter: "blur(22px)", duration: 0.25, immediateRender: false }}, {C0:.3f});')

# ---------- 3. overlays ----------
FONT = "'Outfit', sans-serif"
FACE = "@font-face { font-family: 'Outfit'; font-weight: 800; src: url('assets/fonts/outfit-latin-800-normal.woff2') format('woff2'); }"
BASE = f"""{FACE}
    #root {{ position: absolute; inset: 0; font-family: {FONT}; color: {WHITE}; }}
    .glass {{ background: linear-gradient(140deg, rgba(92,165,129,0.92), rgba(32,37,45,0.95)); border: 2px solid rgba(255,255,255,0.36); backdrop-filter: blur(20px); border-radius: 34px; box-shadow: 0 20px 50px rgba(0,0,0,0.35); }}
    .disc {{ font-weight: 400; font-size: 28px; line-height: 1.3; color: rgba(255,255,255,0.92); display: inline-block; background: rgba(32,37,45,0.82); padding: 8px 16px; border-radius: 12px; }}"""
SCENES = []
for old in os.listdir(os.path.join(HF, "compositions")): os.remove(os.path.join(HF, "compositions", old))
def add(cid, start, dur, body, js, css="", z=6):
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
    SCENES.append((cid, round(start, 3), round(dur, 3), z))
def line_t(lid): return next((a, b) for l, c, a, b in lines if l == lid)
def word_t(lid, word):
    for w in words:
        if w["line"] == lid and re.sub(r"[^\w$]", "", w["text"]).lower().startswith(word.lower()): return w["start"]
    raise KeyError((lid, word))

# captions: bold full-width caps, below the chin; during the frame-0 title (first 3 s) they sit in the top band
KEY = re.compile(rf"^({R['key']})$", re.I)
FIX = {"plan,": "PLAN", "plan.": "PLAN."}
groups, cur = [], []
for w in words:
    cur.append(w)
    if len(cur) >= 3 or w["text"][-1] in ",.?!" or (len(cur) >= 2 and len(" ".join(x["text"] for x in cur)) > 16): groups.append(cur); cur = []
if cur: groups.append(cur)
items = []
for k, g in enumerate(groups):
    s0 = g[0]["start"]; nxt = groups[k + 1][0]["start"] if k + 1 < len(groups) else TOTAL
    e0 = min(nxt, g[-1]["end"] + 0.45)
    if g[0]["line"] == "CTA": continue   # the CTA card carries those words
    done, parts, plain = False, [], []
    for w in g:
        tx = w["text"].upper().replace("2020,", "2020,")
        bare = re.sub(r"[,.?!]+$", "", w["text"])
        plain.append(tx)
        if not done and KEY.match(bare): parts.append(f'<b>{tx}</b>'); done = True
        else: parts.append(tx)
    n = len(" ".join(plain))
    size = int(min(96, 940 / (0.66 * max(n, 6))))
    items.append((s0, e0 - s0, " ".join(parts), size))
cap_css = f"""    .cap {{ position: absolute; left: 50px; right: 50px; text-align: center; }}
    .cap span {{ display: inline-block; padding: 6px 22px 10px; border-radius: 20px; background: rgba(32,37,45,0.55); font-weight: 800; line-height: 1.05;
                 color: {WHITE}; -webkit-text-stroke: 3px {CHAR}; paint-order: stroke fill; text-shadow: 0 6px 18px rgba(0,0,0,0.45); letter-spacing: 0.01em; }}
    .cap b {{ color: {SAGE_L}; font-weight: 800; }}"""
caps = []
for k, (s0, d, txt, size) in enumerate(items):
    top = (1560 if VO else 250) if s0 < 3.0 else (1420 if VO else 1325)   # top band under the hook title, then just below the chin
    caps.append(f'    <div class="cap clip" id="cap{k}" data-start="{s0:.3f}" data-duration="{d:.3f}" data-track-index="0" style="top:{top}px"><span style="font-size:{size}px">{txt}</span></div>')
add("captions", 0, C0, "\n".join(caps), "\n".join(f'    tl.fromTo("#cap{k}", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.06 }}, {s0:.3f});' for k, (s0, *_x) in enumerate(items)), cap_css, z=7)

# punch words (top band, above his cap)
for k, (lid, (wd, txt)) in enumerate(R["punch"].items()):
    t0 = word_t(lid, wd); size = int(min(128, 980 / (0.66 * len(txt))))
    add(f"pw{k}", t0, 1.35, f'    <div id="p" style="position:absolute; left:30px; right:30px; top:{250 - size // 2 + 40}px; text-align:center; font-weight:800; font-size:{size}px; line-height:1; color:{SAGE_L}; -webkit-text-stroke: 3px {CHAR}; paint-order: stroke fill; text-shadow: 0 8px 24px rgba(0,0,0,0.45); white-space:nowrap">{txt}</div>',
        '    tl.fromTo("#p", { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.22, ease: "back.out(2.4)" }, 0);\n    tl.to("#p", { opacity: 0, duration: 0.15 }, 1.2);', z=8)

# step labels (reel "steps")
for k, (lid, txt) in enumerate(R.get("steps", {}).items()):
    a, b = line_t(lid); num, rest = txt.split(" · ")
    add(f"step{k}", a, b - a, f'    <div style="position:absolute; left:60px; right:60px; top:230px; text-align:center"><div id="s" class="glass" style="display:inline-block; padding:18px 36px; border-radius:28px; font-weight:800; font-size:46px; letter-spacing:0.02em; white-space:nowrap"><span style="color:{SAGE_L}">STEP {num}</span> · {rest}</div></div>',
        '    tl.fromTo("#s", { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 0.3, ease: "power3.out" }, 0);', z=8)

# disclaimers (top band, small)
for k, (l0, l1, txt) in enumerate(R["disc"]):
    a = line_t(l0)[0]; b = line_t(l1)[1]
    add(f"disc{k}", a, b - a, f'    <div style="position:absolute; left:110px; right:110px; top:90px; text-align:center"><span class="disc" id="d">{txt}</span></div>',
        '    tl.fromTo("#d", { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0);', z=8)

# animated FK graphics (voiceover versions): middle band, b-roll blurred behind
for lid, build_g in R.get("gfx", {}).items():
    a, b = line_t(lid)
    body, js, css = build_g(lambda w, lid=lid, a=a: word_t(lid, w) - a, b - a)
    add(f"g_{lid.replace('-', '')}", a, b - a, body, js, css, z=6)

# CTA: freeze frame darkened, bold COMMENT / PLAN glass card
d = TOTAL - C0
add("cta", C0, d, f'''    <div id="dim" style="position:absolute; inset:0; background:linear-gradient(180deg, rgba(32,37,45,0.86) 0%, rgba(32,37,45,0.55) 55%, rgba(32,37,45,0.86) 100%)"></div>
    <div id="card" class="glass" style="position:absolute; left:90px; right:90px; top:330px; padding:48px 40px 44px; text-align:center">
      <div style="font-weight:600; font-size:32px; letter-spacing:0.16em; color:{SAGE_L}">{R["ask"]}</div>
      <div style="font-weight:800; font-size:96px; line-height:1; margin-top:26px">COMMENT</div>
      <div style="font-weight:800; font-size:230px; line-height:0.95; color:{SAGE_L}; -webkit-text-stroke: 3px {CHAR}; paint-order: stroke fill">PLAN</div>
      <div style="font-weight:400; font-size:36px; margin-top:22px">for my free retirement quiz</div>
      <div style="font-weight:600; font-size:34px; margin-top:8px; color:{SAGE_L}">hello.financekeem.com</div>
    </div>
    <div style="position:absolute; left:110px; right:110px; top:1120px; text-align:center"><span class="disc" id="cd">For educational purposes only. Not investment, tax or legal advice. Insurance products are subject to underwriting.</span></div>''',
    "\n".join(['    tl.fromTo("#dim", { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0);',
               '    tl.fromTo("#card", { opacity: 0, scale: 0.9, y: 30 }, { opacity: 1, scale: 1, y: 0, duration: 0.4, ease: "back.out(1.7)" }, 0.05);',
               '    tl.fromTo("#cd", { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.3);']), z=9)

# ---------- root ----------
hosts = "\n".join(f'      <div id="{c}" data-composition-id="{c}" data-composition-src="compositions/{c}.html" data-start="{s:.3f}" data-duration="{dd:.3f}" '
                  f'data-track-index="{5 + i}" data-width="{WD}" data-height="{HT}" style="z-index:{z}"></div>' for i, (c, s, dd, z) in enumerate(SCENES))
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
      #root {{ position: relative; width: 100%; height: 100%; font-family: {FONT}; background: {CHAR}; overflow: hidden; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{TOTAL}" data-width="{WD}" data-height="{HT}">
      <video id="aroll" class="clip" src="assets/aroll.mp4" data-start="0" data-duration="{TOTAL}" data-track-index="0" muted playsinline style="position:absolute; left:0; top:0; width:{WD}px; height:{HT}px; object-fit:cover; transform-origin:{"50% 50%" if VO else "50% 66%"}; z-index:1"></video>
{hosts}
    </div>
    <script>
      const tl = gsap.timeline({{ paused: true }});
{chr(10).join("      " + j for j in cam_js)}
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
""")
json.dump({"lines": lines, "cta_start": C0, "total": TOTAL}, open(os.path.join(O, "timeline.json"), "w"), indent=1)
print(f"{RK}: {TOTAL}s, {len(pieces)} pieces, {len(items)} captions, {len(SCENES)} scenes, CTA at {C0:.2f}")
