# The Gridline build team

The session's main Claude is the **master agent**: it owns the plan, the contracts between parts (`app/src/*/types.ts`),
`app/src/main.ts`, all commits, and the final check of every helper's work. Helpers never commit.

| Agent | Model | Owns | Why that model |
|---|---|---|---|
| `gridline-render` | Sonnet | `app/src/render/`, `app/scripts/`, `app/public/` | 3D work needs judgement and looking at pictures |
| `gridline-sim` | Sonnet | `app/src/sim/`, `app/test/sim*` | Rules and tuning, checked by tests |
| `gridline-play` | Sonnet | `app/src/play/`, `app/test/play*` | Real-time football: the hardest part, needs judgement |
| `gridline-input` | Haiku | `app/src/input/`, `app/test/input*` | Small, well defined |
| `gridline-qa` | Sonnet | nothing: reads and reports | A fresh pair of eyes on finished stages |

## House rules (every agent)
1. **Original game.** Our own name, art, uniforms, stadiums, menus, sounds and play names. City names, colours, players,
   positions and numbers are facts we may use. Never add league or team logos, nicknames, real uniform or stadium designs,
   or anything taken from or modelled on another football game.
2. The repository is **public**. Nothing from `data/private/` (real players) goes into a commit, a test, a log or a published page.
3. Stay inside your own folders. If a contract in `types.ts` is wrong, report it; do not change it.
4. No new downloads or packages without the master agent's say-so. Credit rules: `LICENSES.md`.
5. Target: iPad Safari, 60 frames a second, landscape. No fullscreen API (it can break shoulder buttons on iPad).
6. Prove it: run the type check and your tests, and report what failed or was not checked.
