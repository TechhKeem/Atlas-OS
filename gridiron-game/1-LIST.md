# What the game needs, and where it stands

✅ in this folder · 🟡 partly there · 🔨 made during the build

| Need | Status | What we have |
|---|---|---|
| 3D engine | ✅ chosen | three.js 0.188 (WebGL), TypeScript, Vite |
| PS4 controller | 🟡 | Browser Gamepad API. Must be proven on your iPad first (stage 1) |
| Player body and rig | ✅ | One free (CC0) human body inside every motion clip, about 7,000 triangles |
| Football motion | 🟡 | 76 clips: 38 real motion-capture (throw, catch, cut, dive, kick, backpedal, shed) and 38 game-ready (sprint, block push, hits, falls, QB slide, get up, celebration) |
| Missing motion | 🔨 | Three-point stance, wrap-up tackle and juke must be made. Stiff arm, shoulder tackle and handoff have rough stand-ins |
| Helmet, pads, uniform | 🔨 | Modelled in code, coloured from each team's two colours |
| Ball, field, stadium, crowd | 🟡 | Grass textures in `assets/field/`. Ball, stadium and crowd are modelled in code |
| Teams | ✅ | **Main set:** 32 city teams, such as "Philadelphia Football Team", in their city's team colours, plain uniforms, no nicknames or logos (`data/teams-cities.json`). Extra set: 32 original teams with crests (`data/teams.json`, `assets/logos/`) |
| Rosters | ✅ | 2,624 real players: every active, injured and practice-squad player ESPN lists, on his real city team, with number, position, injury status, today's depth chart, college, experience and contract (private file). Extra set: 1,696 fictional players (`data/roster.csv`) |
| Roster updates | 🟡 | File format, checker and refresh tools done (`tools/fetch-rosters.sh`, `build-real-roster.py`, `verify-real-roster.py`, `check-roster.py`); the in-game screen is built later |
| Playbook | 🟡 | 17 routes, 7 offence and 5 defence formations, 6 coverages. Full plays are built on these |
| Realism targets | 🟡 | 15 league averages. Sacks, third downs, penalties, fumbles and punts still missing |
| Franchise rules | 🔨 | Specified in the plan |
| Sounds | 🟡 | Crowd loop and roar, applause, referee whistle, kick, pad hits, grass steps. Not yet checked by ear. Missing: snap count |
| Commentary | 🔨 | On-screen text calls first. Spoken commentary is a later extra |
| Fonts | ✅ | Barlow and Barlow Condensed |

**Skills and tools:** three.js scene work, animation blending, game AI, simulation tuning, controller-first menu design,
Vitest for rules tests, Playwright for screen tests, `data/` checkers. All free.
