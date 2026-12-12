# FK Studio portal

Hakeem's content portal: approvals, scripts to record, results, preferences. One page, `index.html`, that runs in
three places and works out which one it is in:

| Where it is opened | What it shows | Do the buttons reach Connie and Eddy? |
|---|---|---|
| **runway.financekeem.com/studio** (the real one) | Connie's week, Eddy's desk, ideas, flagship scripts, results, Connie's notes, live from Runway | **Yes.** Every button is the same code as his Telegram buttons (Runway `src/portal.js`) |
| The B-Roll Index sheet's Apps Script web app (`apps-script/`) | Reel Rotation, Published, the voiceover library and the shot index | No. It writes only to its own Portal tabs, which nothing reads |
| Anywhere else (the shared preview) | Sample data | No |

Runway serves a copy of this file as `public/studio.html` (repository TechhKeem/Runway). Change it here, then copy
it there with the comment line under `<head>` kept, so the two stay the same.

## What each button does in Runway

| Button | Runway code | Same as |
|---|---|---|
| Approve | `connie-week.decide('ok')`: schedules it on Content360 for its slot | Telegram "Approve ✓" |
| Skip (don't post) | `connie-week.decide('sk')`: takes it off Content360 if already scheduled | Telegram "Skip" |
| Request changes | `startEdit` + `handleEditReply`: Connie rewrites the words, sends a video change to Eddy as a `revise` job, and saves a lasting rule to her notes | Telegram "Edit" and his reply |
| + New idea | `eddy-desk.request`: "right now" makes an urgent job and starts Eddy; "rotation" saves an idea for the next week | Stacy's `eddy` tool |
| Preferences | `connie-week.addPref` / `removePref` | Connie's notes |

Eddy needs no change for any of this: revisions and new reels reach him as ordinary jobs in his Content360 mailbox
(`studio/STUDIO.md`).
