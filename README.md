# Productivity

A quiet, fast home for notes, tasks and your Google Calendar. Next.js (App Router) + Supabase.

## Architecture

```
src/
  services/        The service layer: the only code that reads or writes data.
    notes.ts       notes, folders, tags, backlinks, daily note, search
    tasks.ts       tasks
    capture.ts     quick capture inbox -> note or task
    calendar.ts    pluggable calendar sources + time blocks
    parse-capture.ts  "[] call dentist @tomorrow #health" parser
  lib/             Supabase clients, getServices() for server code
  app/             Routes. Server components and actions call getServices().
  components/      UI only. Never touches the database.
supabase/migrations  SQL schema with row-level security
```

Rule: components and routes call `getServices()`, never Supabase directly. The MCP server (weeks 7 to 8) will wrap the same `createServices(db)`.

## Setup

1. Create a free Supabase project. In SQL editor, run `supabase/migrations/0001_init.sql`.
2. Google sign-in: in Google Cloud Console create an OAuth client (Web). Add the redirect URI Supabase shows under Authentication > Providers > Google, then paste the client ID and secret there.
3. In Supabase Authentication > URL configuration, add `http://localhost:3000/auth/callback` and `https://productivity-reimagined.vercel.app/auth/callback` to Redirect URLs.
4. `cp .env.example .env.local` and fill in the URL and anon key.
5. `npm install && npm run dev`

## Scripts

`npm run dev` · `npm run build` · `npm test` · `npm run typecheck` · `npm run lint`

## Capture syntax

| Marker | Meaning |
| --- | --- |
| `[]` at the start | make it a task |
| `#tag` | tag |
| `@today` `@tomorrow` `@fri` `@2026-12-24` | date |
