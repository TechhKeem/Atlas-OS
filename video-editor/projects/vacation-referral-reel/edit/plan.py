"""Vacation-referral reel plan: his face where he speaks to you, vacation b-roll on every travel line, Authority b-roll
on every who-he-is line. Each clip used once. Times resolved from words_out.json."""
import json, os, re
E = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(E, "words_out.json"))); W = D["words"]
def seg(lab): return [w for w in W if w["label"] == lab]
def st(lab): return seg(lab)[0]["start"]
def en(lab): return seg(lab)[-1]["end"]
def wt(lab, text, nth=0):
    return [w["start"] for w in W if w["label"] == lab and re.sub(r"[^\w$]", "", w["text"]).lower() == text.lower()][nth]
END0 = round(en("bye") + 0.3, 2)
TOTAL = round(END0 + 5.0, 2)
# (kind, key, out_start, out_end, media_start, clip_volume)  — always 0: b-roll is muted (Hakeem's rule)   kind: face | clip | photo | end
PIC = [
    ("face", "aroll", 0.0, wt("hook", "anywhere"), None, 0),
    ("clip", "IMG_2885", wt("hook", "anywhere"), wt("hook", "im"), 18.0, 0),          # takeoff: "anywhere in the world"
    ("face", "aroll", wt("hook", "im"), st("name"), None, 0),                              # "I'm serious."
    ("clip", "IMG_0635", st("name"), st("goal"), 10.0, 0),                                 # moderating on stage: "My name is Finance Keem"
    ("face", "aroll", st("goal"), wt("goal", "celebrated"), None, 0),
    ("clip", "IMG_2935", wt("goal", "celebrated"), st("sent"), 0.8, 0),                 # toast: "celebrated"
    ("face", "aroll", st("sent"), wt("sent", "all"), None, 0),                             # his real text screenshots: Santorini / Hawaii
    ("clip", "a410c7cc", wt("sent", "all"), st("secret"), 1.5, 0),                      # rooftop with friends: "helped me in business"
    ("face", "aroll", st("secret"), st("help"), None, 0),                                  # "keeping this a secret"
    ("clip", "IMG_7079", st("help"), wt("help", "i"), 0.0, 0),                          # palm-lined street
    ("clip", "IMG_7104", wt("help", "i"), st("refer"), 1.5, 0),                            # hillside view: "send you two on a vacation"
    ("photo", "IMG_1734", st("refer"), wt("refer", "or"), 0, 0),                           # in the water: "the people you refer me to"
    ("clip", "IMG_2903", wt("refer", "or"), st("reach"), 0.0, 0),                       # plaza fountain: "any other vacation"
    ("face", "aroll", st("reach"), wt("reach", "or"), None, 0),
    ("clip", "88D8E05D", wt("reach", "or"), st("simple"), 12.5, 0),                     # community event, older guests: "someone retiring"
    ("face", "aroll", st("simple"), st("outro"), None, 0),                                 # "That's it."
    ("clip", "IMG_6399", st("outro"), wt("outro", "and"), 12.0, 0),                        # on the Wealth Summit panel
    ("clip", "IMG_8803", wt("outro", "and"), st("bye"), 30.0, 0),                          # rooftop interview, camera crew
    ("face", "aroll", st("bye"), END0, None, 0),                                           # "I'll see you on the other side."
    ("end", "IMG_1733", END0, TOTAL, 0, 0),                                                # beach, looking at the water
]
PUNCH = [(0.0, 1.0), (wt("hook", "im"), 1.14), (st("goal"), 1.0), (wt("goal", "clients"), 1.1), (st("secret"), 1.08),
         (wt("secret", "secret"), 1.2), (wt("secret", "but"), 1.04), (st("reach"), 1.12), (st("simple"), 1.0), (wt("simple", "its"), 1.16),
         (st("bye"), 1.06)]
# caption band shift (px; + lower, - higher) where the default band would cover something
# face shots: captions sit lower (below his mouth); not on the screenshot line, where they must stay above the screenshots
CAP_SHIFT = []   # punch-ins zoom from below his chin (origin 50% 75%), so his mouth rises away from the caption band
