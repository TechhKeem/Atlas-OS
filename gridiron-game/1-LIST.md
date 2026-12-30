# What the game needs, and where it stands

✅ in this folder · 🟡 partly there · 🔨 made during the build

| Need | Status | What we have |
|---|---|---|
| 3D engine | ✅ chosen | three.js 0.188 (WebGL), TypeScript, Vite |
| PS4 controller | 🟡 | Browser Gamepad API. Must be proven on your iPad first (stage 1) |
| Player body and rig | ✅ | One free (CC0) human body inside every motion clip, about 7,000 triangles |
| Football motion | 🟡 | 38 real motion-capture clips: throw, catch, run, cut, dive, kick, backpedal, shed, get up |
| Missing motion | 🔨 | Three-point stance, tackle, wrap-up, pass-block engage, stiff arm, juke, handoff, celebrations made for football |
| Helmet, pads, uniform | 🔨 | Modelled in code, coloured from each team's two colours |
| Ball, field, stadium, crowd | 🔨 | Modelled in code. Real grass textures need sites that are blocked today |
| Teams | ✅ | 32 original teams, 8 divisions, colours, crests (`data/teams.json`, `assets/logos/`) |
| Rosters | ✅ | 1,696 fictional players, 53 per team, 21 ratings each (`data/roster.csv`) |
| Roster updates | 🟡 | File format and checker done (`tools/check-roster.py`); the in-game screen is built later |
| Playbook | 🟡 | 17 routes, 7 offence and 5 defence formations, 6 coverages. Full plays are built on these |
| Realism targets | 🟡 | 15 league averages. Sacks, third downs, penalties, fumbles and punts still missing |
| Franchise rules | 🔨 | Specified in the plan |
| Sounds | 🟡 | Crowd (15 s), applause, hits, grass steps, pads. Missing: referee whistle, snap count, big-play roar |
| Commentary | 🔨 | On-screen text calls first. Spoken commentary is a later extra |
| Fonts | ✅ | Barlow and Barlow Condensed |

**Skills and tools:** three.js scene work, animation blending, game AI, simulation tuning, controller-first menu design,
Vitest for rules tests, Playwright for screen tests, `data/` checkers. All free.
