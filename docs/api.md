# API contract (v0.1)

Base path `/api`. The web app proxies `/api/*` to the Express server, so requests are same-origin.
JSON in and out. Send `Content-Type: application/json` on every POST/PUT/PATCH/DELETE that has a body.
Session: httpOnly cookie `hl_session`.
Errors: `{ "error": { "code": string, "message": string, "details"?: [{ "path": string, "message": string }] } }`.

Types named `Rules`, `LenderProduct`, `OfferRequest`, `HealthInput`, `HealthResult` come from `@hl/engine`.

**Privacy rule:** the health check and offer matching run in the browser with `@hl/engine`. Loan inputs are sent to the
server only when a signed-in user saves a check or applies to a lender.

## Public
- `GET /health` -> `{ ok: true }`
- `GET /config` -> `{ rules: Rules, products: LenderProduct[], rateVersion: string, features: { applications: boolean, partnerPanel: boolean }, demoData: boolean, consent: { version: string, application: string /* contains {lender} */, waitlist: string } }`
- `POST /events` `{ name: "check_started"|"check_finished"|"offers_viewed"|"summary_downloaded"|"waitlist_joined", resultState?, savingsBand?, breakEvenBand?, survey?: { knowsSpread?: boolean, knowsMonthsLeft?: boolean, askedReprice?: boolean } }` -> 204
- `POST /waitlist` `{ email, consent: true }` -> 201 `{ ok: true }`
- `DELETE /waitlist` `{ email }` -> 200 `{ ok: true }`

## Auth
`User = { id, email, name, role: "user"|"admin"|"partner", partnerId?: string, partnerName?: string }`
- `POST /auth/register` `{ name, email, password /* 10+ chars */ }` -> 201 `{ ok: true }` (a 6-digit code is written to the API terminal and `apps/api/data/outbox.log`)
- `POST /auth/verify` `{ email, code, password }` -> `{ user }` (signs in)
- `POST /auth/resend` `{ email }` -> `{ ok: true }`
- `POST /auth/login` `{ email, password }` -> `{ user }`; 403 `email_not_verified`, 401 `bad_credentials`
- `POST /auth/logout` -> 204
- `GET /auth/me` -> `{ user: User | null }`

## Borrower (role user)
`SavedCheck = { id, label, createdAt, input: HealthInput, result: HealthResult, rateVersion }`
`Application = { id, productId, lenderId, lenderName, purpose, status: "submitted"|"contacted"|"pre_approved"|"declined"|"withdrawn", amount, tenureMonths, estimate: { rate, apr, emi, fees }, createdAt, updatedAt, consentVersion, preApproval?: { amount, rate, tenureMonths, validUntil, reference, issuedAt, lenderName } }`
- `GET /me/checks` -> `{ checks: SavedCheck[] }`
- `POST /me/checks` `{ label?, input: HealthInput }` -> 201 `{ check }`
- `DELETE /me/checks/:id` -> 204
- `GET /me/applications` -> `{ applications: Application[] }`
- `POST /me/applications` `{ productId, request: OfferRequest, phone /* 10-digit Indian mobile */, city, consent: true }` -> 201 `{ application }`; 409 `already_applied`; 422 `not_eligible`
- `POST /me/applications/:id/withdraw` -> `{ application }`
- `DELETE /me` -> 204 (deletes the account and its data)

## Partner (role partner, only its own lender)
`PartnerApplication = Application & { applicantName, phone, city, request: OfferRequest }`
- `GET /partner/applications` -> `{ applications: PartnerApplication[] }` (withdrawn ones are never returned)
- `PATCH /partner/applications/:id` `{ status: "contacted"|"declined" }` -> `{ application }`
- `POST /partner/applications/:id/pre-approval` `{ amount, rate, tenureMonths, validUntil: "YYYY-MM-DD", reference }` -> `{ application }`

## Admin (role admin)
- `GET /admin/overview` -> `{ counts: { users, checks, applications, waitlist }, events: [{ name, count }], survey: [{ question, yes, no }] }`
- `GET /admin/products` -> `{ products: LenderProduct[] }`
- `PUT /admin/products/:id` full `LenderProduct` body -> `{ product }`
- `GET /admin/rules` -> `{ rules: Rules, history: [{ version, createdAt }] }`
- `POST /admin/rules` `{ rules: Rules }` (new unique `version`) -> 201 `{ rules }`
- `GET /admin/waitlist` -> `{ entries: [{ email, createdAt, consentVersion }] }`
- `GET /admin/users` -> `{ users: [{ id, email, name, role, verified, createdAt }] }`
- `GET /admin/applications` -> `{ applications: Application[] }` (no phone or income)
- `GET /admin/audit` -> `{ entries: [{ seq, at, actor, action, target, hash }], chainValid: boolean }`
