# Ramgarh CSR Connect — Project Overview & Context

**Working Title:** Ramgarh CSR Connect  
**Domain:** District-level CSR (Corporate Social Responsibility) Partnership, Project Discovery, and Impact Monitoring Portal for **Ramgarh District, Jharkhand**.  
**Status:** Working pilot / demonstration platform (demo records are illustrative only; not an official Government of Jharkhand deployment).  
**Core Boundary:** Coordinates CSR project needs, approvals, partner discovery, partnership agreements, milestone progress, financial verification, and impact indicators. **DMFT (District Mineral Foundation Trust) records are explicitly out of scope** and must never be stored in this database.

---

## 1. Tech Stack

- **Framework:** Next.js 16 (App Router, React 19, TypeScript strict, `--webpack` builds)
- **Design System & UI:** Pure **BoardUI** (`src/components/base/*`, `src/components/application/*`, `src/components/foundations/*`) built on **Tailwind CSS v4** (`src/styles/globals.css`, `src/styles/theme.css`, `src/styles/typography.css`), `react-aria-components`, `@remixicon/react`, `tailwind-merge`
- **Database:** PostgreSQL / Neon Serverless (`@neondatabase/serverless` for Cloudflare Workers, `pg` for self-hosted Node.js) with **Drizzle ORM** (`drizzle-orm`, `drizzle-kit`)
- **Authentication & Sessions:** **Better Auth** (`better-auth`, email/password with PBKDF2-SHA256 100k iterations, database-backed rate limiting, 8-hour sessions, deactivated-account blocking, open sign-up disabled)
- **Storage:** Private document storage via **Cloudflare R2** (`STORAGE_DRIVER=r2`, binding `DOCS`) or local disk (`STORAGE_DRIVER=local`, `STORAGE_DIR`)
- **Deployment Targets:**
  - **Cloudflare Workers** via `@opennextjs/cloudflare` (`npm run cf:build`, `npm run deploy`, `wrangler.jsonc`)
  - **Self-hosted Node.js / Docker** (`npm run build:node`, `Dockerfile`, `docker-compose.yml`)
- **Charts, Maps & Exports:** Recharts (`recharts`), Leaflet (`leaflet`), PDF generation (`pdf-lib`), Spreadsheet export (`xlsx`), validation (`zod`)
- **Testing:** Vitest (unit & integration), Playwright (E2E)
- **Localization:** English (`en`) and Hindi (`hi`) via `lang` cookie, `?lang=` proxy header (`src/proxy.ts`), and `src/lib/i18n/*`

---

## 2. User Roles (9 Roles)

Defined in `src/server/db/schema.ts` and `src/server/rbac.ts`:

| Role | Workspace | Key Responsibilities |
|---|---|---|
| `PUBLIC` | `/` (Public Portal) | Browse published projects, view district map, impact metrics, reports, partners, submit contact messages, register organizations |
| `CORPORATE_USER` | `/corporate/*` | Discover published projects with match scoring, bookmark projects, express CSR interest, track partnerships, submit financial reports, manage company profile & documents |
| `IMPLEMENTING_AGENCY_USER` | `/agency/*` | View assigned projects, submit progress updates, financial reports, and impact observations with evidence documents, discover projects, manage agency profile |
| `DEPARTMENT_SUBMITTER` | `/department/*` | Create and edit own department's draft/returned project proposals, manage milestones, upload DPRs/estimates, submit for review |
| `DEPARTMENT_REVIEWER` | `/department/*` | Review own department's submitted proposals (recommend/comment/return), review progress updates, manage milestones |
| `DISTRICT_CSR_NODAL_OFFICER` | `/admin/*` | District coordination: assign reviewers, nodal recommendation, publish approved projects, manage lifecycle, verify organizations, manage interests & partnerships, review progress/financials/impact, audit & contact inbox |
| `COMPETENT_AUTHORITY` | `/admin/*` | **Sole role** permitted to record formal approval-for-listing (`APPROVED_FOR_LISTING`) or rejection (`REJECTED`) with mandatory decision reference; can archive projects |
| `SYSTEM_ADMIN` | `/admin/*` | Manage users/roles, master data (departments, administrative units/blocks), system settings, view audit trail & organizations. **Deliberately has NO project review, approval, or publication rights.** |
| `AUDITOR_READ_ONLY` | `/admin/*` | Full internal read access across projects, partners, financials, reports, and audit trail. **Zero write permissions.** |

---

## 3. Core Project Lifecycle

Implemented purely in `src/server/workflow.ts`:

```
DRAFT
  └─[submit]─▶ SUBMITTED
                 └─[start_review]─▶ UNDER_REVIEW
                                      ├─[request_changes]─▶ CHANGES_REQUESTED ─[resubmit]─▶ SUBMITTED
                                      └─[recommend (requires dept recommendation)]─▶ RECOMMENDED
                                                                                       ├─[reject (requires reason + ref)]─▶ REJECTED
                                                                                       └─[approve_for_listing (COMPETENT_AUTHORITY, reason + ref)]─▶ APPROVED_FOR_LISTING
                                                                                                                                                       └─[publish]─▶ PUBLISHED
                                                                                                                                                                       └─[mark_interest_received]─▶ INTEREST_RECEIVED
                                                                                                                                                                                                      └─[start_partnership]─▶ PARTNERSHIP_IN_PROGRESS
                                                                                                                                                                                                                                └─[formalize_partnership (requires formal agreement + ref)]─▶ PARTNERSHIP_FORMALIZED
                                                                                                                                                                                                                                                                                                └─[start_implementation (requires >=1 milestone)]─▶ IMPLEMENTATION
                                                                                                                                                                                                                                                                                                                                                     ├─[mark_delayed]─▶ DELAYED ─[resume]─▶ IMPLEMENTATION
                                                                                                                                                                                                                                                                                                                                                     └─[complete]─▶ COMPLETED ─[close]─▶ CLOSED
```

- **Key Governance Rule:** Approval for listing (`APPROVED_FOR_LISTING`) is never treated as a CSR partnership. Partnerships require publication first and a recorded agreement (`partnership` table) before reaching `PARTNERSHIP_FORMALIZED`. Implementation requires at least one milestone.
- **Financial Separation Rule:** Financial categories (`csrCommitment`, `fundsReleased`, `expenditureReported`, `expenditureVerified`, `otherSchemeFunding`) are stored and reported as separate columns and **must never be summed together**.
- **Sensitive Location Rule:** Projects marked `isLocationSensitive: true` (schools, health facilities, vulnerable groups) never expose exact lat/lng publicly—only block-level centroids.

---

## 4. Environment & Scripts

Key npm scripts in `package.json`:
- `npm run dev` — Local Next.js dev server (`next dev --webpack`)
- `npm run build` / `npm run build:node` — Production build (Cloudflare or standalone Node.js)
- `npm run typecheck` / `npm run lint` — TypeScript and ESLint verification
- `npm test` — Vitest unit tests (`tests/unit/**/*.test.ts`)
- `npm run test:e2e` — Playwright end-to-end suite (`e2e/*.spec.ts`)
- `npm run db:migrate` / `npm run db:seed` / `npm run db:reset` / `npm run db:create-admin` — Drizzle migrations & seeding
- `npm run cf:build` / `npm run preview` / `npm run deploy` — OpenNext Cloudflare Workers build/deploy
