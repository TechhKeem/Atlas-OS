# Setting up the FK Management HQ project in Claude Code

One project for the whole business. Both departments (Build and Operate) live in it as lanes, because the agents run on
the platforms you build and each lane needs to know the other.

Projects is a cloud feature of Claude Code (public beta). It is in the **Projects** sidebar at claude.ai/code, or the Code
tab of the desktop app (sometimes under **More**). If you don't see it yet, it is still rolling out to your account.

## 1. Create the project

1. **Projects → New project.** Name: **FK Management HQ**.
2. **Goal:** "Build and run FK Management: the platforms (Runway, sites, funnels, Connie's Studio) and the agent team
   Stacy manages (Connie, Eddy, Counsel, Runner, Shield, Coach, Hunter, Closer)."
3. **Repositories:** add both.
   - `TechhKeem/Runway`: the console and every agent except Eddy's editing.
   - `TechhKeem/Atlas-OS`: the video editor, Eddy's studio, Connie's Studio source, the reel skills.
4. **Instructions:** paste everything under the line in `fk-project/INSTRUCTIONS.md`.
5. **Environment:** choose **atlas-os**, your existing cloud environment. It already holds the Content360 and Runway
   keys and the allowed hosts the agents and the editor use. Rename it to "FK Management" if you like.

## 2. What you don't need to upload

- **Skills.** Nothing to gather:
  - The reel and video skills (`fk-reel`, the four `fk-edit-*`, HyperFrames) are files in Atlas-OS `.claude/skills/`.
    Every thread that opens Atlas-OS loads them.
  - Your `fk-*` skills (brand voice, content writing, cold email, follow-up, ad creatives, LinkedIn carousel, daily
    opportunity, lead enhancer, content research, high-intent search, Notion workspace) are on your account and already
    load in cloud sessions. Manage them at claude.ai/customize/skills.
- **"The folder the agents operate from."** That is the Runway repo. Its code is on GitHub, so the project reads it
  directly.
  - The Runway folder on your Desktop is a frozen copy: Runway runs only on Render.
  - Don't upload its `data/` folder or `.env`. They hold client records and keys.
  - Keep the Desktop copy pushed to GitHub, so the project sees what you see.
- **Brand kit.** It is in the project instructions, and copies are in both repos.

## 3. Working in it day to day

- **One thread per task, lane first in the name:** "BUILD · quiz funnel v2", "OPS · Connie's week",
  "OPS · Hunter targeting".
- **Pick the repo by where the work lives:**
  - Agent behaviour, platform code, sites → Runway.
  - Reels, carousels, Connie's Studio page → Atlas-OS.
  - A change that touches both (for example a new Connie's Studio button): run one thread per repo.
- **Directing an agent vs. changing it:**
  - Telling Stacy what to do is still done in Telegram or Mission Control.
  - A thread here is for changing *how* an agent works (its code, rules or schedule), or for work you want done right
    now in the thread.
- **Project memory:** it keeps decisions and things waiting on outside approvals (Google Business Profile, Pinterest).
  You can say "remember that…" in any thread.

## 4. Move the scheduled tasks in

These run today as standalone scheduled tasks. Bring them into the project so they get its instructions and memory:

| Scheduled task | When (ET) | Lane |
|---|---|---|
| Eddy's studio: reels for Connie | 4 AM, 10 AM, 4 PM daily | Operate |
| Morning brief | 8 AM daily | Operate |
| Heartbeat | every few hours | Operate |
| Watch for partner replies | 4×/day, ends Dec 24 | Operate |
| Reevaluate posting plan | once, Jan 10 2027 | Operate |

Do this step after you've used the project for a few days and are happy with it. A scheduled task that fails sends no
reel, so move Eddy's last.

## 5. One gap to close

Runway has no `CLAUDE.md`, so a thread that opens it starts with no house rules until it finds `FILES.md`. A short one
fixes that: point to `FILES.md` and `docs/ARCHITECTURE.md`, and state the three rules:

- no calculating;
- proposing is not doing;
- Notion's rate limit.
