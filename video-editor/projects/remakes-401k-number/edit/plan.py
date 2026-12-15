"""Line plan for both remakes (source times in raw/<reel>.mp4; whisper words in edit/<reel>.words.json).
Each line: (id, src_start, src_end, camera, layout). layout: "full" = his talking head full frame,
"cut" = cut-out presenter in the lower half over the charcoal set, evidence/math card in the top half.
camera: open (0-3 s zoom + riser), push (reflective slow push), snap (snap out), close (final explanation/CTA: hard cut
closer, alternating), alt (alternate punch-in 1.0/1.08)."""
REELS = {
    "401k": dict(
        title="Your 401(k) *Just*|Changed",
        name="Your 401(k) Just Changed",
        lines=[
            ("hook",   0.00,   5.40, "open",  "full"),
            ("assets", 8.10,  12.30, "alt",   "cut"),
            ("notice", 13.40, 15.90, "alt",   "full"),
            ("intro",  20.10, 26.60, "alt",   "full"),
            ("harbor", 30.30, 35.30, "push",  "cut"),
            ("prudent", 38.55, 44.90, "push", "cut"),
            ("feb",    46.35, 51.40, "snap",  "cut"),
            ("cost",   52.05, 56.80, "alt",   "cut"),
            ("tdf",    59.40, 65.95, "alt",   "cut"),
            ("one",    68.75, 77.20, "close", "cut"),
            ("two",    79.50, 87.35, "close", "cut"),
            ("three",  88.55, 95.90, "close", "cut"),
            ("whole",  99.30, 106.80, "close", "full"),
            ("cta",    107.35, 110.60, "close", "cut"),
        ],
        fix={"intro:with": "WHAT", "intro:change": "CHANGED", "suspense": "expense", "401k": "401(K)", "401k.": "401(K).", "login,": "LOG IN,", "fund's": "FUND"},
        key="december|labor|401k|401k.|equity,|credit,|crypto.|notice.|fiduciary.|harbor.|six|prudent|private|optional,|february.|cost|money|target|default|expense|notice|disclosed.|hr|cost?|account.|month.|plan,",
        punch={"assets": ("crypto", "EVEN CRYPTO"), "feb": ("February", "FEB 2027"), "cost": ("cost", "HIGHER FEES"), "whole": ("month", "EVERY MONTH")},
        disc=[("harbor", "three", "Educational only. Not investment, tax or legal advice. Source: U.S. Dept. of Labor, Dec. 8, 2026.")],
        ask="CHECKED YOUR 401(K)?",
    ),
    "number": dict(
        title="Your Retirement Number|Isn't a *Guess*",
        name="Your Retirement Number Isn't a Guess",
        lines=[
            ("ask",    0.50,  2.70, "open",  "full"),
            ("million", 3.35, 5.50, "open",  "full"),
            ("gap",    6.35,  9.10, "snap",  "full"),
            ("proof",  15.90, 21.30, "alt",   "full"),
            ("step1",  21.95, 26.45, "close", "cut"),
            ("step2",  27.75, 36.50, "close", "cut"),
            ("step3",  54.05, 58.50, "close", "cut"),
            ("x25",    61.70, 67.50, "close", "cut"),
            ("calm",   68.60, 78.95, "push",  "cut"),
            ("cta",    84.20, 89.00, "close", "cut"),
        ],
        fix={"starter": "STARTING", "calm:common": "CALMEST"},
        key="number|million?|balance.|gap.|200|minutes.|pen.|spend|6|subtract|2|3|gap|25.|960|drop|calmest|income|month.",
        punch={"gap": ("gap", "MONTHLY GAP"), "x25": ("960", "≈ $960K"), "calm": ("income", "MONTHLY INCOME")},
        disc=[("step1", "x25", "Hypothetical example for illustration only. Not investment advice. Rules of thumb vary."),
              ("calm", "calm", "Guarantees are subject to the claims-paying ability of the issuing insurer.")],
        ask="DO YOU KNOW YOUR GAP?",
    ),
}
