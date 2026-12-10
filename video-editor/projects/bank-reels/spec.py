"""Three talking-head reels cut from Hakeem's Voiceover Bank (to-camera line bank, 2026-12-10).
Each reel = ordered line IDs from video-editor/vo-library/bank-lines.tsv, plus a CTA line spliced from a
Voiceover Library script (audio only, shown over the COMMENT/PLAN glass card).
Camera tags: open (0-3 s zoom + riser), push (reflective slow push), snap (snap out on this line),
close (final explanation / CTA: hard cut closer), alt (alternate punch-in)."""
import gfx
SRC = {  # bank key -> (Drive file ID, transcript)
    "bank-who-i-help": "1IGoLQbHjddbYj_uSkL2rQbedAhujYuft",
    "bank-authority": "1zH0LJBoWv6J8du6LTDvWwvNwWeYYtFub",
    "bank-mom-protection": "1ypxsAr6LQifBQq4nsuBfYSY7dj940-2R",
    "bank-the-close": "1noRqJs_B8zq796eF7b486pe40b3lxg0d",
    "bank-retirement-truths": "1PAdqOT0nlV3KIg7CDuFrHFuXz_FT58Gi",
    "bank-hooks": "1SVKU7QQctTOQxGqjo3bZk5MUwdVy-kms",
    "bank-plan-steps": "1h52EExLq4OnrbIbY8aus9jzNhqw-8klS",
}
CTA_SRC = {  # VO-only script recordings (audio taken from these)
    "retiring-traditional-advice": "1h-_cu_4fsVa9EUQ9QsVL-Ev9LZwjz9AY",
    "tsp-question-chain": "1qyudH8mxrg5UMuDa0rf3N38zXsUxQaT9",
    "bulletproof-retirement-blueprint": "1Ws1B_fALDuVXE36Wkah1RbeiV3G2TzKC",
}
REELS = {
    "moms": dict(
        title="Most Moms *Forget*|This One Thing",
        vo=True,   # voiceover + b-roll: bank audio only, picture = shots below (photo opt = crop x 0-1, video opt = start s)
        shots={"HOOK-10": [("807b8277", 0)], "MOM-02": [("IMG_3552", .45), ("BB8EAAFF", .65)], "MOM-03": [("IMG_0017", .5)],
               "MOM-04": [("2CB4BC85", .6)], "STEP-10": [("IMG_7243", .5)], "STEP-11": [("807b8277", 9)],
               "STEP-12": [("IMG_5969", 0)], "STEP-13": [("5D3A1A8D", .5)], "MOM-05": [("IMG_5201", .2)],
               "HELP-04": [("IMG_7983", 2)], "CLOSE-07": [("IMG_5969", 4.5)]},
        gfx={"MOM-03": gfx.stack("COVERAGE THROUGH WORK", [(0.2, "A START", "grow"), ("stays", 'STAYS WITH <span class="gsage">THE JOB</span>', "gsmall"),
                                                          ("not", '<span class="gstrike">NOT WITH YOU<i></i></span>', "grow")]),
             "STEP-11": gfx.stack("THE MILLION DOLLAR BABY PLAN", [("convertible", "CONVERTIBLE TERM", "grow"), ("you", 'ON <span class="gsage">MOM</span>', "grow"),
                                                                  ("living", '+ <span class="gsage">LIVING BENEFITS</span>', "gsmall"), ("children", gfx.CHECK + " &nbsp;KIDS PROTECTED", "gsmall")]),
             "STEP-12": gfx.stack("LIVING BENEFITS", [("help", 'HELPS <span class="gsage">YOU</span>', "grow"), ("still", gfx.CHECK + " &nbsp;WHILE YOU'RE HERE", "gsmall"),
                                                      ("only", gfx.CHECK + " &nbsp;NOT ONLY AFTER", "gsmall")]),
             "STEP-13": gfx.convert()},
        name="Most Moms Forget This One Thing",
        lines=[("HOOK-10", "open"), ("MOM-02", "push"), ("MOM-03", "push"), ("MOM-04", "snap"),
               ("STEP-10", "close"), ("STEP-11", "close"), ("STEP-12", "close"), ("STEP-13", "close"),
               ("MOM-05", "close"), ("HELP-04", "close"), ("CLOSE-07", "close")],
        cta=("retiring-traditional-advice", 98.70, 100.20),
        punch={"STEP-10": ("million", "MILLION $ BABY"), "MOM-04": ("love", "THE PEOPLE YOU LOVE"), "HELP-04": ("peace", "PEACE OF MIND")},
        key="moms|mom|kids|children|family|depends|job|love|protect|protected|protecting|million|baby|policy|living|benefits|convertible|permanent|young|healthy|peace|plan|insurance|coverage",
        disc=[("STEP-11", "MOM-05", "Coverage, conversion and living-benefit features vary by policy, insurer and state.")],
        ask="MOMS, ARE YOU COVERED?",
    ),
    "paycheck": dict(
        title="Your Balance Is *Not*|a Paycheck",
        vo=True,
        shots={"HOOK-06": [("IMG_5350", 2)], "TRUTH-01": [("IMG_3689", .3)], "TRUTH-02": [("IMG_3553", .65)], "TRUTH-05": [("IMG_7658", .5)],
               "TRUTH-03": [("IMG_3627", .5)], "TRUTH-07": [("Video", 2)], "STEP-08": [("IMG_7662", .5)], "STEP-07": [("Video", 12)],
               "STEP-06": [("IMG_4798", .6)], "STEP-09": [("IMG_0636", 2), ("IMG_6424", .4)], "HELP-02": [("8660330f", 1)], "CLOSE-02": [("IMG_5203", .5)]},
        gfx={"TRUTH-01": gfx.bars(), "TRUTH-02": gfx.paychecks(), "TRUTH-07": gfx.balance_vs_income(), "STEP-07": gfx.split(), "STEP-06": gfx.chart()},
        name="Your Balance Is Not a Paycheck",
        lines=[("HOOK-06", "open"), ("TRUTH-01", "alt"), ("TRUTH-02", "alt"), ("TRUTH-05", "push"),
               ("TRUTH-03", "push"), ("TRUTH-07", "snap"), ("STEP-08", "close"), ("STEP-07", "close"),
               ("STEP-06", "close"), ("STEP-09", "close"), ("HELP-02", "close"), ("CLOSE-02", "close")],
        cta=("tsp-question-chain", 91.68, 92.98),
        punch={"TRUTH-05": ("bills", "BILLS DON'T STOP"), "TRUTH-03": ("outlive", "OUTLIVE"), "STEP-08": ("income", "INCOME NUMBER"),
               "STEP-09": ("income", "SAVINGS INTO INCOME")},
        key="retirement|retire|saving|planning|paychecks|paycheck|bills|outlive|money|balance|month|income|market|savings|pension|insurer|families|plan|30|10",
        disc=[("STEP-06", "HELP-02", "Guarantees are subject to the claims-paying ability of the issuing insurer.")],
        ask="KNOW YOUR NUMBER?",
    ),
    "steps": dict(
        title="*3 Steps* Before|You Retire",
        name="3 Steps Before You Retire",
        lines=[("HOOK-08", "open"), ("AUTH-02", "alt"), ("AUTH-03", "alt"), ("STEP-01", "alt"),
               ("STEP-02", "alt"), ("STEP-03", "alt"), ("STEP-04", "push"), ("TRUTH-08", "snap"),
               ("AUTH-06", "close"), ("CLOSE-04", "close")],
        cta=("bulletproof-retirement-blueprint", 156.26, 158.62),
        punch={"AUTH-02": ("fiduciary", "LICENSED FIDUCIARY")},
        gfx={"AUTH-03": gfx.counter_top("200", 200, "FAMILIES HELPED", "SINCE 2020"),
             "STEP-04": gfx.beats("UNDERSTOOD", "HOPE", "hope"),
             "TRUTH-08": gfx.chips([("Taxes", "TAXES"), ("inflation", "INFLATION"), ("market", "MARKET")], ("plan", "A PLAN FOR EACH")),
             "AUTH-06": gfx.chips([("Guidance", "GUIDANCE"), ("alignment", "ALIGNMENT"), ("protection", "PROTECTION")], size=36)},
        key="save|last|fiduciary|families|future|step|have|need|month|protect|grow|plan|taxes|inflation|market|guidance|alignment|protection|retirement|purpose|accident|200|2020",
        steps={"STEP-01": "1 · KNOW WHAT YOU HAVE", "STEP-02": "2 · KNOW WHAT YOU NEED", "STEP-03": "3 · PROTECT, THEN GROW"},
        disc=[],
        ask="WHICH STEP ARE YOU ON?",
    ),
}

# ---- b-roll for the voiceover versions (2026-12-10: bank reels are voiceover-first) ----
# key -> (Drive file id, "v" video | "p" photo). None of these are in the last 25 reels (tools/recent_broll.py).
BROLL = {
    "807b8277": ("1lfgF0A7-KH-Gd_O8SBj2JhlFHqw_pgjw", "v"),   # outdoors with his kids, walking a path
    "BB8EAAFF": ("1vpUnok6Dc-Xb3YTh6SXTqPE16V_moOSG", "p"),   # B&W, watching his daughter walk ahead
    "2CB4BC85": ("1fJdsPzNF_sVTbUrfmS1d4TRGbK5sx9f7", "p"),   # B&W, son asleep on his chest
    "IMG_7243": ("1fN_G2XTSLKG60eGXCTYkJR1UXz_uWdVv", "p"),   # holding his son, Sixers jersey
    "IMG_0017": ("1-L_sPZsfP4lyaewOoeYCbF6IGZmhlCO6", "p"),   # lounge, laughing with his wife
    "IMG_5201": ("19oonRfY3PKE4X537moFlGAuJcFjvFTU7", "p"),   # park, dancing with his two toddlers
    "IMG_5969": ("1rB_nYFWRaAE2sYoCdL7xnk5HGYwYIvM9", "v"),   # walking the kids into Chuck E. Cheese
    "IMG_7983": ("1NJ-c9npBJqE-5Llq1Ac9vQGPRG9UFmGR", "v"),   # [Authority] Wealth Summit booth
    "IMG_3552": ("1a7_BoJ-ecOTy7VE2h4LheVNxQO22TJ_j", "p"),   # beach from behind holding the baby
    "IMG_5350": ("1D_pVkurMiTm2euObQbXtWY21-zaBdLS2", "v"),   # rooftop mini golf
    "IMG_3689": ("1hiRpdC7ay0bis3OHU60H-uCzvmOJ3Rp1", "p"),   # home office at night
    "IMG_3553": ("1rfjg_p7ySWdZ8Vl-CnfOuBV4cBCeksf2", "p"),   # beach from behind, alone, looking out
    "IMG_7658": ("1-QSPiTb9SepSiVMfnrTkIdXGn9Su2-YE", "p"),   # DC Wharf, walking away
    "IMG_3627": ("1iwqZYNUYxwcC7wefntwNZYOA4j854Q6r", "p"),   # Niagara overlook at the rail
    "Video": ("1EzLDgT_beI9a54HD0lQI6ni5MUkGt1iL", "v"),      # screen recording: account balances
    "IMG_4798": ("1tcU08Nq9z30iZCJ-mdaJTfVLK-rNK89n", "p"),   # lounge sofa
    "IMG_0636": ("1T56N3Tif_Lrd8X49VTanAVyf5veXx5MX", "v"),   # [Authority] Assets vs Liabilities panel
    "IMG_6424": ("1Br54bVa0_dd6LaqtfWTi6fiQZti0v2Xn", "p"),   # [Authority] Wealth Summit, talking with an attendee
    "8660330f": ("1HYBzNGHLnyglmNPUrSEZ74ZLoku9k35U", "v"),   # [Authority] rooftop event, networking
    "IMG_7662": ("12zrAYSyhRl-lwFJfilvsqKlCo2IztiJK", "p"),   # city plaza, facing camera
    "IMG_5203": ("1nE33a6HMmepqTHBSxQCxO__WRmseytXB", "p"),   # office park path, smiling
    "5D3A1A8D": ("1QZegfMXiAQDPR_hvA8-RyanCRBzCeXu6", "p"),   # holding his son in a Sixers jersey (blurred behind a graphic)
}
