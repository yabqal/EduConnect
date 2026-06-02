# EduConnect Web

Production admin, institution, and instructor portal for EduConnect (Ethiopian online learning platform). Learner flows are **mobile only**.

## Stack

- Next.js 16 (App Router)
- React 19
- Tailwind CSS 4
- shadcn-style UI (Radix + CVA)
- JWT auth via client cookies → ASP.NET Core API

## Prerequisites

1. **Backend** running at `http://localhost:5001` (see `EduConnect-Backend`)
2. Node.js 20+

## Setup

```bash
cp .env.example .env.local
npm install
npm run dev
```

Set in `.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:5001
```

Open [http://localhost:3000](http://localhost:3000).

## Routes

| Area | Paths |
|------|--------|
| Auth | `/auth/login`, `/auth/register/institution`, `/auth/register/instructor`, `/auth/verify-email`, `/auth/forgot-password`, `/auth/reset-password` |
| Admin | `/admin/dashboard`, `/admin/users`, `/admin/institutions`, `/admin/courses`, `/admin/enrollments` |
| Institution | `/institution/dashboard`, `/institution/verify`, `/institution/instructors`, `/institution/courses` |
| Instructor | `/instructor/dashboard`, `/instructor/affiliation`, `/instructor/courses`, `/instructor/grading` |
| Public | `/verify-certificate/:code`, `/use-mobile-app` |

## Role routing

After login, JWT claim `role` redirects:

- `Admin` → `/admin/dashboard`
- `Institution` → `/institution/dashboard`
- `Instructor` → `/instructor/dashboard`
- `Learner` → `/use-mobile-app` (blocked from portals)

## Mobile-only (not on web)

Learner signup, enroll, payments, progress, quiz take/submit, certificate download — use the Flutter app.

## Defense demo

See [TESTING.md](./TESTING.md) for phase-by-phase checklists and [API_COVERAGE.md](./API_COVERAGE.md) for endpoint ↔ UI mapping.
