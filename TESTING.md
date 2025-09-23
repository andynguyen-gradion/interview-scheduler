# Testing Guide

This document explains how to test the Interview Scheduler end-to-end, including API calls with curl.

## Prerequisites
- Env configured (see `env.example`):
  - DATABASE_URL, DIRECT_URL
  - NEXTAUTH_URL, NEXTAUTH_SECRET
  - GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET
  - RESEND_API_KEY, RESEND_FROM
  - APP_URL, CRON_SECRET, ATS_WEBHOOK_SECRET
- DB migrated:
```
npx prisma migrate dev
```
- Dev server:
```
npm run dev
```

## 1) Recruiter login and Google Calendar connect
- Visit `/api/auth/signin` → Sign in with Google
- Connect Calendar: `/settings/integrations` → “Connect Google Calendar”
- Verify: you should be redirected back with `?connected=google` and a token stored in DB (`CalendarConnection`)

## 2) Create a booking link (UI)
- Visit `/settings/links`
- Enter Title (optional), Duration, and Timezone → Create link
- Copy the link slug; public page is at `/book/[slug]`

## 3) Fetch available slots (Public API)
Replace `YOUR_SLUG` and timezone as needed.
```
curl -s "http://localhost:3000/api/public/booking-links/YOUR_SLUG/slots" | jq
```
Response contains suggested slots with ISO times.

## 4) Book a slot (Public API)
Pick a slot from step 3. Replace `START_ISO` and `END_ISO` with exact values.
```
curl -s -X POST http://localhost:3000/api/public/booking-links/YOUR_SLUG/book \
  -H 'Content-Type: application/json' \
  -d '{
    "candidateName": "Test Candidate",
    "candidateEmail": "you@example.com",
    "start": "START_ISO",
    "end": "END_ISO"
  }' | jq
```
Expected:
- Google Calendar event created in organizer’s primary calendar with Google Meet link
- Email(s) sent to candidate and organizer with ICS attachment
- `Interview` row created; `Reminder` rows for T-24h and T-1h

Conflict test: If the slot became busy, API returns HTTP 409 and error `slot_conflict`.

## 5) Rescheduling (One-click)
- Email contains a link `/r/[token]`
- Visit it → click “Cancel and reschedule” → redirected to `/book/[slug]` to book another slot
- Alternatively, test API directly (replace TOKEN):
```
# View
curl -s http://localhost:3000/api/public/reschedule/TOKEN | jq
# Cancel
curl -s -X POST http://localhost:3000/api/public/reschedule/TOKEN | jq
```

## 6) Reminders (Cron)
- To send due reminders immediately, POST with `CRON_SECRET` header:
```
curl -s -X POST http://localhost:3000/api/cron/reminders \
  -H "Authorization: Bearer YOUR_CRON_SECRET" | jq
```
- Adjust an interview time to be within the next hour to see reminders sent

## 7) Auth-required APIs (Recruiter)
These require a logged-in browser session. Use the UI or copy your `next-auth.session-token` cookie into curl (advanced).
- List booking links:
```
curl -s http://localhost:3000/api/booking-links --cookie "next-auth.session-token=YOUR_TOKEN" | jq
```
- Create booking link:
```
curl -s -X POST http://localhost:3000/api/booking-links \
  --cookie "next-auth.session-token=YOUR_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"title":"30-min Interview","durationMin":30,"timeZone":"UTC"}' | jq
```
- Free/busy (organizer):
```
curl -s -X POST http://localhost:3000/api/calendar/freebusy \
  --cookie "next-auth.session-token=YOUR_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"timeMin":"2025-01-01T09:00:00.000Z","timeMax":"2025-01-02T18:00:00.000Z","timeZone":"UTC"}' | jq
```
- Slot suggestion (auth path):
```
curl -s -X POST http://localhost:3000/api/slots/suggest \
  --cookie "next-auth.session-token=YOUR_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"durationMin":30,"timeZone":"UTC"}' | jq
```

## 8) Analytics and Dashboard
- Visit `/dashboard` after creating some interviews/reschedules
- Or API:
```
curl -s http://localhost:3000/api/admin/analytics --cookie "next-auth.session-token=YOUR_TOKEN" | jq
```
Returns 7/30-day counts, median time to schedule, reschedule rate, recent interviews.

## 9) ATS Webhook stubs
Send sample payloads with the shared secret.
```
# Greenhouse
curl -s -X POST http://localhost:3000/api/webhooks/greenhouse \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer YOUR_ATS_WEBHOOK_SECRET" \
  -d '{"action":"application_stage_change","data":{"candidate_id":123}}' | jq

# Lever
curl -s -X POST http://localhost:3000/api/webhooks/lever \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer YOUR_ATS_WEBHOOK_SECRET" \
  -d '{"type":"candidateStageChange","data":{"candidateId":"abc"}}' | jq
```
List recent events:
```
curl -s http://localhost:3000/api/admin/webhooks --cookie "next-auth.session-token=YOUR_TOKEN" | jq
```

## 10) Common issues
- Google sign-in issues: verify `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, redirect URIs in Google Cloud, tester emails
- Calendar connect 401: ensure calendar scopes configured and callback uses absolute redirect URL (fixed)
- Email rendering error: install `@react-email/render` (already in package.json)
- Timezone issues: pass explicit `timeZone` in APIs and booking link
- Slot conflict: API returns 409 and UI refreshes available slots

## 11) Deployment checks
- Set all envs on Vercel (see README)
- Run `prisma migrate deploy`
- Configure Vercel Cron to POST `/api/cron/reminders` with `Authorization: Bearer <CRON_SECRET>`

## 12) Demo sequence
1) `/settings/integrations` → Connect Calendar
2) `/settings/links` → Create booking link
3) `/book/[slug]` → Pick slot and book
4) Check Google Calendar + emails
5) Use reschedule link; rebook
6) `/dashboard` → show metrics
7) Trigger reminders via cron endpoint
