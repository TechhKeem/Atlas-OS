"""Transcript JSON per variant (what's said, in cut order) for Connie: transcripts/<v>.json"""
import json, os
from variants import VARIANTS, WORDS, R
WORDS["src"] = json.load(open(os.path.join(R, "transcripts", "src.json")))["words"]
TITLES = {"v1": "2M Overlay - The Average Lie", "v2": "2M Overlay - Result First", "v3": "2M Overlay - Not Legit", "v4": "2M Overlay - Simple Math Lies"}
os.makedirs("transcripts", exist_ok=True)
for v, cfg in VARIANTS.items():
    m = json.load(open(os.path.join(R, "work", v, "map.json"))); lines = []
    for sg in m["segs"]:
        ws = [w for w in WORDS[sg["src"]] if sg["s"] - 0.02 <= w["start"] < sg["e"] - 0.05 and w["text"].lower().strip(",.") != "yes"]
        if not ws: continue
        who = {"src": "Other creator (overlay clip)", "tsp": "Hakeem (CTA)"}.get(sg["src"], "Hakeem")
        lines.append(dict(start=round(sg["t0"], 2), end=round(sg["t0"] + sg["dur"], 2), speaker=who, text=" ".join(w["text"] for w in ws)))
    json.dump(dict(title=TITLES[v], format="overlay + explain", angle=cfg["title"], duration_s=m["total"], graphics=cfg["graphics"],
                   cta="Comment PLAN (free retirement quiz, hello.financekeem.com)", segments=lines,
                   text=" ".join(l["text"] for l in lines if not l["speaker"].startswith("Other"))), open(f"transcripts/{v}.json", "w"), indent=1)
    print(v, m["total"])
