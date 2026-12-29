# Routes, Workspaces & Frontend Map

## 1. Public Portal (`src/app/(public)/`)

All public routes render inside `PublicShell` (`(public)/layout.tsx`), support bilingual `en`/`hi` switching, SEO metadata (`src/lib/seo-server.ts`), JSON-LD (`src/components/seo/json-ld.tsx`), and an optional quick-tour guide (`GuideHost`).

| Route | Purpose |
|---|---|
| `/` | Landing page: district hero & photo carousel, verified stats, featured projects, lifecycle explanation, finance flow, audiences, trust/governance, FAQ |
| `/projects` | Public project directory with faceted filters (search, sector, block, readiness, status, budget/beneficiary/progress bands, sort, pagination, map view toggle, CSV/XLSX/PDF export) |
| `/projects/[slug]` | Public project dossier: status & lifecycle stepper, sector/location, budget & beneficiaries, milestones, progress & financial summaries, impact indicators, public documents, map, share button |
| `/impact` | District impact & outcomes dashboard: verified metrics, Recharts sector/block/stage charts, indicator achievements, success stories |
| `/map` | Full district Leaflet map with sector/block markers (sensitive sites shown at block level only) |
| `/partners` | Verified corporates & implementing agencies directory |
| `/schemes` | Government schemes with search and type filters; edited in `/admin/schemes` |
| `/reports` | Live public figures by project, block, sector and year, each with PDF/Excel/CSV files |
| `/about`, `/concept`, `/national-context`, `/accessibility`, `/privacy`, `/terms` | Informational, governance, policy, and legal prose pages |
| `/contact` | Public enquiry form (`submitContact` server action) |

---

## 2. Authentication & Shared Routes

| Route | Purpose |
|---|---|
| `/login` | Sign-in form (`authClient.signIn.email`) + one-click demo role cards when `DEMO_MODE=true` |
| `/register` | Self-registration for `CORPORATE_USER` or `IMPLEMENTING_AGENCY_USER` (`registerOrganization` server action) |
| `/forgot-password`, `/reset-password` | Better Auth password reset flow |
| `/workspace` | Redirects authenticated actor to `homeForRole(actor.role)` |
| `/account` | Signed-in user profile, email change, password change, active sessions list, guide preference |
| `/notifications` | User notification inbox (`markNotificationRead`, `markAllNotificationsRead`) |
| `/access-denied`, `/offline` | Authorization error and PWA offline fallback pages |

---

## 3. District Administration Workspace (`src/app/admin/`)

Allowed roles: `DISTRICT_CSR_NODAL_OFFICER`, `COMPETENT_AUTHORITY`, `SYSTEM_ADMIN`, `AUDITOR_READ_ONLY` (guarded in `admin/layout.tsx` and re-checked per page/action).

| Route | Purpose |
|---|---|
| `/admin/dashboard` | Nodal officer: control panel with project, fund and website shortcuts, pending queues and quick edits. IT administrator: website, logins and settings. View-only roles go to `/dc` |
| `/admin/map` | Internal district map across all projects (including non-public) |
| `/admin/analytics` | Interactive multi-dimensional analytics explorer (drill-down by block/sector/department/organization/status/period, pivot tables, trend charts, XLSX/PDF/CSV export) |
| `/admin/projects` | Filterable project bank table with facets, saved views, pagination, and export |
| `/admin/projects/review` | Prioritized review queue for department/nodal/competent-authority actions |
| `/admin/projects/[id]` | Full project work-item dossier: lifecycle transitions, review history, reviewer assignment, comments, milestones, progress updates, financial reports, impact indicators, documents, interests, partnerships, project audit log |
| `/admin/corporates`, `/admin/corporates/[id]` | Corporate partner registry & due-diligence verification |
| `/admin/implementing-agencies`, `/admin/implementing-agencies/[id]` | Implementing agency registry & verification |
| `/admin/organizations`, `/admin/organizations/[id]` | Combined organization views |
| `/admin/partner-interests`, `/admin/partner-interests/[id]` | Partner expressions of interest queue, officer assignment, meeting/call activity log, status workflow |
| `/admin/partnerships`, `/admin/partnerships/new`, `/admin/partnerships/[id]` | Formal partnership agreements, multi-party links (`CSR_FUNDER`, `IMPLEMENTING_AGENCY`), lifecycle updates |
| `/admin/monitoring` | Cross-district milestone health, progress update review (`ACCEPTED`/`RETURNED`/`FLAGGED`) |
| `/admin/financials` | Financial report verification (`VERIFIED`/`RETURNED`, verified expenditure entry) |
| `/admin/impact` | Impact indicator definitions & observation review |
| `/admin/schemes` | Add, edit, order, hide and delete government schemes (`content.manage`) |
| `/admin/reports` | Report generator & export hub (`projects`, `financials`, `partnerships`, `monitoring`, `impact`) |
| `/admin/users`, `/admin/users/roles` | User account administration, role assignment, activation, password resets (`SYSTEM_ADMIN`) & RBAC matrix view |
| `/admin/departments`, `/admin/blocks` | Master data CRUD for line departments and administrative units (`DISTRICT`, `BLOCK`, `PANCHAYAT`, `VILLAGE`) |
| `/admin/inbox` | Public contact messages triage (`NEW` / `IN_PROGRESS` / `RESOLVED`) |
| `/admin/audit-logs` | Searchable, filterable immutable audit trail with diff inspection & export |
| `/admin/settings` | System settings (`system_setting` JSONB configuration) |

### District view (`src/app/dc/`)

Allowed roles: `DISTRICT_CSR_NODAL_OFFICER` (with every edit control), `COMPETENT_AUTHORITY` and `AUDITOR_READ_ONLY` (view only). Tabs and filters are kept in the URL. Open pages refresh when data changes (`/api/live`).

| Route | Purpose |
|---|---|
| `/dc` | Fund, sanctioned, released, yet to release, charts and tables, proposals waiting for approval |
| `/dc/projects` | Every project. `?add=1` opens the form, `?edit=<id>` corrects a directly added project. `/dc/legacy` redirects here |
| `/dc/funds` | Bank account, deposits, company submissions, sanctions, reconciliation |
| `/dc/monitoring` | Progress of sanctioned works, and proposals |
| `/dc/register` | Master register and each company's CSR obligation |

---

## 4. Department Workspace (`src/app/department/`)

Allowed roles: `DEPARTMENT_SUBMITTER`, `DEPARTMENT_REVIEWER`.

- `/department/dashboard` — Department KPIs, portfolio summary, pending actions
- `/department/projects` — Department project list with stage tabs & search/filters
- `/department/projects/new` — Multi-section proposal creation wizard (`saveProposalAction`)
- `/department/projects/[id]` — Project detail, completeness gaps (`proposalGaps`), transitions (`submit`, `resubmit`, `start_review`, `request_changes`), milestones, documents
- `/department/projects/[id]/edit` — Edit draft/returned proposal
- `/department/reviews` — Department reviewer queue (`RECOMMEND` / `COMMENT` / return)
- `/department/monitoring` — Department milestone & progress update review
- `/department/reports` — Department-scoped report exports
- `/department/profile` — Department overview & contacts

---

## 5. Corporate Workspace (`src/app/corporate/`)

Allowed role: `CORPORATE_USER`.

- `/corporate/dashboard` — Company CSR summary, active interests, partnerships, recommended projects
- `/corporate/projects` — Partner project discovery with personalized `matchScore`
- `/corporate/projects/[id]` — Project detail, bookmark toggle, express interest form, documents
- `/corporate/saved` — Bookmarked projects
- `/corporate/interests` — Submitted expressions of interest & withdraw option
- `/corporate/partnerships` — Active & completed partnerships
- `/corporate/monitoring` — Milestone progress & financial report submission (`submitFinancialAction`)
- `/corporate/documents` — Company compliance & project documents
- `/corporate/profile`, `/corporate/settings` — Company profile, authorized contacts, account settings

---

## 6. Implementing Agency Workspace (`src/app/agency/`)

Allowed role: `IMPLEMENTING_AGENCY_USER`.

- `/agency/dashboard` — Assigned projects overview, upcoming/overdue milestones, reporting summary
- `/agency/projects`, `/agency/projects/[id]` — Assigned project details, milestones, documents
- `/agency/progress` — Submit periodic progress updates with evidence (`submitProgressAction`)
- `/agency/impact` — Submit impact indicator observations (`submitImpactAction`)
- `/agency/financials` — Submit financial utilization reports (`submitFinancialAction`)
- `/agency/discover`, `/agency/discover/[id]` — Discover published projects & express interest
- `/agency/documents` — Agency registration & project documents
- `/agency/profile` — Organization profile & team members
