# Build plan: "Gridline" (working title)

An original 11-on-11 pro-football game for iPad, played with a PS4 controller. Two modes: **Exhibition** and
**Franchise**. Plus a **Rosters** screen.

## Teams and players
- **You play as city teams:** "Philadelphia Football Team", "Dallas Football Team", with real current players, positions and
  numbers. Uniforms are plain designs of our own in each city's team colours. No nicknames, no logos.
- Two-team cities are told apart by colour: New York Blue and New York Green, Los Angeles Royal and Los Angeles Sky.
- The 32 original teams with crests stay in as an extra set.
- **Full rosters:** every active, injured and practice-squad player. An **Injuries** switch in both modes: *Off* = everyone
  healthy and the best lineup plays; *Real* = today's injuries and today's real depth chart.
- The real players load from a private file through the Rosters screen, because the code repository is public.

## What "accurate" means here
- **Accurate football:** real rules, field size, formations, clock and results that match pro averages.
- **Familiar feel:** behind-the-offence camera, play-call screen, receiver buttons, sticks for moves.
- **Not a PS5 look:** PS5 games use large teams and scanned players. Expect a clean, stylised 3D look at a steady
  60 frames a second, not photo-real faces.

## How it runs on the iPad
A web app you open once in Safari and add to the Home Screen. It opens full screen like an app, works offline and needs
no App Store.
- It should not live inside a Claude page: those pages run in a restricted frame that can't work offline, and controller
  support there is unconfirmed.
- Known risk: a WebKit report says shoulder buttons stop working when a web page uses the fullscreen command on iPad.
  Home Screen launch avoids that command. Stage 1 tests it on your iPad before anything else is built.
- Fallback: wrap the same game as a real iPad app. That needs a Mac with Xcode and an Apple developer account.

## Controller
| Input | Before snap | Passing | Running | Defence |
|---|---|---|---|---|
| Left stick | Move selected player | Move in pocket | Run | Move |
| Right stick | Look around | Throw away (click) | Juke, spin, truck | Hit, swat |
| ✕ | Snap | Receiver 1 | Dive / slide | Switch player |
| ○ □ △ | Audible, hot route, motion | Receivers 2-4 | Spin, stiff arm, hurdle | Tackle, strip, intercept |
| R1 | Shift protection | Receiver 5 | Protect ball | Swat |
| L2 / R2 | Show play / zoom | Pump fake / scramble | Slow / sprint | Strafe / sprint |
| Options | Pause | Pause | Pause | Pause |

Tap = lob, hold = bullet. All buttons can be remapped. The PS button, touchpad and rumble are not used, because
they are reported not to work on iPad.

## Stages (each ends with something you can play or check)

**1. Controller and speed test.** One page: live button display, 22 animated players on a field, frame counter.
*Pass:* every button works from the Home Screen, and 60 fps on your iPad. If not, we change approach here.

**2. Game rules with no graphics.** Downs, clock, penalties, scoring, kicks, overtime, and a play-by-play engine that uses
ratings. *Pass:* rules tests are green and 1,000 simulated games land within 7% of `data/tuning-targets.json`.

**3. One playable drive.** Snap, throw, catch, run, tackle, camera, passing and running controls. Helmets, pads and
uniforms. *Pass:* you play a drive and it feels right. This is the hardest stage and gets the most feedback rounds.

**4. Full 11-on-11 play.** Blocking, coverage and pursuit AI, defence controls, turnovers, special teams, about 60 offence
and 30 defence plays, play-call screen. *Pass:* full game, start to finish.

**5. Exhibition.** Team select, home/away, quarter length, four difficulties, weather, stadium and crowd, replays, stats,
one player vs CPU or two controllers. *Pass:* you finish three games with no blocking bug.

**6. Rosters screen (top priority).** Search and filter by team, position and status. Load a fresh roster file and see what
changed (signed, moved, injured, new number) before accepting it; your own edits are kept unless you choose otherwise.
Switch between the city teams and the original teams. Edit team names, cities and colours, any player or depth chart, move players, import a CSV from the Files app, preview changes,
error messages in plain words, undo, reset, and share the file back out. A new roster never alters a franchise already
in progress unless you choose to apply it. *Pass:* a 2,624-player update loads and undoes cleanly.

**7. Franchise.** Pro-league structure: 32 teams, 2 conferences, 8 divisions of 4. 17-game schedule, standings and tiebreakers, 14-team playoffs and final, simulate or play any game,
injuries, player growth and ageing, 53 active players plus injured reserve and practice squad, real contracts where known and salary cap, trades, free agency, scouting and a 7-round draft, 30
seasons. Autosave plus backup file. *Pass:* 30 seasons simulate without broken rosters or cap errors.

**8. Polish.** Sound, lighting, menus, commentary text, tuning, credits screen.

## How the game is put together
- `sim/` rules, AI and ratings: no graphics, seeded, so any play can be repeated exactly and tested
- `render/` field, players, camera, animation · `input/` controller · `ui/` menus · `modes/` exhibition, franchise, rosters
- One simulation engine serves both played and simulated games, so franchise results match what you see on the field

## Biggest risks
| Risk | Answer |
|---|---|
| Tackles and blocks look stiff: we found no free football tackle capture | Hand-made poses blended with physics; first tried in stage 3 |
| Shoulder buttons or speed on your iPad | Stage 1 decides before we invest further |
| Safari can clear saved data | Home Screen install, autosave and an exportable backup |
| CPU opponents feel dumb or unfair | Difficulty changes reaction time and awareness first, not hidden boosts |
