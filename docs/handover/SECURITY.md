# Security

## Controls in place

| Area | Control | Where |
|---|---|---|
| Authentication | Better Auth email + password; 8-hour sessions; HTTP-only cookies, `Secure` over HTTPS | `src/server/auth.ts` |
| Account creation | Open sign-up disabled. Officials are created by the system administrator; organizations register into a pending state. Roles can never be chosen by the user (`input: false`). | `auth.ts`, registration action |
| Passwords | PBKDF2-SHA256, 100,000 iterations, 16-byte random salt, constant-time compare; minimum 10 characters with letters and numbers | `src/server/password.ts` |
| Password reset | Single-use token valid 30 minutes; all sessions revoked after reset | `auth.ts` |
| Deactivation | Blocks new sessions and existing sessions on the next request | `auth.ts` hook, `authz.ts` |
| Rate limiting | Database-backed: sign-in 8/min, reset 3 per 5 min, other auth 100/min per IP | `auth.ts` |
| Authorization | Server-side permission checks on every page, action and route; workspace gates in layouts | `rbac.ts`, `authz.ts` |
| Data isolation | Organization and department scoping; documents authorized per request; partners only see projects they are party to | `authz.ts`, `services/documents.ts` |
| Separation of duties | Only the competent authority records decisions; system admin has no workflow rights; auditor is read-only (unit-tested) | `rbac.ts`, `tests/unit/rbac.test.ts` |
| CSRF | Better Auth origin checks on auth routes; Next.js server actions only accept same-origin POSTs | framework |
| Input validation | Zod on every action and API route | `src/server/action.ts` |
| Output encoding | React escaping; no `dangerouslySetInnerHTML` with user data | UI |
| Error handling | Internal errors logged server-side; users see a generic message | `toActionError` |
| File uploads | Allow-list of types, extension + MIME + magic-byte check, 15 MB cap, SHA-256 stored, random object keys, private bucket | `src/server/storage.ts` |
| Downloads | Authorized per request, `Content-Disposition: attachment`, `nosniff`, `no-store`; non-public downloads audited | `api/documents/[id]` |
| Headers | CSP, HSTS, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy | `next.config.ts` |
| Secrets | Only in Worker secrets / local `.env` (git-ignored) | `wrangler.jsonc`, `.gitignore` |
| Environment validation | Startup fails fast on missing or malformed variables | `src/server/env.ts` |
| Audit | Append-only `audit_event` with actor, role, IP, user agent, before / after | `src/server/audit.ts` |
| Location privacy | `is_location_sensitive` hides exact coordinates of schools, health facilities and services for vulnerable groups on public pages | `project` table, public map |

## Personal data

- The MVP stores names, official emails and phone numbers of users and organization contacts only.
- **Do not upload beneficiary lists or personal data of beneficiaries.** Impact data is aggregate.
- Align retention and consent with the Digital Personal Data Protection Act, 2023 once rules applicable to the deployment are confirmed.

## Known gaps before production

- Independent security audit (for example by a CERT-In empanelled auditor) has not been done.
- No multi-factor authentication yet. Recommended for nodal officer, competent authority and system administrator accounts (Better Auth `twoFactor` plugin).
- Content-Security-Policy allows `'unsafe-inline'` for scripts and styles (required by the current framework setup). Move to nonces when feasible.
- Rate limiting covers authentication routes. Public forms (contact, registration) should get Cloudflare WAF rate-limiting rules.
- No malware scanning of uploads. Add a scanning step (for example a queue consumer) if documents come from outside the government network.

## Reporting a vulnerability

Report privately to the project maintainer and the district IT nodal officer. Do not open a public issue.
