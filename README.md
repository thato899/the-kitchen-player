# The Kitchen Player

The Kitchen Player is a catering and event-service e-commerce platform. It is designed as a portfolio-grade full-stack project with a public website, verified client booking flow, payment integration, receipt workflow, and an admin dashboard.

## Tech Stack

- Next.js App Router with TypeScript for the website, API routes, and admin dashboard.
- Supabase for authentication, verified profiles, Postgres data, and gallery image storage.
- iKhokha payment links for online payments in ZAR.
- Vitest for unit tests and TDD-friendly business logic.
- Playwright for browser tests across desktop and mobile.
- Vercel or any Node-compatible host for deployment.

## Main Features

- Public landing page and gallery, backed by real Supabase data with a curated demo fallback.
- Supabase Auth login/register, with an `ADMIN_EMAILS` allowlist that promotes matching sign-ups to the admin role.
- Booking form for event type, audience, client details, event size, location, theme, cooking menu, equipment, venue size, and organizer contact details, persisted per authenticated client.
- iKhokha payment-link creation, webhook persistence with idempotent status transitions, and booking status updates.
- PDF receipt generation (`pdf-lib`) on successful payment, stored in a private Supabase Storage bucket and emailed via Resend, downloadable by the client or an admin from `/api/receipts/[paymentId]`.
- Admin dashboard with real revenue/expense/booking figures, gallery album upload/publish/delete, and expense logging.
- Demo mode across the board (auth, bookings, payments, receipts, email) whenever the corresponding credentials are not configured, so the site still runs and demos cleanly.
- Security headers, a best-effort in-memory rate limiter on booking/payment routes, `robots.ts`/`sitemap.ts`, and dedicated 404/error pages.

## Local Setup

Use Node `22.13.0` or newer — the toolchain (`vitest`/`rolldown`) will fail to start on older Node 20.x builds. The project includes `.nvmrc` for developers who use Node Version Manager.

```powershell
cd C:\Users\User\Documents\Codex\2026-06-29\le\the-kitchen-player
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

For a terminal-first setup, use:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\scripts\setup.ps1
```

If you are using WSL/Linux, use:

```bash
cd /mnt/c/Users/User/Documents/Codex/2026-06-29/le/the-kitchen-player
chmod +x ./scripts/setup.sh
./scripts/setup.sh
```

See `docs/TERMINAL_WORKFLOW.md` for the full terminal workflow.

## Useful Commands

```powershell
npm run dev
npm run typecheck
npm run test
npm run e2e
npm run build
npm run verify
```

## Git and GitHub Setup

```powershell
cd C:\Users\User\Documents\Codex\2026-06-29\le\the-kitchen-player
git init
git add .
git commit -m "Initial The Kitchen Player scaffold"
```

Create a GitHub repository named `the-kitchen-player`, then connect it:

```powershell
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/the-kitchen-player.git
git push -u origin main
```

If you use GitHub CLI:

```powershell
gh auth login
gh repo create the-kitchen-player --public --source . --remote origin --push
```

## VS Code Setup

```powershell
code C:\Users\User\Documents\Codex\2026-06-29\le\the-kitchen-player
```

Recommended VS Code extensions:

- ESLint
- Prettier
- Playwright Test for VS Code
- GitHub Pull Requests
- Supabase

## Environment Variables

Copy `.env.example` to `.env.local` and fill in values as integrations are created. Each integration below runs in a safe demo mode until its variables are set:

- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` — enables Supabase Auth, booking persistence, the gallery, and the admin dashboard. Without these, login/register/booking-persistence/admin are all "not configured" and the site falls back to static demo content.
- `SUPABASE_SERVICE_ROLE_KEY` — required for server-only writes (profile creation, payment/webhook persistence, gallery/receipt storage uploads). Never expose it with `NEXT_PUBLIC_`.
- `ADMIN_EMAILS` — comma-separated emails that become admins automatically on sign-up.
- `IKHOKHA_APP_ID` / `IKHOKHA_APP_SECRET` — enables live iKhokha payment links and webhook signature verification; must stay server-side, never `NEXT_PUBLIC_`. Without these, booking submission returns a local demo payment link.
- `RESEND_API_KEY` / `EMAIL_FROM` — enables booking-confirmation and receipt emails via the Resend API. Without these, emails are skipped and logged instead.

Run the Supabase migrations in `supabase/migrations` (in order) against your project before setting the Supabase env vars — `0002_production_readiness.sql` adds the RLS policies and storage buckets the app expects.

## Development Method

Use TDD for business rules:

1. Write or update a failing unit test in `tests/unit`.
2. Implement the smallest code change in `src/lib` or API routes.
3. Run `npm run test`.
4. Add browser coverage in `tests/e2e` for complete workflows.
5. Run `npm run verify` before merging.

## Milestones

1. ✅ Public website, gallery, booking form, and demo payment mode.
2. ✅ Supabase auth with client profiles (`role`-based; `verification_status` is stored and available for a future manual-verification admin action).
3. ✅ Database persistence for bookings, payments, expenses, and gallery albums.
4. ✅ iKhokha live payment links and idempotent webhook persistence.
5. ✅ Receipt PDF generation and email delivery.
6. ✅ Admin dashboard permissions and upload workflow.
7. Deployment, monitoring, and final portfolio polish — remaining: connect real Supabase/iKhokha/Resend credentials, run `supabase/migrations` against the project, deploy, and wire uptime/error monitoring.
