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
- DATABASE_URL: Supabase Postgres connection string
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
