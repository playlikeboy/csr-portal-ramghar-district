# Ramgarh CSR Connect

**Live demonstration:** https://ramgarh-csr-connect.campusloop.workers.dev (demo roles on the sign-in page; illustrative data only)

**District CSR Partnership, Project Discovery & Impact Monitoring Portal**

> One District. One Platform. Collaborative Development. Measurable Impact.

Ramgarh CSR Connect is a district-level platform proposed for the Office of the Deputy Commissioner, Ramgarh, Jharkhand. Government departments publish verified development requirements. Companies and eligible implementing agencies discover projects and express interest. The district administration verifies, coordinates and monitors implementation and outcomes — with every decision recorded.

**Project status:** working pilot / demonstration application. This repository does not represent an approved Government of Jharkhand or Ramgarh district system. No government endorsement, project approval, funding commitment or production deployment is implied. All projects, organizations, amounts and outcomes in the demo database are **Illustrative Demo Data — Not a Verified District Record**.

---

## What the application does

| Interface | Users | Capabilities |
|---|---|---|
| Public portal | Residents, civil society, visitors | Project directory with filters, project pages, district map, impact and reports, contact, organization registration, how-to-use guide |
| Corporate workspace | Company CSR teams | Discover and save projects, express interest, track enquiries and partnerships, follow verified progress, documents, company profile |
| Implementing agency workspace | NGOs and agencies | Assigned projects, progress updates with evidence, impact observations, financial reports, organization profile and documents |
| Department workspace | Department submitters and reviewers | Draft and submit proposals with DPRs, respond to returns, department verification, milestones, reports |
| District administration | Nodal officer, competent authority, system admin, auditor | Command centre with drill-down analytics, review queue, decisions with formal references, publication, partner coordination, monitoring, financial verification, impact, reports (PDF / CSV / XLSX), users, master data, audit trail |

Every signed-in user gets an **interactive guide** for their role on first sign-in. It can be reopened from **Guide & help** or with the **?** key. The full help centre is at **/guide**.

### Project lifecycle

Need → proposal → department verification → nodal recommendation → competent-authority decision (with reference) → public listing → corporate interest → partnership agreement → implementation → monitoring → completion and impact.

An approval for listing is never treated as a CSR partnership. A partnership state needs a recorded agreement; implementation needs milestones. See [Architecture §7](docs/handover/ARCHITECTURE.md#7-project-lifecycle).

### Roles and permissions

Nine roles with a server-enforced permission matrix: `PUBLIC`, `CORPORATE_USER`, `IMPLEMENTING_AGENCY_USER`, `DEPARTMENT_SUBMITTER`, `DEPARTMENT_REVIEWER`, `DISTRICT_CSR_NODAL_OFFICER`, `COMPETENT_AUTHORITY`, `SYSTEM_ADMIN`, `AUDITOR_READ_ONLY`. The system administrator has no approval authority; only the competent authority records decisions; the auditor is read-only; companies and agencies only see their own organization's records. Full matrix: [Architecture §6](docs/handover/ARCHITECTURE.md#6-rbac-matrix).

## Technology

Next.js 16 (App Router, React 19, TypeScript strict) · **Astryx design system** with a custom Ramgarh theme · **Cloudflare Workers** via OpenNext · **Neon Postgres** with Drizzle ORM · **Better Auth** · Cloudflare R2 for private documents · Recharts and Leaflet · pdf-lib and SheetJS for exports · Vitest and Playwright.

The same code also runs on the district's own server (NIC / State Data Centre / any Linux VM) with plain PostgreSQL 16 and local disk storage, using Docker Compose or Node.js 22 directly. See [Self-hosting](docs/handover/SELF-HOSTING.md).

## Quick start

```bash
npm install
cp .env.example .env        # fill DATABASE_URL, DATABASE_URL_UNPOOLED, BETTER_AUTH_SECRET
npm run db:migrate
npm run db:reset            # demo databases only: wipes data and loads illustrative records
npm run dev                 # http://localhost:3000
```

Details: [Local development](docs/handover/LOCAL-DEVELOPMENT.md). Deploy: [Deployment](docs/handover/DEPLOYMENT.md) (Cloudflare) or [Self-hosting](docs/handover/SELF-HOSTING.md) (own server).

### Demo accounts (demo database only)

> **Warning:** these accounts exist only in databases loaded with `npm run db:reset`. They use a shared password (`SEED_DEMO_PASSWORD`, default `Ramgarh@Demo2026`). Never create them in production. With `DEMO_MODE=true` the sign-in page shows one-click cards for each role.

| Role | Email |
|---|---|
| District CSR nodal officer | `nodal@demo.ramgarh-csr.in` |
| Competent authority | `authority@demo.ramgarh-csr.in` |
| System administrator | `admin@demo.ramgarh-csr.in` |
| Auditor (read-only) | `auditor@demo.ramgarh-csr.in` |
| Department submitter (Education) | `education@demo.ramgarh-csr.in` |
| Department reviewer (Education) | `education.review@demo.ramgarh-csr.in` |
| Department submitter / reviewer (Health) | `health@demo.ramgarh-csr.in` / `health.review@demo.ramgarh-csr.in` |
| Department submitter / reviewer (Water) | `water@demo.ramgarh-csr.in` / `water.review@demo.ramgarh-csr.in` |
| Corporate CSR users (fictional companies) | `csr@damodar.demo`, `csr@cpgc.demo`, `csr@koyla.demo` |
| Implementing agencies (fictional NGOs) | `programs@sahyog.demo`, `ops@prerna.demo` |

## Tests

```bash
npm test                                                   # unit tests
INTEGRATION_BASE_URL=http://localhost:3000 npx vitest run -c vitest.integration.config.mts
E2E_BASE_URL=http://localhost:3000 npm run test:e2e        # Playwright journeys
```

## Documentation

### Handover (technical)

| Document | Contents |
|---|---|
| [Architecture](docs/handover/ARCHITECTURE.md) | Stack, module map, request flow on Workers, data model, security model, RBAC matrix, lifecycle diagram |
| [Deployment](docs/handover/DEPLOYMENT.md) | Cloudflare Workers, secrets, R2, Neon branches, migrations, rollback, backups, monitoring |
| [Self-hosting](docs/handover/SELF-HOSTING.md) | Run on the district's own Linux server: Docker Compose or Node.js + PostgreSQL 16, HTTPS, backups, updates |
| [Local development](docs/handover/LOCAL-DEVELOPMENT.md) | Setup, scripts, tests, conventions, troubleshooting |
| [Operations runbook](docs/handover/OPERATIONS-RUNBOOK.md) | Onboarding, deactivation, data correction, incidents, restore tests, releases |
| [Security](docs/handover/SECURITY.md) | Controls in place, personal data, known gaps |
| [Handover checklist](docs/handover/HANDOVER-CHECKLIST.md) | What is delivered, what the district must provide, sign-offs |

### User guides

[All roles](docs/user-guide/README.md) · [Public](docs/user-guide/PUBLIC-VISITOR.md) · [Company](docs/user-guide/CORPORATE-USER.md) · [Agency](docs/user-guide/IMPLEMENTING-AGENCY.md) · [Department](docs/user-guide/DEPARTMENT-USERS.md) · [Nodal officer](docs/user-guide/NODAL-OFFICER.md) · [Competent authority](docs/user-guide/COMPETENT-AUTHORITY.md) · [Auditor](docs/user-guide/AUDITOR.md) · [System administrator](docs/user-guide/ADMIN-GUIDE.md)

### Concept and planning

| Document | Contents |
|---|---|
| [Concept note](docs/01-concept-note.md) | Formal proposal for the DC Office |
| [Product requirements](docs/02-product-requirements.md) | Users, workflows, modules, functional and non-functional requirements |
| [Solution architecture](docs/03-solution-architecture.md) | Proposed application architecture, services, data model, and security |
| [Governance and compliance](docs/04-governance-compliance.md) | Institutional roles, CSR guardrails, verification, privacy, and audit |
| [Implementation roadmap](docs/05-implementation-roadmap.md) | Phased 10-week pilot plan and success measures |
| [Presentation brief](docs/06-presentation-brief.md) | Eight-slide presentation structure and speaking notes |
| [Research and references](docs/07-research-references.md) | Primary sources, context figures, and validation checklist |
| [Initial backlog](docs/08-initial-backlog.md) | Epics and prioritized engineering tasks |
| [Data dictionary](docs/09-data-dictionary.md) | Proposed entities and key fields |
| [Demo content guidelines](docs/10-demo-content-guidelines.md) | Safe handling of illustrative and unverified data |

## Why this project

Ramgarh has a significant industrial and mining ecosystem as well as development priorities across education, healthcare, nutrition, drinking water, livelihoods, environment, and community infrastructure. A structured project bank and monitoring workflow could make it easier to connect verified local needs with suitable CSR partners.

The Jharkhand CSR Policy, 2020, published in the Jharkhand Gazette on 11 February 2021, already envisages a state-level CSR portal, project listings, a shelf of projects, corporate registration and proposal formats, MoUs, and coordination/monitoring arrangements. This district portal is designed as a district coordination and implementation layer aligned with the state framework — not as a competing state platform.

## District coverage

The district geography covers the six administrative blocks listed on the district's official website: Ramgarh, Patratu, Gola, Mandu, Chitarpur, and Dulmi. Block, panchayat, and village master data must be validated with the district administration before production use. The demo uses approximate block centroids flagged as unverified.

## Important boundaries

1. The portal facilitates discovery and coordination; it does not compel any company to allocate CSR funds.
2. A company remains responsible for its own CSR eligibility assessment, approvals, due diligence, and statutory compliance.
3. The portal does not receive, hold or transfer CSR money. There is no payment feature. Actual fund transfers must follow approved legal and financial arrangements.
4. CSR and DMFT records, budgets, approvals, and reporting remain separate. The portal stores no DMFT records.
5. Project records are verified by the appropriate department and competent authority before being shown as approved or funding-ready.
6. National and state platforms should be complemented, not duplicated. Any integration requires authorization and technical feasibility assessment.

## Current context for discussion

A parliamentary annexure dated 4 August 2026 reports district-wise CSR expenditure in Jharkhand and lists Ramgarh at ₹25.77 crore for FY 2024–25, compared with ₹0.65 crore for FY 2023–24. These are historical reported expenditure figures, not funds available to the district administration or a guaranteed pipeline for future projects. Reconfirm the official source and figures before using them in a formal presentation.

Ramgarh's official website also published a separate RFP for a DMFT Work Monitoring Portal in October 2026. That system has a distinct funding and governance purpose. This CSR platform avoids duplicate work-monitoring functionality and should integrate only where formally approved.

## Repository principles

- Keep all sample records visibly marked as illustrative.
- Do not commit personal, beneficiary, confidential, or unpublished government data.
- Do not use government logos, seals, or official branding without written permission. The app uses an original mark.
- Record the source and verification date for every public statistic.
- Keep a human approval step before any project is published as verified or approved.

## License and use

No license has been selected. Do not assume this repository grants permission to deploy the platform on behalf of a government authority. Select an appropriate license and deployment model only after the project owner and intended governance arrangement are confirmed.

---

**Proposed for discussion with:** Office of the Deputy Commissioner, Ramgarh, Jharkhand.
