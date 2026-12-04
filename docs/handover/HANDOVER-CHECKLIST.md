# Handover checklist

## A. Delivered in this repository

- [x] Next.js 16 application with the Astryx design system and a custom Ramgarh theme.
- [x] Public portal: home, project directory with filters, project pages, impact view and map, partners, reports, contact, registration, how-to-use guide.
- [x] Workspaces: district administration (command centre, review queue, partners, monitoring, financials, impact, reports, users, master data, audit trail, settings), department, corporate, implementing agency.
- [x] Project lifecycle state machine with history, reasons, formal references and separation of duties.
- [x] Server-side RBAC for nine roles, organization and department isolation.
- [x] Better Auth sign-in, password reset, session management, deactivation, rate limiting.
- [x] Documents in private R2 storage with per-request authorization and version chain.
- [x] Notifications in-app, with an optional email adapter that reports delivery honestly.
- [x] Financial monitoring with seven separate categories; no payment or fund-transfer feature.
- [x] Impact indicators with definition, unit, baseline, target, methodology and evidence.
- [x] PDF / CSV / XLSX exports.
- [x] Audit trail for all sensitive actions.
- [x] Interactive onboarding guide per role, help page, keyboard shortcut.
- [x] Demo seed with clearly labelled illustrative data.
- [x] Unit, integration and E2E tests; architecture, deployment, operations, security and user documentation.
- [x] Cloudflare Workers deployment configuration; Neon database with migrations.

## B. Required from the district before production

| Item | Owner | Why |
|---|---|---|
| Written approval of the hosting environment and domain | DC Office / District IT | Government data may only be hosted where approved. |
| Security audit | District IT / empanelled auditor | Required before go-live. |
| Verified geography: blocks, panchayats, villages with official codes and boundaries | District planning / GIS | Demo centroids are approximate and flagged unverified. |
| Official list of participating departments and their nodal contacts | DC Office | Replaces the illustrative department list. |
| Named approvers: competent authority, nodal officer, department reviewers | DC Office | Accounts and roles must map to real authority. |
| Approval matrix: which authority decides which project types and amounts | DC Office | Configures the review chain. |
| Data classification: what is public, internal, restricted | DC Office with legal | Drives document classification defaults. |
| Email sender identity and provider | District IT | Enables notifications and password reset by email. |
| Legal review: CSR policy alignment (Companies Act s.135, Schedule VII, Jharkhand CSR Policy 2020), disclaimers, privacy notice | Legal cell | Public pages carry draft text only. |
| Permission to use any official name, seal or logo | DC Office | The app uses an original mark only. |
| Decision on integration with the state CSR portal and the DMFT monitoring portal | DC Office / State | Avoid duplication; keep CSR and DMFT separate. |

## C. Switch from demo to production

1. Create a fresh Neon branch or project for production; run migrations only (no seed).
2. Set `DEMO_MODE=false`; do not set `SEED_DEMO_PASSWORD`.
3. Generate a new `BETTER_AUTH_SECRET`.
4. Load verified master data (blocks, panchayats, villages, departments).
5. Create real user accounts (system administrator first, then officials).
6. Configure email; test password reset.
7. Attach the approved domain; update `BETTER_AUTH_URL`, `APP_URL`.
8. Run the E2E journeys against staging; complete the security review.
9. Record sign-offs below.

## D. Sign-offs

| Sign-off | Name / designation | Date |
|---|---|---|
| Data owner | | |
| Hosting approval | | |
| Security review | | |
| Privacy / legal | | |
| Training completed | | |
| Go-live approval | | |

## Verification status (4 December 2026)

"Delivered" above means the feature is built. This section records what has actually been exercised on the deployed demo.

Verified on the live Cloudflare deployment:

- 109 pages return 200 across the public site and eight signed-in roles; cross-role access is redirected.
- All 11 report types export as PDF, CSV and XLSX; anonymous report requests get 401, partner roles get 403, department roles are limited to their own department.
- Ten Playwright journeys pass end to end (`npm run test:e2e` with `E2E_BASE_URL` set): proposal create and submit, return and resubmit, department verification, nodal recommendation, competent-authority approval, publish, corporate expression of interest, agency progress update, district acceptance, auditor trail and report download.
- Unit tests pass.

Built but not yet exercised end to end. Test these before production use:

- Document upload and download through R2.
- Financial report and impact observation submission and verification.
- Partnership creation from an interest, and milestone management.
- User administration (create, role change, deactivate, password reset) and organization verification.
- Password reset by email. No email provider is configured, so reset and notification emails are recorded as "not configured" and are not sent.
- The integration test suite has not been run against the final build.

Known limits:

- `scripts/patch-open-next.mjs` works around an adapter gap on Workers and must run after every OpenNext build (`npm run cf:build` and `npm run deploy` do this). It refuses to run if a middleware or proxy file is added.
- `/national-context` describes the legal framework only; it contains no figures from the National CSR Portal.
- Review-queue stage targets (3, 10, 14, 7 and 5 days) are placeholders for the district to confirm.
