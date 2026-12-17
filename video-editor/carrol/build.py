"""Carrol's slide builder. Usage: python -I build.py SPEC.json STYLE OUTDIR
STYLE: original | editorial | scribble. Writes OUTDIR/slide-N.html; then: node render.js OUTDIR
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
for i, s in enumerate(spec["slides"], 1):
    open(os.path.join(out, f"slide-{i}.html"), "w").write(
        f"<!doctype html><html><head><meta charset='utf-8'><style>{FONTS}*{{margin:0;padding:0;box-sizing:border-box}}"
        f"html,body{{width:1080px;height:1350px;overflow:hidden;font-family:'Outfit',sans-serif}}{CSS}</style></head><body>{slide(i, n, s, e)}</body></html>")
print("wrote", n, "slides in", style)
