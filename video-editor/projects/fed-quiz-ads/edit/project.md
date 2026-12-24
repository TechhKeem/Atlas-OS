# Federal-employee FB ads for the retirement quiz (2026-12-24)

Three paid-ad reels (Facebook/Instagram ads, not the organic rotation), all from the Dec 24 Raw Footage uploads, all ending
on the same CTA take from "RMDs.mp4": "Free retirement quiz. It takes two minutes, and you'll know exactly where you stand."
On-screen CTA: glass "FEDERAL EMPLOYEES / FREE RETIREMENT QUIZ / TAP LEARN MORE" + 1.3 s end card (FK MANAGEMENT,
"Educational only. Not affiliated with OPM or any government agency. Not investment advice."). The ad's Learn More button
should point to hello.financekeem.com.

| Ad | Source | Title (frame 0) | B Roll (new, unused) |
|---|---|---|---|
| fers | FERS Pension.MP4 | Most Feds Get Their Pension Math Wrong | IMG_4019 (overhead, notebook) |
| mra | MRA isn't 55.MP4 | Feds: You Probably Can't Retire at 55 | IMG_4021 (paperwork at table) |
| sick | Unused Sick Leave.MP4 | Feds, Don't Burn Your Sick Leave | IMG_4020 (writing, front) |

Cut: retakes and the spoken "follow for more and share" endings removed; FERS also drops the COLA aside (exceptions for
special-category retirees made it too long to caption accurately). Added on screen (my additions, check): MRA "Retire at
57 -> 25% smaller (unless you postpone it)" and "56 for 1953-1964"; FERS example labelled hypothetical.
Pipeline: `python edit/cut.py <ad>` -> `edit/render.sh <ad>`.
