-- Initial schema: notes, folders, tags, links, tasks, time blocks, sources, inbox.
-- Every row carries user_id and is protected by row-level security, so the
-- app is single-user today and multi-user ready later.
-- Deletes are soft (deleted_at) so mistakes, human or Claude, are recoverable.

create extension if not exists "pgcrypto";

-- Helper: keep updated_at fresh.
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- Folders (one level deep for v1, parent_id kept for later).
create table public.folders (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  name        text not null,
  parent_id   uuid references public.folders on delete set null,
  sort_order  double precision not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz
);

-- Notes.
create table public.notes (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users on delete cascade,
  title         text not null default '',
  body_md       text not null default '',
  folder_id     uuid references public.folders on delete set null,
  is_daily      boolean not null default false,
  daily_date    date,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz,
  search_vector tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(body_md, '')), 'B')
  ) stored,
  constraint daily_has_date check (not is_daily or daily_date is not null)
);
create index notes_search_idx on public.notes using gin (search_vector);
create index notes_user_updated_idx on public.notes (user_id, updated_at desc);
create unique index notes_one_daily_per_day on public.notes (user_id, daily_date)
  where is_daily and deleted_at is null;

-- Tags.
create table public.tags (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  name       text not null,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table public.note_tags (
  note_id uuid not null references public.notes on delete cascade,
  tag_id  uuid not null references public.tags on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  primary key (note_id, tag_id)
);

-- Backlinks.
create table public.links (
  from_note_id uuid not null references public.notes on delete cascade,
  to_note_id   uuid not null references public.notes on delete cascade,
  user_id      uuid not null default auth.uid() references auth.users on delete cascade,
  primary key (from_note_id, to_note_id)
);

-- Tasks.
create type public.task_status as enum ('open', 'done');

create table public.tasks (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users on delete cascade,
  title        text not null,
  notes_md     text not null default '',
  status       public.task_status not null default 'open',
  due_date     date,
  estimate_min integer check (estimate_min is null or estimate_min > 0),
  note_id      uuid references public.notes on delete set null,
  sort_order   double precision not null default 0,
  completed_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  deleted_at   timestamptz
);
create index tasks_user_status_idx on public.tasks (user_id, status, due_date);

-- External sources (Google Calendar now; Notion, Todoist later).
create type public.source_kind as enum ('google_calendar', 'notion', 'todoist');

create table public.sources (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users on delete cascade,
  kind            public.source_kind not null,
  credentials_ref text,
  sync_token      text,
  settings        jsonb not null default '{}'::jsonb,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- Time blocks: a task scheduled onto an external calendar.
create table public.time_blocks (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users on delete cascade,
  task_id           uuid not null references public.tasks on delete cascade,
  source_id         uuid references public.sources on delete set null,
  external_event_id text,
  start_at          timestamptz not null,
  end_at            timestamptz not null,
  created_at        timestamptz not null default now(),
  constraint block_has_length check (end_at > start_at)
);
create index time_blocks_user_start_idx on public.time_blocks (user_id, start_at);

-- Inbox: raw quick captures waiting to be processed.
create table public.inbox_items (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users on delete cascade,
  raw_text          text not null,
  captured_at       timestamptz not null default now(),
  processed_at      timestamptz,
  processed_note_id uuid references public.notes on delete set null,
  processed_task_id uuid references public.tasks on delete set null
);
create index inbox_unprocessed_idx on public.inbox_items (user_id, captured_at desc)
  where processed_at is null;

-- updated_at triggers.
create trigger folders_touch before update on public.folders
  for each row execute function public.touch_updated_at();
create trigger notes_touch before update on public.notes
  for each row execute function public.touch_updated_at();
create trigger tasks_touch before update on public.tasks
  for each row execute function public.touch_updated_at();
create trigger sources_touch before update on public.sources
  for each row execute function public.touch_updated_at();

-- Row-level security: each user sees only their own rows.
do $$
declare t text;
begin
  foreach t in array array[
    'folders','notes','tags','note_tags','links','tasks','sources','time_blocks','inbox_items'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "own rows" on public.%I for all
         using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;
