# Gridline (working title)

Original pro-football game for iPad with a PS4 controller. Research and assets only; the game is not built yet.

- `1-LIST.md`: everything needed and its status
- `PLAN.md`: how it gets built, in 8 stages
- `LICENSES.md`: sources and required credits
- `data/`: city teams (`teams-cities.json`, the main set), original teams, rosters, playbook base, realism targets
- `assets/`: motion, field textures, sounds, logos, fonts (`logos/_preview.png` shows all 32 teams)
- `tools/`: `fetch-motion.sh`, `build-data.py` (overwrites `roster.csv`), `check-roster.py`

**Real players:** kept in `data/private/`, which is never uploaded because this repository is public. Refresh:
`fetch-rosters.sh` → `build-real-roster.py` → `verify-real-roster.py` (must show zero differences) → `check-roster.py`.

**Roster updates:** edit `data/roster.csv` in Numbers, Excel or Sheets, export as CSV, run `python3 tools/check-roster.py file.csv`.
