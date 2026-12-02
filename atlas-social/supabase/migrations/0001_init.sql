-- Atlas Social: initial schema.
-- Single owner, but every row carries owner_id + RLS so the browser (anon key)
-- can only ever see the signed-in owner's data.

create type platform as enum ('instagram', 'facebook', 'tiktok', 'youtube', 'linkedin', 'x');
create type account_status as enum ('active', 'expired', 'revoked', 'error');
create type post_status as enum ('draft', 'scheduled', 'publishing', 'published', 'partial', 'failed');
create type target_status as enum ('pending', 'publishing', 'published', 'failed', 'skipped');
create type media_kind as enum ('image', 'video');

-- Connected social accounts (one row per page/profile/channel).
create table social_accounts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  platform platform not null,
  external_id text not null,          -- page id, IG user id, channel id, member URN, ...
  display_name text not null,
  avatar_url text,
  scopes text[] not null default '{}',
  status account_status not null default 'active',
  last_error text,
  token_expires_at timestamptz,
  connected_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, platform, external_id)
);

-- Encrypted tokens live in their own table with RLS enabled and NO policies,
-- so only the service role (server code / background jobs) can read them.
-- Values are AES-256-GCM ciphertext produced by lib/crypto.ts.
create table social_account_tokens (
  account_id uuid primary key references social_accounts(id) on delete cascade,
  access_token_enc text not null,
  refresh_token_enc text,
  updated_at timestamptz not null default now()
);

create table media (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind media_kind not null,
  storage_path text not null,         -- path inside the 'media' storage bucket
  mime_type text not null,
  size_bytes bigint not null,
  width int,
  height int,
  duration_seconds numeric,
  -- Platform-specific renditions, e.g. {"instagram": "path/to/4x5.jpg"}
  variants jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table posts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  caption text not null default '',   -- master caption; targets may override
  media_ids uuid[] not null default '{}',
  status post_status not null default 'draft',
  scheduled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row per post per destination account.
create table post_targets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  post_id uuid not null references posts(id) on delete cascade,
  account_id uuid not null references social_accounts(id) on delete cascade,
  platform platform not null,
  caption text,                       -- null = use posts.caption
  settings jsonb not null default '{}', -- format (reel/story/short), title, first comment, privacy...
  status target_status not null default 'pending',
  external_post_id text,
  permalink text,
  error text,
  attempts int not null default 0,
  published_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (post_id, account_id)
);

create table post_metrics (
  id bigint generated always as identity primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  post_target_id uuid not null references post_targets(id) on delete cascade,
  captured_at timestamptz not null default now(),
  impressions bigint,
  reach bigint,
  views bigint,
  likes bigint,
  comments bigint,
  shares bigint,
  saves bigint,
  raw jsonb
);

create index posts_scheduled_idx on posts (status, scheduled_at);
create index post_targets_post_idx on post_targets (post_id);
create index post_metrics_target_idx on post_metrics (post_target_id, captured_at desc);

-- Keep updated_at current.
create function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger social_accounts_touch before update on social_accounts for each row execute function touch_updated_at();
create trigger social_account_tokens_touch before update on social_account_tokens for each row execute function touch_updated_at();
create trigger posts_touch before update on posts for each row execute function touch_updated_at();
create trigger post_targets_touch before update on post_targets for each row execute function touch_updated_at();

-- Row level security: the owner sees only their rows.
alter table social_accounts enable row level security;
alter table social_account_tokens enable row level security; -- no policies: service role only
alter table media enable row level security;
alter table posts enable row level security;
alter table post_targets enable row level security;
alter table post_metrics enable row level security;

create policy owner_all on social_accounts for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy owner_all on media for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy owner_all on posts for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy owner_all on post_targets for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy owner_read on post_metrics for select using (owner_id = auth.uid());

-- Private storage bucket for uploads. Files live under "<owner_id>/...".
insert into storage.buckets (id, name, public) values ('media', 'media', false)
on conflict (id) do nothing;

create policy media_owner_rw on storage.objects for all
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
