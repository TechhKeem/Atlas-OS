"""Shot plan for the Q&A voiceover reel (times on the cut voice, work/vo.wav). Every clip <= 2.5 s, each used once,
none used in Hakeem's last 25 reels (see video-editor/broll-usage.md). 'G1'..'G3' = full-screen graphics (option 1)."""
END = 41.0  # voice ends 39.56; CTA holds to here
SHOTS = [  # (start, key, source in-point, line)
    (0.00, "IMG_3554", 0.5, "What does retirement actually feel like"),
    (1.76, "IMG_4802", 1.0, "when you never have to worry about money?"),
    (3.66, "IMG_4768", 11.0, "It feels like sleeping with no alarm."),
    (5.75, "IMG_3047", 1.0, "No, can I afford this this month?"),
    (7.88, "copy_528842DB", 12.6, "But how do most people actually get there?"),
    (10.04, "IMG_3690", 1.0, "They set up what's called a private pension,"),
    (11.90, "G1", 0, "a guaranteed paycheck that hits every single"),
    (14.16, "IMG_5197", 5.5, "month for the rest of your life."),
    (15.76, "G2", 0, "So what happens when the market crashes?"),
    (18.20, "IMG_2905", 2.0, "Absolutely nothing. Your check still comes."),
    (20.54, "IMG_6163", 6.3, "The market is irrelevant to you now."),
    (22.38, "88D8E05D", 12.0, "But what if you live longer than expected?"),
    (23.98, "IMG_2212", 3.4, "That's the whole point."),
    (24.96, "G3", 0, "The longer you live, the more you collect."),
    (26.84, "IMG_4774", 6.0, "You literally cannot outlive it."),
    (28.66, "IMG_4536", 4.0, "So what does that do to your day to day?"),
    (30.98, "IMG_6240", 4.0, "You stop making decisions based on fear."),
    (32.96, "IMG_3659", 1.0, "You book the trip."),
    (33.88, "IMG_5202", 7.0, "You help your grandkids."),
    (35.06, "IMG_6239", 6.5, "You live."),
    (36.16, "IMG_3192", 5.0, "How do you set one up?"),
    (37.40, "IMG_8799", 6.0, "Comment the word PLAN"),
    (39.10, "IMG_3175", 10.0, "and let's build yours."),
]
def shots():
    out = []
    for i, (s, k, ss, line) in enumerate(SHOTS):
        e = SHOTS[i + 1][0] if i + 1 < len(SHOTS) else END
        out.append(dict(i=i, start=s, end=e, dur=round(e - s, 3), key=k, ss=ss, line=line))
    return out
if __name__ == "__main__":
    for s in shots(): print(f"{s['start']:6.2f} {s['dur']:5.2f} {s['key']:15s} {s['line']}"); assert s["dur"] <= 2.5, s
