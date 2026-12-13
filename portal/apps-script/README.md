# Connie's Studio: put it live (about 10 minutes, once)

> **Use runway.financekeem.com/studio instead** for approving content: that version drives Connie and Eddy (see `../README.md`).
> This Apps Script version only shows the sheet (Reel Rotation, Published, voiceovers, footage); what you do in it is
> saved to its own Portal tabs, which Connie and Eddy do not read.

The portal runs inside your Google account as an Apps Script web app. It is private to you and free.
It **reads** Connie and Eddy's working sheet (**B-Roll Index** in Launch Video) and never changes their tabs.
It **writes** only to three tabs of its own, created the first time you use them:

| Tab | What lands there |
|---|---|
| Portal Decisions | Every Approve, Request changes and Reject, with the time and your note |
| Portal Ideas | Every new idea, marked "Right now" or "Rotation" |
| Portal Notes | Standing preferences you add (removed ones are marked Active = No, never deleted) |

## Steps

1. Open the **B-Roll Index** sheet. Menu: **Extensions → Apps Script**.
2. In the editor, select everything in `Code.gs`, delete it, and paste in [`Code.gs`](Code.gs) from this folder.
3. Click **+** next to Files → **HTML**, name it `Index` (no extension), delete what's in it, and paste in
   [`../index.html`](../index.html) (the whole file).
4. Click **Save** (the disk icon).
5. Click **Deploy → New deployment**. Gear icon → **Web app**.
   - Description: `Connie's Studio`
   - Execute as: **Me**
   - Who has access: **Only myself**
6. Click **Deploy**, then **Authorize access**, pick your info@ account. Google warns the app isn't verified because you
   made it: click **Advanced → Go to (project) (unsafe)** → **Allow**. It asks for your spreadsheets only.
7. Copy the **Web app URL** (ends in `/exec`). Open it on your phone and **Add to Home Screen**.

## Updating it later

Paste the new files, Save, then **Deploy → Manage deployments → pencil icon → Version: New version → Deploy**.
The URL stays the same.

## What is not connected yet

- Approvals are recorded in Portal Decisions, but Connie and Eddy don't read that tab yet: keep approving the way you
  do today until they do.
- Ideas are recorded in Portal Ideas, but Stacy doesn't pick them up from there yet.
- Results: views, leads and calls are still sample numbers until the social accounts are connected.
