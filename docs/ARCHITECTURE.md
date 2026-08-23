# Architecture

## Platform Split

The project has two product surfaces that communicate through API boundaries:

- Public client website: landing page, gallery, account access, booking form, and payment redirect.
- Admin dashboard: album management, booking review, payment status, and expense tracking.

Both surfaces live in one Next.js codebase during the MVP so the project is easy to build and deploy. The API layer is kept separate so the admin dashboard could later become its own app without rewriting core logic.

## Request Flow

1. Visitor browses `/` and `/gallery` without an account.
2. Client creates a profile through Supabase Auth.
3. Client verification status is stored on `profiles.verification_status`.
4. Verified client submits a booking request.
5. API validates the request with Zod.
6. API creates an iKhokha payment link.
7. Client pays through iKhokha.
8. iKhokha calls the webhook route.
9. Webhook verifies the signature, updates payment state, generates a receipt, and sends email.

## Key Modules

- `src/app`: Next.js routes, pages, and API endpoints.
- `src/lib/booking-schema.ts`: booking validation and deposit estimation.
- `src/lib/ikhokha.ts`: iKhokha request signing and payment-link creation.
- `supabase/migrations`: database schema.
- `tests/unit`: TDD coverage for business rules.
- `tests/e2e`: browser workflow coverage.

## Security Notes

- iKhokha secrets must only be read in server-side API routes. (`src/lib/ikhokha.ts`, called only from Route Handlers.)
- Booking endpoints check the Supabase session before persistence (`POST /api/bookings` returns 401 without one). Verified-profile gating on `profiles.verification_status` is stored but not yet enforced as a hard blocker — currently any authenticated client can book; a future pass can require `verification_status = 'verified'`.
- Admin pages require `profiles.role = 'admin'` from the database (`src/app/admin/layout.tsx`, `src/lib/auth.ts#requireAdmin`), not only a hidden URL. All admin writes double-check this server-side in each Route Handler, not just in the layout.
- Webhook routes verify the `IK-SIGN` HMAC before trusting payment status (`src/app/api/payments/ikhokha/callback/route.ts`), and status transitions are idempotent (`src/lib/payments.ts#shouldAdvancePaymentStatus`) so a redelivered webhook can't double-charge a receipt/email.
- Receipts are generated from the server-side `payments`/`bookings` rows fetched via the service-role client, never from client-submitted totals.
- All privileged writes (profile creation, payment/webhook persistence, storage uploads) use the Supabase **service-role** key (`src/lib/supabase/admin.ts`), which bypasses Row Level Security by design — that key must never reach the client bundle.

## Dependency Audit Note

As of this scaffold, `npm audit` reports a moderate PostCSS advisory through the current Next.js dependency range. The automated `npm audit fix --force` suggestion downgrades Next.js to an old major version, so it is not applied. Recheck after each Next.js release and upgrade when the framework dependency resolves the advisory.
