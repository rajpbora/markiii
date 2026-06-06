# QualForge — Frontend (local dev)

Quick guide to run the Next.js frontend locally.

> **Which screens are real?** See [`docs/FRONTEND-STATUS.md`](docs/FRONTEND-STATUS.md) for a
> route-by-route catalog of what is wired to the backend (LIVE) vs. placeholder/demo data.

## Prerequisites 

- **Node.js** 20+ (LTS recommended)
- **npm** (ships with Node)

## 1. Install dependencies

```bash
npm install
```

## 2. Environment variables

Copy the example env file and fill in your Supabase credentials:

```bash
cp .env.local.example .env.local
```

| Variable | Required | Notes |
|----------|:--------:|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Browser / RLS client key |
| `SUPABASE_SECRET_KEY` | Yes | Server-side system writes |
| `NEBIUS_API_KEY` | No | Leave blank to run offline from cached fixtures |
| `ANTHROPIC_API_KEY` | No | Only used for brochure web search; blank → cached brochure |

Never commit `.env.local` — it is gitignored.

## 3. Start the dev server

```bash
npm run dev
```

Open **http://localhost:3000**

### Routes

| URL | Description |
|-----|-------------|
| `/login` | Production auth (v1) |
| `/dashboard` | Equipment / projects hub (v1) |
| `/` | Wizard — intake → verify → gaps → workspace (v1) |
| `/v2/login` | v2 design-system auth |
| `/v2/dashboard` | v2 hub (requires sign-in) |
| `/v2` | v2 screen gallery |

Unauthenticated visits to protected routes redirect to `/login` (v1) or `/v2/login` (v2).

## 4. Other scripts

```bash
npm run typecheck   # TypeScript — no emit
npm run build       # Production build
npm run start       # Serve production build (run build first)
npm run lint        # ESLint
npm test            # Vitest
```

## Troubleshooting

### "Internal Server Error" or blank page on `/v2/login`

Usually a **stale `next dev` process** on port 3000. Only one dev server should run at a time.

**Windows (PowerShell):**

```powershell
netstat -ano | findstr ":3000 " | findstr LISTENING
# Note the PID in the last column, then:
Stop-Process -Id <PID> -Force
npm run dev
```

If port 3000 is taken, Next.js picks 3001, 3002, etc. — check the terminal for the actual URL.

### Auth errors / redirect loops

Confirm `.env.local` has valid Supabase URL and keys. Restart `npm run dev` after changing env vars.

### Offline demo (no LLM keys)

With `NEBIUS_API_KEY` and `ANTHROPIC_API_KEY` blank, the Sejong tablet-press scenario can run from cached fixtures in `data/fixtures/`.

## Dark mode

Use the **moon / sun** button (bottom-right on every page, or in the v2 top bar next to Sign out). Theme follows your system preference by default and is saved in the browser.

## More detail

Product overview, architecture, and deployment: see [README.md](./README.md).


<!-- Field	Value
Email
demo@qualforge.test
Password
DemoQualForge1! -->
