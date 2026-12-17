"""Carrol's slide builder. Usage: python -I build.py SPEC.json STYLE OUTDIR
[--photos varied|same] STYLE: original | editorial | scribble. Writes OUTDIR/slide-N.html; then: node render.js OUTDIR
Spec: {title, slides:[{heading, body, kicker?, cta?, photo?}]}. Copy is Connie's: never reword it."""
import json, os, sys, html, shutil
HERE = os.path.dirname(os.path.abspath(__file__))
spec = json.load(open(sys.argv[1])); style = sys.argv[2]; out = sys.argv[3]
os.makedirs(out, exist_ok=True)
if not os.path.exists(os.path.join(out, "fonts")): shutil.copytree(os.path.join(HERE, "fonts"), os.path.join(out, "fonts"))
FONTS = "".join(f"@font-face{{font-family:'Outfit';font-weight:{w};src:url('fonts/outfit-latin-{w}-normal.woff2') format('woff2');}}" for w in (300, 400, 500, 600, 700))
exec(open(os.path.join(HERE, "styles", f"{style}.py")).read())  # defines CSS and slide(i, n, s, e)
e = lambda t: html.escape(t or "")
n = len(spec["slides"])
# Photos (Hakeem, 2026-12-17): spec.photos = files in OUT/photos. --photos varied = a different coordinated picture per slide,
# --photos same = the first picture on every slide. Black shade over the picture: 16% on slide 1 (light cover), 65% on the rest.
mode = sys.argv[sys.argv.index("--photos") + 1] if "--photos" in sys.argv else None
photos = spec.get("photos", [])
def lum(p):  # 90th-percentile relative luminance of the picture where text sits (lower 65% of frame), after the base shade
    from PIL import Image
    im = Image.open(os.path.join(out, "photos", p)).convert("L"); w, h = im.size
    c = im.crop((0, int(h * 0.35), w, h)).resize((64, 64)); v = sorted(c.getdata())[int(64 * 64 * 0.9)] / 255
    return v ** 2.2
def scrim(i, p):
    # Legibility guard, whatever the picture: lower the text zone's brightness until white text has contrast >= 4.5:1
    # (background luminance <= 0.18). The scrim fades in from 35% down the frame, so his face stays lighter.
    base = 0.16 if i == 1 else 0.65
    L = lum(p) * (1 - base) ** 2.2; need = 0.15
    a = 0 if L <= need else min(0.85, 1 - (need / L) ** (1 / 2.2))
    return a
def photo_layer(i):
    if not mode or not photos: return ""
    p = photos[0] if mode == "same" else photos[(i - 1) % len(photos)]
    return (f"<div style=\"position:absolute;inset:0;background:url('photos/{p}') 50% 25%/cover\"></div>"
            f"<div style=\"position:absolute;inset:0;background:rgba(0,0,0,{0.16 if i == 1 else 0.65})\"></div>"
            f"<div style=\"position:absolute;inset:0;background:linear-gradient(to bottom,rgba(0,0,0,0) 35%,rgba(0,0,0,{scrim(i, p):.2f}) 62%,rgba(0,0,0,{scrim(i, p):.2f}) 100%)\"></div>")
PHOTO_CSS = ".ph .top,.ph .brand,.ph .k,.ph h1,.ph .body,.ph .num,.ph .foot,.ph .cta,.ph .count{color:#fff!important;border-color:rgba(255,255,255,.55)!important}.ph h1,.ph .body,.ph .top,.ph .num,.ph .k,.ph .brand{text-shadow:0 2px 14px rgba(0,0,0,.65)}.ph .num{color:rgba(255,255,255,.45)!important}.ph .top b,.ph .brand b,.ph .k{color:#5CA581!important}" if mode and photos else ""
for i, s in enumerate(spec["slides"], 1):
    open(os.path.join(out, f"slide-{i}.html"), "w").write(
        f"<!doctype html><html><head><meta charset='utf-8'><style>{FONTS}*{{margin:0;padding:0;box-sizing:border-box}}"
        f"html,body{{width:1080px;height:1350px;overflow:hidden;font-family:'Outfit',sans-serif}}{CSS}{PHOTO_CSS}</style></head><body{' class=ph' if mode and photos else ''}>{photo_layer(i)}{slide(i, n, s, e)}</body></html>")
print("wrote", n, "slides in", style)
