# Architecture, Backend Modules, Actions, Services & APIs

## 1. Directory Structure

```
src/
├── app/                   # Next.js App Router pages, layouts, and API route handlers
│   ├── (public)/          # Public portal routes (/, /projects, /impact, /map, /partners, /reports, etc.)
│   ├── admin/             # District admin workspace (/admin/*)
│   ├── department/        # Line department workspace (/department/*)
│   ├── corporate/         # Corporate CSR partner workspace (/corporate/*)
│   ├── agency/            # Implementing agency workspace (/agency/*)
│   ├── api/               # REST / binary endpoints (auth, documents, reports)
│   └── ...                # Auth & shared pages (/login, /register, /account, /notifications)
├── components/
│   ├── base/              # BoardUI primitive components (buttons, input, select, table, modal, etc.)
│   ├── application/       # BoardUI composite modules (app-shell, dashboard, auth, data-table, etc.)
│   ├── foundations/       # BoardUI foundations (direction, scroll-fade, brand, icons)
│   ├── providers.tsx      # App-wide providers (DirectionProvider, I18nProvider, Toast/Overlays)
│   ├── shell/             # Workspace & public navigation shells built on BoardUI
│   ├── ui/                # Shared CSR domain UI primitives built on BoardUI
│   └── ...                # Feature modules (admin, analytics, department, documents, guide, map, monitoring, partners, partner-workspace, public, pwa, reports, seo, workflow)
├── lib/                   # Client/shared helpers (auth-client, format, nav, seo, seo-server, i18n/*)
├── server/                # Server-only domain logic, DB, auth, RBAC, workflow, actions, services
│   ├── db/                # Drizzle schema & connection pool
│   ├── actions/           # Next.js Server Actions wrapped with Zod validation via runAction()
│   └── services/          # Server-side queries and transactional mutations
├── styles/                # Pure BoardUI Tailwind v4 stylesheets (globals.css, theme.css, typography.css)
└── utils/                 # BoardUI utilities (cx, directional-icon, scroll-direction, use-dismiss-on-outside-press)
```

---

## 2. Core Server Modules (`src/server/`)

| Module | Purpose |
|---|---|
| `env.ts` | Zod-validated environment parser (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `APP_URL`, `TRUSTED_ORIGINS`, `DEMO_MODE`, `EMAIL_API_KEY`, `EMAIL_FROM`, `DATABASE_DRIVER`, `STORAGE_DRIVER`, `STORAGE_DIR`) |
| `db/index.ts` | Dual-driver Drizzle client (`@neondatabase/serverless` HTTP/WS or `pg` TCP pool) |
| `db/schema.ts` | All PostgreSQL enums, tables, indexes, and exported TypeScript types |
| `auth.ts` | Better Auth instance (`disableSignUp: true`, PBKDF2 password hashing, 8h session, DB rate limiting, `isActive` check on session create) |
| `authz.ts` | `getActor()`, `requireActor(permission?)`, `requirePageActor({workspace, permission, next})`, `assertOwnOrganization()`, `assertOwnDepartment()` |
| `rbac.ts` | `PERMISSIONS` (41 permissions), `ROLE_PERMISSIONS`, `ROLE_LABELS`, `can()`, `assertPermission()`, `homeForRole()`, `WORKSPACE_ROLES` |
| `workflow.ts` | Pure project lifecycle state machine (`TRANSITIONS`, `validateTransition()`, `availableTransitions()`, `PUBLIC_STATUSES`, `STATUS_META`, `LIFECYCLE_STAGES`) |
| `action.ts` | `runAction(schema, input, fn, successMessage)` returning `ActionResult<T>`, plus shared Zod validators (`zText`, `zRequired`, `zOptText`, `zMoney`, `zOptMoney`, `zDate`, `zOptDate`, `zUuid`) |
| `audit.ts` | `audit(actor, {action, targetType, targetId, summary, beforeData, afterData})` writing immutable `audit_event` rows |
| `notifications.ts` | In-app notifications (`notification` table) + optional email delivery via `email.ts` |
| `storage.ts` | `validateUpload()` (MIME + extension + magic bytes, max 15 MB), `sha256Hex()`, `putObject()`, `getObject()` for R2 or local disk |
| `password.ts` | PBKDF2-SHA256 (`pbkdf2$sha256$100000$...`) + password policy enforcement (min 10 chars, letters + numbers) |
| `email.ts` | Resend-compatible HTTP email sender (gracefully records `NOT_CONFIGURED` if `EMAIL_API_KEY` is unset) |
| `log.ts` | Structured server logging |

---

## 3. Server Actions (`src/server/actions/`)

Every mutation from the UI invokes a `'use server'` action wrapped in `runAction()` with `requireActor(permission)`:

- **`account.ts`**: `updateMyProfile`, `recordPasswordChanged`
- **`accounts.ts`**: `createUserAction`, `setUserActiveAction`, `resetPasswordAction`, `changeRoleAction`, `updateUserProfileAction`, `suggestPasswordAction`
- **`admin.ts`**: `saveDepartmentAction`, `saveAdminUnitAction`, `deleteAdminUnitAction`, `setContactStatusAction`, `saveSettingAction`
- **`department.ts`**: `saveProposalAction`, `deptTransitionAction`
- **`guide.ts`**: `markGuideSeen`
- **`interests.ts`**: `expressInterestAction`, `toggleBookmarkAction`, `withdrawInterestAction`
- **`interests-admin.ts`**: `assignInterestAction`, `logInterestActivityAction`, `setInterestStatusAction`
- **`milestones.ts`**: `createMilestoneAction`, `updateMilestoneAction`
- **`monitoring-review.ts`**: `reviewProgressAction`, `reviewFinancialAction`, `reviewObservationAction`, `createIndicatorAction`
- **`notifications.ts`**: `markNotificationRead`, `markAllNotificationsRead`
- **`organizations.ts`**: `verifyOrganizationAction`
- **`partner.ts`**: `updateOrganizationProfileAction`, `setAuthorizedContactAction`
- **`partnerships.ts`**: `createPartnershipAction`, `updatePartnershipStatusAction`
- **`projects.ts`**: `transitionProjectAction`, `assignReviewerAction`, `addCommentAction`, `departmentReviewAction`
- **`public.ts`**: `submitContact`, `registerOrganization`
- **`reporting.ts`**: `submitProgressAction`, `submitImpactAction`, `submitFinancialAction`

---

## 4. Services (`src/server/services/`)

- `accounts.ts`: User creation, role change, activation/deactivation, password reset, temp password generation
- `analytics.ts`: `loadProjectFacts`, `parseAnalyticsFilters`, `applyFilters`, `drill`, `pivot`, `trend`, `filterOptions`, `MEASURES`, `DIMENSIONS`
- `department.ts`: `deptDashboard`, `listDeptProjects`, `getDeptProjectDetail`, `deptReviewQueue`, `deptMonitoring`, `deptProfile`, `deptPortfolio`, `getEditableProject`, `proposalGaps`
- `documents.ts`: `canAccessDocument`, `uploadDocument`, `listProjectDocuments`, `listOrganizationDocuments`
- `interests.ts`: `expressInterest`, `toggleBookmark`, `withdrawInterest`
- `milestones.ts`: `listMilestones`, `createMilestone`, `updateMilestone`
- `monitoring-review.ts`: `listAllMilestones`, `milestoneTiming`, `listProgressUpdates`, `reviewProgressUpdate`, `listFinancialReports`, `reviewFinancialReport`, `listIndicatorsWithObservations`, `reviewImpactObservation`, `createImpactIndicator`, `projectHealth`
- `org-admin.ts`: `listOrganizationsWithStats`, `getOrganizationDetail`, `verifyOrganization`
- `partner.ts`: `getOwnOrganization`, `discoverProjects` (with `matchScore`), `getPartnerProject`, `listOwnInterests`, `listOwnPartnerships`, `partnerMonitoring`, `listBookmarked`, `listOrgMembers`, `agencyOverview`
- `partnerships.ts`: `listInterests`, `getInterestDetail`, `assignInterest`, `logInterestActivity`, `setInterestStatus`, `listPartnerships`, `getPartnershipDetail`, `createPartnership`, `updatePartnershipStatus`
- `project-queries.ts`: `parseProjectFilters`, `projectScope`, `listProjects`, `listAllProjects`, `activeFilterChips`
- `projects.ts`: `getProjectById`, `canReadProject`, `buildTransitionContext`, `transitionProject`, `recordDepartmentReview`, `assignReviewer`, `addInternalComment`, `nextReferenceNumber`, `slugify`
- `public.ts`: `getPublicProjectRows`, `searchPublicProjects`, `getBlocks`, `getVerifiedPartnerOrgs`, `getPublicProjectBySlug`, `getPublicIndicators`, `getPublicStats`, `getSuccessStories`, `getImpactAnalytics`
- `reporting.ts`: `submitProgress`, `submitImpactObservation`, `submitFinancialReport`
- `reports.ts`: `REPORT_TYPES`, `buildReport`, `renderCsv`, `renderXlsx`, `renderPdf`, `renderReport`, `queryAuditEvents`, `auditFacets`
- `seo.ts`: `getPublicProjectIndex`, `getPublicDataUpdatedAt`

---

## 5. API Route Handlers (`src/app/api/`)

| Endpoint | Method | Auth / Permission | Purpose |
|---|---|---|---|
| `/api/auth/[...all]` | `GET`, `POST` | Better Auth | Sign-in, sign-out, session, password reset endpoints |
| `/api/documents` | `POST` | `document.upload` | Multipart upload (`projectId` \| `organizationId`, `documentType`, `classification`, `title`, `supersedesId`, `file`) |
| `/api/documents/[id]` | `GET` | `canAccessDocument(actor, doc)` | Authorized binary download (`Content-Disposition: attachment`, audits non-PUBLIC downloads) |
| `/api/reports/[type]` | `GET` | `report.generate` | Export report (`projects`, `financials`, `partnerships`, `monitoring`, `impact`) in `pdf`, `csv`, or `xlsx` |
| `/api/reports/analytics` | `GET` | `report.generate` | Export current analytics explorer drill-down table |
| `/api/reports/funds` | `GET` | `fund.view` + `report.generate` | Export a list from the Funds page: bank ledger, sanctions, company transfers or reconciliations |
| `/api/reports/projects` | `GET` | `report.generate` | Export filtered internal project list |
| `/api/reports/public` | `GET` | Public | Export filtered publicly listed projects (`projects` or `impact` in `csv`/`xlsx`/`pdf`) |
| `/api/reports/audit` | `GET` | `audit.view` | Export filtered audit trail (`csv`/`xlsx`/`pdf`) |
