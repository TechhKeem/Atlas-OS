"""Three talking-head reels cut from Hakeem's Voiceover Bank (to-camera line bank, 2026-12-10).
Each reel = ordered line IDs from video-editor/vo-library/bank-lines.tsv, plus a CTA line spliced from a
Voiceover Library script (audio only, shown over the COMMENT/PLAN glass card).
Camera tags: open (0-3 s zoom + riser), push (reflective slow push), snap (snap out on this line),
close (final explanation / CTA: hard cut closer), alt (alternate punch-in)."""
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
        title="Most Moms Forget|This One Thing",
        name="Most Moms Forget This One Thing",
        lines=[("HOOK-10", "open"), ("MOM-02", "push"), ("MOM-03", "push"), ("MOM-04", "snap"),
               ("STEP-10", "close"), ("STEP-11", "close"), ("STEP-12", "close"), ("STEP-13", "close"),
               ("MOM-05", "close"), ("HELP-04", "close"), ("CLOSE-07", "close")],
        cta=("retiring-traditional-advice", 98.70, 100.20),
        punch={"STEP-10": ("million", "MILLION $ BABY"), "STEP-12": ("Living", "LIVING BENEFITS"),
               "STEP-13": ("permanent", "PERMANENT"), "HELP-04": ("peace", "PEACE OF MIND")},
        key="moms|mom|kids|children|family|depends|job|love|protect|protected|protecting|million|baby|policy|living|benefits|convertible|permanent|young|healthy|peace|plan|insurance|coverage",
        disc=[("STEP-11", "MOM-05", "Coverage, conversion and living-benefit features vary by policy, insurer and state.")],
        ask="MOMS, ARE YOU COVERED?",
    ),
    "paycheck": dict(
        title="Your Balance Is Not|a Paycheck",
        name="Your Balance Is Not a Paycheck",
        lines=[("HOOK-06", "open"), ("TRUTH-01", "alt"), ("TRUTH-02", "alt"), ("TRUTH-05", "push"),
               ("TRUTH-03", "push"), ("TRUTH-07", "snap"), ("STEP-08", "close"), ("STEP-07", "close"),
               ("STEP-06", "close"), ("STEP-09", "close"), ("HELP-02", "close"), ("CLOSE-02", "close")],
        cta=("tsp-question-chain", 91.68, 92.98),
        punch={"TRUTH-02": ("paychecks", "30 YEARS OF PAYCHECKS"), "TRUTH-03": ("outlive", "OUTLIVE"),
               "TRUTH-07": ("month", "EVERY MONTH"), "STEP-08": ("income", "INCOME NUMBER"),
               "STEP-06": ("paycheck", "A PAYCHECK")},
        key="retirement|retire|saving|planning|paychecks|paycheck|bills|outlive|money|balance|month|income|market|savings|pension|insurer|families|plan|30|10",
        disc=[("STEP-06", "HELP-02", "Guarantees are subject to the claims-paying ability of the issuing insurer.")],
        ask="KNOW YOUR NUMBER?",
    ),
    "steps": dict(
        title="3 Steps Before|You Retire",
        name="3 Steps Before You Retire",
        lines=[("HOOK-08", "open"), ("AUTH-02", "alt"), ("AUTH-03", "alt"), ("STEP-01", "alt"),
               ("STEP-02", "alt"), ("STEP-03", "alt"), ("STEP-04", "push"), ("TRUTH-08", "snap"),
               ("AUTH-06", "close"), ("CLOSE-04", "close")],
        cta=("bulletproof-retirement-blueprint", 156.26, 158.62),
        punch={"AUTH-02": ("fiduciary", "LICENSED FIDUCIARY"), "AUTH-03": ("200", "200+ FAMILIES"),
               "TRUTH-08": ("plan", "A PLAN FOR EACH")},
        key="save|last|fiduciary|families|future|step|have|need|month|protect|grow|plan|taxes|inflation|market|guidance|alignment|protection|retirement|purpose|accident|200|2020",
        steps={"STEP-01": "1 · KNOW WHAT YOU HAVE", "STEP-02": "2 · KNOW WHAT YOU NEED", "STEP-03": "3 · PROTECT, THEN GROW"},
        disc=[],
        ask="WHICH STEP ARE YOU ON?",
    ),
}
