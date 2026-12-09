# Kathir Travels customer frontend

Responsive customer booking frontend built with Next.js App Router, TypeScript, Tailwind CSS v4, React Hook Form, Zod and TanStack Query. Customer accounts and passwords are not part of the experience.

## Run locally

1. Install Node.js 20 or newer.
2. Run `npm install` and `npm run dev`.
3. Copy `.env.example` to `.env.local` and add keys as needed.

## Service adapters

`src/lib/api.ts` is the centralized API client. Without `NEXT_PUBLIC_API_BASE_URL`, it calls the separate preview implementation in `src/lib/mock-service.ts`. Preview bookings receive generated references and are stored in the current browser's local storage; preview OTP is `123456`. This is for demonstration only and is not a production booking or OTP service.

The NestJS backend in `backend/` is wired to these customer interfaces. Set `NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api/v1` in `.env.local` to use it:

- `POST /auth/otp` `{ phone }` → `{ challengeId, destination }`
- `POST /auth/otp/verify` `{ challengeId, code }` → `{ verified, verificationToken }`
- `POST /fares/estimate` `{ category, pickup, drop, type, hours? }` → fare breakdown with `quoteId` and `total`
- `POST /bookings` with an `Idempotency-Key` → confirmed guest booking with a generated `reference`
- `POST /bookings/:reference` `{ phone, verificationToken }` → booking only after verified mobile challenge

The backend must bind OTP challenges to the mobile number and intended action, enforce expiry and attempt limits, and require successful verification before confirming or disclosing a booking. Never return booking details from a reference-only request. Production tracking responses may include optional `driver` details and a `location` only while location sharing is active. Configure `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` to enable the Google Maps view when coordinates are available.

## Customer pages

Homepage, About, Services, Vehicle categories, Booking, Fare estimate, Booking confirmation, Track booking, Customer support, Contact, Terms and Privacy are implemented as App Router pages.

## Driver portal

Driver sign-in is at `/driver/login`; the dashboard is at `/driver`. There is no driver registration flow. The separate `src/lib/driver-api.ts` uses backend-managed HttpOnly cookies in production and delegates to `src/lib/driver-mock-service.ts` only when the API base URL is unset. Demo access is limited to registered mock driver `9876543210` with OTP `123456`.

The backend provides:

- `POST /driver/auth/otp` and `POST /driver/auth/otp/verify`; verification must issue an HttpOnly, Secure, SameSite session cookie after checking that the driver is admin-approved.
- `GET /driver/me` and `GET /driver/dashboard`; return only the authenticated driver's profile, assigned trips, earnings and notifications.
- `POST /driver/auth/logout`; invalidate the session.
- `PATCH /driver/me/availability`; update the current driver's online status.
- `PATCH /driver/trips/:tripId/status`; authorize ownership and valid transitions on the server (requested → assigned/rejected → in progress → completed).
- `POST /driver/trips/:tripId/problems`; authorize ownership before recording a problem report.
- `POST /driver/location`; require the driver session and accept location only for that driver's active trip.

The frontend guards routes for a useful experience, but all role, booking ownership, approval, session, and status transition checks must be enforced by backend authorization. GPS sharing starts only after a driver gesture and a successful browser permission grant; the portal marks location live only after a recent successful backend update. Failed or offline updates remain queued and are retried when connectivity returns.

## Admin operations console

The admin console is at `/admin` with sign-in at `/admin/login`. It has no public registration route. Preview credentials are the pre-registered demo admin `9999999999` and OTP `654321`. `src/lib/admin-api.ts` is the centralized API layer; preview records and operations are isolated in `src/lib/admin-mock-service.ts`.

The backend API exposes domain routes rather than a generic CRUD endpoint:

- `POST /admin/auth/otp` and `POST /admin/auth/otp/verify`; verification should issue a Secure, HttpOnly, SameSite session cookie for an active admin.
- `GET /admin/me`, `POST /admin/auth/logout`, and `GET /admin/dashboard`.
- `GET /admin/bookings`, `/admin/drivers`, `/admin/fleet/vehicles`, `/admin/pricing/rules`, `/admin/finance/transactions`, and `/admin/rbac/roles`.
- `POST /admin/bookings/manual`, booking cancellation and driver assignment actions.
- Driver provisioning, profile editing, approval, account activation, document verification, vehicle assignment and trip history under `/admin/drivers`.
- Fleet and pricing create/update routes under `/admin/fleet` and `/admin/pricing`.
- Payment refunds and reconciliation under `/payments`, reports under `/admin/reports`, and support tickets under `/support/admin`.

The backend API reference is available at `/api/docs`. See [backend/README.md](backend/README.md) for setup and provider configuration.

The UI filters navigation and actions using permissions returned by `/admin/me`, and redirects on session expiry. These are convenience controls only: every endpoint must authorize the session role and action on the server, validate records and state transitions, enforce CSRF protections for cookie-authenticated writes, and return 401/403 for expired or unauthorized requests.
