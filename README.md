Interview Scheduler – Hackathon MVP

This repository contains a Next.js (App Router) app for automating interview scheduling.

Decisions for MVP
- Email notifications only (no SMS)
- ATS demo via CSV import
- Deployment: Vercel (app) + Supabase Postgres (DB)
- Recruiter login: Google Sign‑In (Auth.js)

Tech stack
- Next.js 15, React 19, Tailwind CSS
- Prisma ORM with PostgreSQL (Supabase)
- Auth.js (NextAuth) with Google provider
- Google Calendar API via googleapis
- Email via Resend

Local development
1) Install dependencies
```bash
npm install
```

2) Configure environment
Create `.env` from `.env.example` and fill values.

3) Start dev server
```bash
npm run dev
```
App runs at http://localhost:3000

Environment variables (.env)
See `.env.example` for all variables. Required for end‑to‑end booking in later steps:
- DATABASE_URL: Supabase Postgres pooled connection (PgBouncer)
- DIRECT_URL: Supabase direct connection (for Prisma migrations)
- NEXTAUTH_URL: e.g. http://localhost:3000
- NEXTAUTH_SECRET: `openssl rand -base64 32`
- GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET
- RESEND_API_KEY

Database & Prisma
- Schema lives in `prisma/schema.prisma`
- After models are defined, run migrations:
```bash
npx prisma migrate dev
```

Google OAuth setup (local)
1) Create a Google Cloud project → OAuth consent screen: External (Testing), add tester emails
2) Create OAuth Client ID (Web):
   - Authorized redirect URIs: http://localhost:3000/api/auth/callback/google and http://localhost:3000/api/integrations/google/calendar/callback
   - Authorized origins: http://localhost:3000
3) Put client id/secret into `.env` for both Auth.js and Calendar (can reuse same client)
4) Set scopes are requested by the app during connect

Test Calendar free/busy (after connecting)
1) Start app: `npm run dev`
2) Sign in at `/api/auth/signin`
3) Visit `/settings/integrations` → Connect Google Calendar
4) Call freebusy endpoint:
```bash
curl -X POST http://localhost:3000/api/calendar/freebusy \
  -H 'Content-Type: application/json' \
  --cookie "next-auth.session-token=<your_session_token>" \
  -d '{
    "timeMin": "2025-01-01T09:00:00.000Z",
    "timeMax": "2025-01-02T18:00:00.000Z",
    "timeZone": "UTC"
  }'
```

Scripts
- `npm run dev` – start dev server
- `npm run build` – build
- `npm run start` – start production server
- `npm run lint` – ESLint

Deploy
- Push to GitHub → CI runs lint/build
- Create a Vercel project, connect repo
- Set environment variables in Vercel
- Use Supabase for Postgres and set `DATABASE_URL`

Monorepo/CI
- GitHub Actions workflow at `.github/workflows/ci.yml` runs on PRs/push to main

License
MIT (or your preferred license)
