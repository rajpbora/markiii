# AGENTS.md

Guidance for cloud agents and automated development environments working on **QualForge**.

## Cursor Cloud specific instructions

### Product overview

QualForge is a Next.js 15 compliance-documentation copilot (equipment qualification / CQV). One app (`npm run dev` on port 3000) talks to **Supabase** (Auth, Postgres, Storage). LLM keys (Nebius, Anthropic) are optional — leave blank to run the **offline Sejong demo** from `data/fixtures/`.

### Services

| Service | Required? | How to start |
|---------|-----------|--------------|
| **Docker daemon** | Yes (local Supabase) | See below — must be running before `supabase start` |
| **Local Supabase** | Yes for full dev | `supabase start` (applies `supabase/migrations/`) |
| **Next.js dev server** | Yes | `npm run dev` → http://localhost:3000 |
| **Nebius / Anthropic** | Optional | Offline fixtures work without keys |

### First-time / cold-start checklist

1. **Dependencies:** `npm install` (handled by the VM update script).
2. **Docker:** If `docker info` fails, start the daemon (this environment uses `fuse-overlayfs`):
   ```bash
   sudo dockerd > /tmp/dockerd.log 2>&1 &
   sudo chmod 666 /var/run/docker.sock
   ```
3. **Supabase CLI:** Install once if missing — extract the [release tarball](https://github.com/supabase/cli/releases) to `$HOME/.local/share/supabase` and add to `PATH`:
   ```bash
   export PATH="$HOME/.local/share/supabase:$PATH"
   ```
4. **Start Supabase:** From repo root:
   ```bash
   supabase start
   ```
   Migrations `0001`–`0015` apply automatically. Studio: http://127.0.0.1:54323
5. **`.env.local`:** Not committed. Create from `supabase status` output:
   ```bash
   supabase status -o env | grep -E '^(NEXT_PUBLIC_SUPABASE_URL|NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY|SUPABASE_SECRET_KEY)='
   ```
   Copy those three vars into `.env.local`. Leave `NEBIUS_API_KEY` and `ANTHROPIC_API_KEY` empty for offline demo.
6. **Demo user:** Sign up once via http://localhost:3000/signup or Supabase Auth API. Default E2E credentials: `demo@qualforge.test` / `DemoQualForge1!`
7. **Dev server:** `npm run dev`

### Verify the environment

| Check | Command |
|-------|---------|
| Health | `curl http://localhost:3000/api/health` → `{"ok":true,...}` |
| Lint | `npm run lint` |
| Types | `npm run typecheck` |
| Unit tests | `npm test` (Vitest, no external services) |
| Build | `npm run build` |

**Hello-world flow (offline):** Login → `/intake` (pre-filled Sejong text) → **Extract specifications** → verify page loads spec from fixtures → **Lock specs** (signer dropdown) → gaps → workspace. No LLM keys required.

### Playwright E2E

- `npm run test:e2e` requires `NEBIUS_API_KEY` (global setup fails without it) plus `E2E_RUN_ID` for the workspace project.
- `npm run test:e2e:wizard` is a slow live-Nebius full wizard path (~30 min).
- Unit tests (`npm test`) are the reliable CI signal when LLM keys are absent.

### Gotchas

- **Lock specs UI** uses an org-member `<select>` (not a free-text signer field); ensure `/api/users` returns at least one profile after signup.
- **`supabase start`** requires Docker socket access; permission errors → `sudo chmod 666 /var/run/docker.sock`.
- **No `supabase/seed.sql`** in repo — create users via signup, not seed.
- **Dev server hot reload** does not pick up new env vars; restart `npm run dev` after editing `.env.local`.
- Hosted Supabase works too — set the three Supabase env vars from your project dashboard instead of local CLI.

### Standard commands

See `README.md` and `package.json` scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `test:e2e`, `test:e2e:wizard`.
