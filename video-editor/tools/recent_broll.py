"""List the b-roll keys used in the last N reels (default 25) from video-editor/broll-usage.md.
Hakeem's rule (2026-12-09): never reuse a clip from the last 25 reels.
Usage: python tools/recent_broll.py [N]          -> one key per line
       python tools/recent_broll.py [N] --check KEY [KEY ...]   -> exit 1 if any KEY was used
       (KEY may be a full clip filename; it is normalised to its library key)"""
import os, re, sys
LOG = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "broll-usage.md")
args = sys.argv[1:]
n = int(args.pop(0)) if args and args[0].isdigit() else 25
rows = [l for l in open(LOG) if re.match(r"\| \d{4}-\d{2}-\d{2} \|", l)][:n]
used = sorted({k for r in rows for k in r.rstrip().rstrip("|").split("|")[4].split() if k != "-"})
def key(name):
    """Library key from any clip name: drops a Drive-id prefix ('<id>__'), the extension and suffixes like '_v18-31';
    IMG_1234 / copy_ABCD1234 / WSL-22 stay whole, hash names become their first 8 characters."""
    n = os.path.basename(name).split("__")[-1]
    m = re.match(r"(IMG_\d+|copy_[0-9A-Za-z]{8}|WSL-\d+)", n)
    return m.group(1) if m else re.split(r"[.\-_]", n)[0][:8]
if "--check" in args:
    # Pass the actual clip filenames you plan to use; every one is normalised to its key first.
    hits = [f for f in args[args.index("--check") + 1:] if key(f) in used]
    print("USED in last", n, "reels:", " ".join(hits) if hits else "none"); sys.exit(1 if hits else 0)
print("\n".join(used))
