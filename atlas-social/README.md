# Atlas Social

FinanceKeem's private publishing tool: write a post once, adjust it per platform, schedule it, and publish it to Instagram, Facebook, TikTok, YouTube Shorts, LinkedIn and X.

Stack: Next.js (App Router) on Vercel · Supabase (Postgres, login, storage) · Inngest (scheduled jobs) · Tailwind.

## Status

| Phase | What | State |
|---|---|---|
| 1 | Base: app shell, schema, owner-only login, media library, platform rules, adapter interface | Done |
| 2 | Connect accounts (OAuth per platform, encrypted tokens, auto-refresh) | Next |
| 3 | Composer with per-platform tabs, live checks and AI captions | |
| 4 | Scheduled publishing with per-platform retries | |
| 5 | Calendar and queue | |
| 6 | Analytics | |

## Setup

1. **Supabase.** Create a project. In the SQL editor, run `supabase/migrations/0001_init.sql`. Under Authentication → URL Configuration, add `http://localhost:3000/auth/callback` (and your production URL's `/auth/callback`) to the redirect URLs.
   The free plan caps uploads at 50 MB per file. For longer videos, raise the `media` bucket's file size limit (Pro plan).
2. **Environment.** Copy `.env.example` to `.env.local` and fill in the Supabase values, `OWNER_EMAIL` and `TOKEN_ENCRYPTION_KEY`.
3. **Run it.**
   ```bash
   npm install
   npm run dev          # http://localhost:3000
   npm run inngest:dev  # background jobs dashboard at http://localhost:8288
   ```
4. **Sign in** with the owner email. Any other address gets no link.

## Checks

```bash
npm test           # platform rules, token encryption, media path safety
npm run typecheck
npm run build
```

## How it fits together

- `lib/rules.ts`: every platform's limits (caption length, hashtags, file types, sizes, aspect ratios, video length). The composer and scheduler both validate against it. **Platforms change these limits:** when a platform rejects a post that passed validation, update the numbers here.
- `lib/platforms/`: one adapter per platform behind the `PlatformAdapter` interface (`authorizeUrl`, `connect`, `refresh`, `publish`, `fetchMetrics`). Switching a platform to an aggregator (Ayrshare, Late, Upload-Post) means registering a different adapter in `lib/platforms/index.ts`.
- `lib/crypto.ts`: platform tokens are AES-256-GCM encrypted with `TOKEN_ENCRYPTION_KEY` before they reach the database, and stored in `social_account_tokens`, which has no row-level-security policies, so only server code with the service-role key can read them.
- Media uploads go straight from the browser to the private `media` bucket, under a folder only the owner can access. Dimensions and duration are read in the browser at upload time.

## Developer apps you'll need (Phase 2)

- **Meta** (Instagram + Facebook): a Business app with Facebook Login for Business. Your Instagram account must be Business or Creator and linked to your Facebook Page. Development mode is enough for your own accounts.
- **Google Cloud**: enable the YouTube Data API v3 and create an OAuth client.
- **LinkedIn**: an app with "Share on LinkedIn" and "Sign In with LinkedIn using OpenID Connect".
- **TikTok for Developers**: an app with Login Kit and Content Posting API. Apply for the audit early; until it passes, posts can only be private.
- **X**: a developer project with OAuth 2.0. Check current API pricing for posting access.
