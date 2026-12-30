# Gridline (working title)

Original pro-football game for iPad with a PS4 controller. The game itself is in `app/`; this folder also holds the research, data and assets.

- `1-LIST.md`: everything needed and its status
- `PLAN.md`: how it gets built, in 8 stages
- `LICENSES.md`: sources and required credits
- `data/`: city teams (`teams-cities.json`, the main set), original teams, rosters, playbook base, realism targets
- `assets/`: motion, field textures, sounds, logos, fonts (`logos/_preview.png` shows all 32 teams)
- `tools/`: `fetch-motion.sh`, `build-data.py` (overwrites `roster.csv`), `check-roster.py`

**Real players:** kept in `data/private/`, which is never uploaded because this repository is public. Refresh:
`fetch-rosters.sh` → `build-real-roster.py` → `verify-real-roster.py` (must show zero differences) → `check-roster.py`.

**Roster updates:** edit `data/roster.csv` in Numbers, Excel or Sheets, export as CSV, run `python3 tools/check-roster.py file.csv`.

## Where the build stands (2026-12-30)

Gridline is an original game: its own name, look, uniforms, stadium and play names.

- Done: stages 1 to 4 (controller and speed page, rules and simulation, one playable drive, full 11-on-11 game with
  defence, kicking, penalties and final statistics). All tests pass: `cd app && npx vitest run`.
- Plays: 32 offence and 14 defence formations, 170 plays and 56 calls. Choose by formation or by run and pass; □ flips the
  play on the call sheet and again at the line. Formations are ordinary football ones; play names and pairings are ours.
- Defence buttons: ○ switches player before the snap and during the play (keep pressing to go round everybody), □ dives,
  ✕ tackles, △ swats, R2 sprints. Kicks: the foot meets the ball, the camera follows it downfield and then turns with the returner.
- Not confirmed yet: a real PS4 controller and speed on a real iPad, in Safari.
- Next: stage 5 (Exhibition: team choice and options), then stage 6 (Rosters screen, the top priority), 7 (Franchise), 8 (polish).
- The page uses made-up players. Real rosters stay in `data/private/`, which is not in git because this repository is public.
