# Architecture — Ramgarh CSR Connect

**Audience:** engineers and technical reviewers taking over the platform.
**Status:** pilot / demonstration build. Not an approved government system.

## 1. Stack

| Layer | Choice | Why |
|---|---|---|
| UI | Next.js 16 (App Router, React 19, TypeScript strict) | Server Components by default; client components only for interaction. |
| Design system | Astryx (`@astryxdesign/core`) with a custom **Ramgarh** theme (`src/themes/ramgarh`) built with `astryx theme build` | Built CSS is SSR-safe (no theme flash). Forest-teal accent, restrained amber, Noto Sans (Devanagari-ready) + Plus Jakarta Sans. |
| Runtime | Cloudflare Workers via `@opennextjs/cloudflare` | Global edge, no servers to patch. |
| Database | Neon Postgres (Singapore region) via `@neondatabase/serverless` | HTTP driver for stateless queries; WebSocket pool per request for transactions. |
| ORM / migrations | Drizzle ORM + drizzle-kit (`drizzle/`) | Typed schema, SQL migrations in git. |
| Auth | Better Auth (email + password) with Drizzle adapter | Sessions in Postgres, DB-backed rate limiting, no open sign-up. Passwords hashed with WebCrypto PBKDF2-SHA256 (100k iterations) to stay within Workers CPU limits. |
| Files | Cloudflare R2 bucket `ramgarh-csr-docs` (binding `DOCS`) | Private objects; every download goes through an authorization check. |
| Email | Resend-compatible HTTP adapter (`src/server/email.ts`) | Optional. Without keys, notifications are stored with status `NOT_CONFIGURED` — never reported as sent. |
| Charts / maps | Recharts, Leaflet + OpenStreetMap tiles | Client components only. |
| Exports | pdf-lib (PDF), SheetJS (XLSX), CSV | Pure JS, run on Workers. |
| Tests | Vitest (unit + HTTP integration), Playwright (E2E) | See `docs/handover/LOCAL-DEVELOPMENT.md`. |

## 2. Modular monolith

One deployable Worker. Modules are folders, not services.

```mermaid
flowchart LR
  subgraph Browser
    P[Public site] --- W[Workspaces: admin / department / corporate / agency]
  end
  subgraph Worker["Cloudflare Worker (Next.js via OpenNext)"]
    RSC[Server Components & route handlers]
    SA[Server actions]
    subgraph Server["src/server"]
      AUTHZ[authz.ts<br/>getActor / requirePageActor]
      RBAC[rbac.ts<br/>permission matrix]
      WF[workflow.ts<br/>state machine]
      SVC[services/*<br/>projects, documents, milestones, ...]
      AUD[audit.ts]
      NOTE[notifications.ts]
    end
  end
  DB[(Neon Postgres)]
  R2[(R2 documents)]
  MAIL[Email provider - optional]
  Browser -->|HTTPS| RSC
  Browser -->|forms| SA
  RSC --> AUTHZ --> RBAC
  SA --> AUTHZ
  SA --> SVC --> WF
  SVC --> AUD
  SVC --> NOTE --> MAIL
  SVC --> DB
  SVC --> R2
  AUTHZ -->|Better Auth session| DB
```

### Folder map

| Path | Purpose |
|---|---|
| `src/app/` | Routes. Public pages, `/login`, `/register`, `/guide`, `/notifications`, `/account`, and workspaces `/admin`, `/department`, `/corporate`, `/agency`. `api/auth/[...all]` (Better Auth), `api/documents` (upload / download). |
| `src/server/db/schema.ts` | Every table, enum and index. |
| `src/server/rbac.ts` | Permissions, role → permission matrix, workspace gates. Single source of truth. |
| `src/server/workflow.ts` | Pure project lifecycle state machine (unit-tested). |
| `src/server/authz.ts` | Resolves the signed-in actor from the session, re-reading role and scope from the database on every request. Organization and department isolation helpers. |
| `src/server/services/` | Business operations. Every function takes the `Actor` and checks permission itself. |
| `src/server/actions/` | `'use server'` entry points used by forms; validate with Zod via `runAction`. |
| `src/components/` | Shared UI composed from Astryx (shell, guide, documents, charts, map). |
| `src/themes/ramgarh/` | Theme source and built output. Rebuild with `npm run theme:build`. |
| `scripts/seed.ts` | Demo seed (illustrative data only). |
| `drizzle/` | SQL migrations. |

## 3. Request flow on Workers

1. The Worker receives the request. OpenNext routes it to the Next.js handler; static assets come from the `ASSETS` binding.
2. Pages and actions call `getActor()` → Better Auth validates the session cookie against the `session` table → the user row is re-read (role, department, organization, `is_active`).
3. Workspace layouts call `requirePageActor({workspace})`; actions call `requireActor(permission)`. Failure → redirect to `/login` / `/access-denied` or a 401/403 result.
4. Reads use the Neon HTTP driver (one `fetch` per query, safe to share). Multi-statement writes use `withTransaction()`, which opens a WebSocket pool for that call only and closes it — Workers cannot reuse sockets across requests.
5. State changes write the record, its history row and an `audit_event` row in the same transaction, then create notifications.

## 4. Data model overview

| Area | Tables |
|---|---|
| Identity | `user` (role, department, organization, active flag), `session`, `account` (password hash), `verification`, `rate_limit` |
| RBAC registry | `role_definition`, `permission`, `role_permission` (mirror of `rbac.ts`, written by the seed for transparency) |
| Master data | `department`, `administrative_unit` (district → block → panchayat → village, with `is_verified` and `source`) |
| Organizations | `organization` (corporate or implementing agency; CIN / CRN / verification status, source and date), `organization_member` |
| Project bank | `project` (all proposal fields, money as NUMERIC(16,2), sensitivity flag for locations), `project_status_history`, `project_review` (department / nodal / competent-authority decisions), `project_bookmark` |
| Documents | `document` (classification PUBLIC / INTERNAL / RESTRICTED, version chain via `supersedes_id`, SHA-256) |
| Partners | `partner_interest` (an enquiry, never a commitment), `interest_activity` (meetings, calls, notes), `partnership` + `partnership_party` (funder / implementing agency) |
| Monitoring | `milestone`, `progress_update` (accepted / returned / flagged), `financial_report` (seven separate categories), `impact_indicator` + `impact_observation` |
| Platform | `notification` (with honest `email_status`), `audit_event` (append-only, before / after JSON), `contact_message`, `system_setting` |

Rules enforced in schema and services: UUID ids; currency in NUMERIC; financial categories never summed into one figure; soft deletion (`deleted_at`) where audit matters; no DMFT records.

## 5. Security model

- **Authentication:** Better Auth sessions (8-hour expiry, HTTP-only cookies, `Secure` in production). Sign-up endpoint disabled; accounts are created by the district (officials) or by the registration flow (organizations, verification pending). Deactivated users cannot start sessions (`databaseHooks.session.create.before`) and are rejected by `getActor()`.
- **Authorization:** checked on the server in every page, action and route handler. Navigation hiding is cosmetic only.
- **Isolation:** `assertOwnOrganization` and `assertOwnDepartment` stop cross-organization and cross-department access. Documents are authorized per request (`canAccessDocument`).
- **Separation of duties:** the system administrator has no review, decision or publication permission; only the competent authority records approval-for-listing; the auditor has no write permission. Unit tests assert these invariants.
- **Input:** Zod validation in every action; upload type checked by extension, MIME and magic bytes; 15 MB limit.
- **Output:** React escaping; error messages sanitized (`toActionError`) — internal errors are logged, not shown.
- **Headers:** CSP, HSTS, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy (`next.config.ts`).
- **Rate limiting:** Better Auth DB-backed limits (sign-in 8/min, reset 3 per 5 min, general 100/min).
- **Audit:** `audit_event` for every sensitive action, including document downloads of non-public files.

## 6. RBAC matrix

Generated from `src/server/rbac.ts` (`npx tsx tests/print-rbac-matrix.ts`). If the code changes, regenerate this table.

| Permission | Public | Corp | Agency | Dept sub | Dept rev | Nodal | Authority | Sys admin | Auditor |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| `project.view_public` — View published projects | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `project.view_internal` — View internal project records across departments |  |  |  |  |  | ✓ | ✓ |  | ✓ |
| `project.view_department` — View own department's projects |  |  |  | ✓ | ✓ |  |  |  |  |
| `project.create` — Create a project proposal (draft) |  |  |  | ✓ |  |  |  |  |  |
| `project.edit_own_department` — Edit own department's draft or returned proposals |  |  |  | ✓ |  |  |  |  |  |
| `project.submit` — Submit a proposal for review |  |  |  | ✓ |  |  |  |  |  |
| `project.assign_reviewer` — Assign a department reviewer |  |  |  |  |  | ✓ |  |  |  |
| `project.review_department` — Record department-level review (recommend / return) |  |  |  |  | ✓ |  |  |  |  |
| `project.review_nodal` — Record nodal-level review and route to competent authority |  |  |  |  |  | ✓ |  |  |  |
| `project.decide` — Record competent-authority decision (approve for listing / reject) |  |  |  |  |  |  | ✓ |  |  |
| `project.publish` — Publish an approved project to the public directory |  |  |  |  |  | ✓ |  |  |  |
| `project.manage_lifecycle` — Move projects through implementation, delay, completion and closure |  |  |  |  |  | ✓ |  |  |  |
| `project.archive` — Archive a project |  |  |  |  |  |  | ✓ |  |  |
| `project.comment_internal` — Add internal review comments |  |  |  |  | ✓ | ✓ | ✓ |  |  |
| `org.view_all` — View all organization profiles |  |  |  |  |  | ✓ | ✓ | ✓ | ✓ |
| `org.manage_own` — Manage own organization's profile |  | ✓ | ✓ |  |  |  |  |  |  |
| `org.verify` — Record organization verification / due-diligence outcomes |  |  |  |  |  | ✓ |  |  |  |
| `interest.create` — Express interest in a published project |  | ✓ | ✓ |  |  |  |  |  |  |
| `interest.view_own` — View own organization's expressions of interest |  | ✓ | ✓ |  |  |  |  |  |  |
| `interest.view_all` — View all expressions of interest |  |  |  |  |  | ✓ | ✓ |  | ✓ |
| `interest.manage` — Assign follow-up, log meetings, change interest status |  |  |  |  |  | ✓ |  |  |  |
| `partnership.view_own` — View own organization's partnerships |  | ✓ | ✓ |  |  |  |  |  |  |
| `partnership.view_all` — View all partnerships |  |  |  |  |  | ✓ | ✓ |  | ✓ |
| `partnership.manage` — Record and update partnership records |  |  |  |  |  | ✓ |  |  |  |
| `milestone.manage` — Create and edit milestones |  |  |  | ✓ | ✓ | ✓ |  |  |  |
| `progress.submit` — Submit progress updates for assigned projects |  |  | ✓ |  |  |  |  |  |  |
| `progress.review` — Accept, return or flag progress updates |  |  |  |  | ✓ | ✓ |  |  |  |
| `financial.submit` — Submit financial reports for assigned projects |  | ✓ | ✓ |  |  |  |  |  |  |
| `financial.review` — Verify financial reports |  |  |  |  |  | ✓ |  |  |  |
| `financial.view_all` — View district financial monitoring |  |  |  |  |  | ✓ | ✓ |  | ✓ |
| `impact.submit` — Submit impact observations |  |  | ✓ |  |  |  |  |  |  |
| `impact.manage` — Define impact indicators and review observations |  |  |  |  |  | ✓ |  |  |  |
| `document.upload` — Upload documents to authorized records |  | ✓ | ✓ | ✓ | ✓ | ✓ |  |  |  |
| `document.view_restricted` — Download restricted documents |  |  |  |  | ✓ | ✓ | ✓ |  | ✓ |
| `report.generate` — Generate and export reports |  |  |  | ✓ | ✓ | ✓ | ✓ |  | ✓ |
| `audit.view` — View the audit trail |  |  |  |  |  | ✓ | ✓ | ✓ | ✓ |
| `user.manage` — Create, activate and deactivate users |  |  |  |  |  |  |  | ✓ |  |
| `master.manage` — Manage departments, blocks and reference data |  |  |  |  |  |  |  | ✓ |  |
| `settings.manage` — Manage system settings |  |  |  |  |  |  |  | ✓ |  |
| `contact.view` — View public contact messages |  |  |  |  |  | ✓ |  | ✓ |  |

## 7. Project lifecycle

Implemented in `src/server/workflow.ts`. Every transition checks the role permission, the current status, a mandatory reason and/or formal reference where required, and guards.

```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> SUBMITTED: submit (department submitter)
  SUBMITTED --> UNDER_REVIEW: start review (department reviewer)
  UNDER_REVIEW --> CHANGES_REQUESTED: return with reason
  SUBMITTED --> CHANGES_REQUESTED: return with reason
  CHANGES_REQUESTED --> SUBMITTED: resubmit with reason
  UNDER_REVIEW --> RECOMMENDED: recommend (nodal officer, after department verification)
  RECOMMENDED --> CHANGES_REQUESTED: return
  RECOMMENDED --> APPROVED_FOR_LISTING: approve + reference (competent authority)
  SUBMITTED --> REJECTED: reject + reference
  UNDER_REVIEW --> REJECTED: reject + reference
  RECOMMENDED --> REJECTED: reject + reference
  APPROVED_FOR_LISTING --> PUBLISHED: publish (nodal officer)
  PUBLISHED --> APPROVED_FOR_LISTING: withdraw with reason
  PUBLISHED --> INTEREST_RECEIVED
  PUBLISHED --> PARTNERSHIP_IN_PROGRESS
  INTEREST_RECEIVED --> PARTNERSHIP_IN_PROGRESS
  PARTNERSHIP_IN_PROGRESS --> PARTNERSHIP_FORMALIZED: needs recorded agreement + reference
  PARTNERSHIP_FORMALIZED --> IMPLEMENTATION: needs ≥1 milestone
  IMPLEMENTATION --> DELAYED: reason
  DELAYED --> IMPLEMENTATION: reason
  IMPLEMENTATION --> COMPLETED: reason
  DELAYED --> COMPLETED: reason
  COMPLETED --> CLOSED: reason
  DRAFT --> ARCHIVED
  REJECTED --> ARCHIVED
  CLOSED --> ARCHIVED
```

Guards:

| Guard | Rule |
|---|---|
| Department scope | Submit, resubmit, start review and department returns only for users of the responsible department. |
| Department verification | Nodal recommendation needs a department `RECOMMEND` review recorded after the latest submission. |
| Partnership | `PARTNERSHIP_FORMALIZED` needs an ACTIVE or COMPLETED partnership record. |
| Milestones | Implementation starts only when at least one milestone exists. |
| Concurrency | The status update is conditional on the status that was validated; a concurrent change returns a "refresh and try again" error. |

Public visibility: only `PUBLISHED` and later stages (`INTEREST_RECEIVED` … `CLOSED`) appear on the public site.

## 8. Known limits

- Geography: block names come from the district website; centroids are approximate and flagged `is_verified = false`. Panchayat / village master data and boundaries must come from the district before production.
- Email is optional; configure `EMAIL_API_KEY` and `EMAIL_FROM`.
- Turbopack needs glibc ≥ 2.29; on older Linux use `--webpack` (the default scripts already do).
