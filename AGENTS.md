# AGENTS.md

## Cursor Cloud specific instructions

QualForge is a single Next.js 15 app (`npm` monorepo). There is no docker-compose or separate backend service. Full local development requires **hosted or local Supabase** plus the Next.js dev server.

### Services

| Service | Port | Required for E2E |
|---------|------|------------------|
| Next.js dev server | 3000 | Yes |
| Local Supabase API | 54321 | Yes (or use hosted project) |
| Supabase Postgres | 54322 | Yes (local only) |
| Supabase Studio | 54323 | Optional |
| Mailpit (auth emails) | 54324 | Optional |

### Local Supabase (recommended for cloud agents)

The repo ships SQL migrations in `supabase/migrations/` but no committed `.env.local`. For a self-contained dev stack:

1. **Docker** must be running (`dockerd` with `fuse-overlayfs` storage driver works in this VM).
2. Start Supabase: `npx supabase start` (applies migrations automatically; first run pulls images).
3. Copy keys from `npx supabase status` into `.env.local` (from `.env.local.example`):
   - `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` → Publishable key from status
   - `SUPABASE_SECRET_KEY` → Secret key from status
4. Leave `NEBIUS_API_KEY` and `ANTHROPIC_API_KEY` blank for **offline fixture mode** (Sejong demo).

Health check: `curl http://127.0.0.1:3000/api/health` should return `{"ok":true,...}` once Next.js is running with valid env.

### Standard commands

See `package.json` scripts and `README.md`:

- **Dev server:** `npm run dev` → http://localhost:3000
- **Lint:** `npm run lint`
- **Typecheck:** `npm run typecheck`
- **Unit tests:** `npm test` (no services required; 60 tests)
- **Production build:** `npm run build`

### Auth and demo flow

Middleware gates all routes except `/login`, `/signup`, and `/api/health` when Supabase env is set. Without env vars, the app boots but DB routes fail.

Hello-world E2E: sign up or sign in → `/dashboard` → add equipment → intake wizard → verify specs → gap elicitation. The Sejong tablet-press demo text on the intake page works with offline fixtures.

### Gotchas

- **Supabase does not persist across VM snapshots** unless Docker volumes are saved; re-run `npx supabase start` and refresh `.env.local` keys if the stack was recreated.
- **Do not commit `.env.local`** — it is gitignored.
- `middleware.ts` uses Supabase SSR on the Edge runtime; `next build` may warn about Node APIs in `@supabase/supabase-js` — this is expected and non-blocking.
- Hosted Supabase projects need all 15 migrations applied manually (SQL editor or CLI); local `supabase start` handles this automatically.
