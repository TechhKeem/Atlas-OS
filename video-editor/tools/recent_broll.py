"""List the b-roll keys used in the last N reels (default 25) from video-editor/broll-usage.md.
Hakeem's rule (2026-12-09): never reuse a clip from the last 25 reels.
Usage: python tools/recent_broll.py [N]          -> one key per line
       python tools/recent_broll.py [N] --check KEY [KEY ...]   -> exit 1 if any KEY was used"""
import os, re, sys
LOG = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "broll-usage.md")
args = sys.argv[1:]
n = int(args.pop(0)) if args and args[0].isdigit() else 25
rows = [l for l in open(LOG) if re.match(r"\| \d{4}-\d{2}-\d{2} \|", l)][:n]
used = sorted({k for r in rows for k in r.rstrip().rstrip("|").split("|")[4].split() if k != "-"})
if "--check" in args:
    hits = [k for k in args[args.index("--check") + 1:] if any(k.startswith(u) or u.startswith(k) for u in used)]
    print("USED in last", n, "reels:", " ".join(hits) if hits else "none"); sys.exit(1 if hits else 0)
print("\n".join(used))
