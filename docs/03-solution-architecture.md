# Proposed Solution Architecture

**Status:** Initial technical direction for discovery and prototyping. Final choices depend on district IT standards, procurement, hosting, integration, and security requirements.

## 1. Architecture principles

1. Start with a modular monolith; do not introduce distributed services before there is a demonstrated need.
2. Separate public information from restricted administrative data.
3. Enforce role-based authorization on the server, not only in the frontend.
4. Keep approval decisions and audit events explicit and traceable.
5. Do not store or move CSR funds in the platform.
6. Design for integration with state systems, but do not assume APIs or permission exist.
7. Build for mobile-first use, accessibility, and low-bandwidth environments.
8. Keep personal and confidential data out of public project pages.

## 2. Logical architecture

    Public visitors ─────────────┐
    Corporate / partner users ───┼── Web application
    Department / DC users ──────┘       │
                                        ▼
                              Application API / services
                                        │
             ┌──────────────────────────┼──────────────────────────┐
             ▼                          ▼                          ▼
      Identity & access             Project workflow           Reporting
      Organization profiles        Review / decisions         Dashboards
      RBAC / MFA                    Partner interest          PDF / CSV
             │                          │                          │
             └──────────────────────────┼──────────────────────────┘
                                        ▼
                              PostgreSQL database
                                  + PostGIS
                                        │
                     ┌──────────────────┴───────────────────┐
                     ▼                                      ▼
              Document storage                       Audit / observability
              DPRs / evidence                         Logs / alerts / backups

Optional external integration layer:
- State CSR portal or relevant Jharkhand government systems.
- National CSR Exchange Portal where an approved integration mechanism exists.
- Email gateway and approved notification services.
- Official administrative geography / GIS datasets.

All external integrations require authorization, data-sharing rules, and technical documentation.

## 3. Suggested stack

| Layer | Candidate | Notes |
|---|---|---|
| Web application | Next.js / React / TypeScript | Public pages and authenticated workspaces |
| UI | Tailwind CSS plus an accessible component system | Consistent design and responsive layouts |
| Backend | NestJS or FastAPI | Select one based on team experience and hosting standards |
| Database | PostgreSQL | Relational records, constraints, and transactions |
| Geospatial | PostGIS | Project coordinates and approved administrative boundaries |
| Authentication | Government-approved identity provider or secure application auth | Decision required before production |
| Document storage | Approved S3-compatible or government storage | Private by default, signed access |
| Reporting | Server-side PDF and XLSX/CSV generation | Dated snapshots and consistent definitions |
| Observability | Structured logs, metrics, error reporting | Avoid logging sensitive values |
| Deployment | Approved government hosting / cloud | Security review and procurement approval required |

## 4. Application modules

- Identity and access: users, roles, organization membership, access review.
- Organization registry: companies, foundations, and implementing agencies.
- Geography and departments: administrative master data.
- Project registry: requirements, project scope, readiness, documents.
- Review workflow: assignment, comments, decisions, escalation.
- Partner engagement: enquiries, meetings, partnership references.
- Delivery monitoring: milestones, progress updates, risks, evidence.
- Financial reporting: commitments, releases, expenditure reported and verified.
- Impact measurement: outputs, outcomes, indicators, beneficiary totals.
- Publication: public-safe fields, translations, impact stories.
- Reporting and audit: reports, exports, immutable event history.

## 5. Proposed data model

Core entities and relationships:

- User belongs to one or more organizations and has one or more assigned roles.
- Organization can be a corporate, PSU, foundation, NGO, or other implementing partner.
- Department owns or reviews ProjectRequirement records.
- ProjectRequirement can move through ProposalReview records and later become a PublishedProject.
- PublishedProject can receive multiple PartnerInterest records.
- A formal partnership is represented separately by Partnership records.
- Partnership links one project, one or more partner organizations, and a documented agreement.
- Project has many Milestones and ProgressUpdates.
- ProgressUpdate has evidence documents and reviewer decisions.
- Project has FinancialReports for defined reporting periods.
- Project has ImpactIndicators and ImpactObservations.
- AuditEvent records important actions across entities.
- Document records metadata and access classifications; file bytes live in controlled storage.

See the data dictionary for field-level suggestions.

## 6. Security model

### Authentication
- Use a maintained authentication library or approved identity service.
- Require strong authentication for privileged users.
- Support account lifecycle, session expiry, and revocation.
- Do not store passwords or tokens in application logs.

### Authorization
- Use role-based access control plus organization/project-scoped policies.
- Check authorization on every API request and every file download.
- Separate technical administrator privileges from project approval authority.
- Require explicit permissions for publication, financial verification, and closure.

### Audit
Log:
- Sign-in events and failed privileged access attempts.
- User and role changes.
- Project creation and edits.
- Review assignments and decisions.
- Publication and unpublishing.
- Partner-interest updates.
- Milestone and financial report submissions and verification.
- Document upload, replacement, download where appropriate, and deletion.
- Exports and configuration changes.

### Data protection
- Classify records as public, internal, confidential, or restricted.
- Minimize beneficiary personal data.
- Never publish Aadhaar numbers, personal phone numbers, bank details, patient data, or sensitive household-level information.
- Use encryption in transit and at rest.
- Apply retention and deletion policies approved by the data owner.
- Maintain backups and test restoration.

## 7. API design principles

Use versioned, documented APIs. Example resource groups:

- /api/v1/auth
- /api/v1/organizations
- /api/v1/departments
- /api/v1/geographies
- /api/v1/projects
- /api/v1/projects/{id}/reviews
- /api/v1/projects/{id}/interests
- /api/v1/projects/{id}/milestones
- /api/v1/projects/{id}/progress
- /api/v1/projects/{id}/financial-reports
- /api/v1/projects/{id}/impact
- /api/v1/documents
- /api/v1/reports
- /api/v1/audit-events

These are illustrative routes, not a finalized API contract.

## 8. Financial data design

Do not use one generic amount field for all funding statuses. At minimum keep separate values for:
- Approved project estimate.
- Corporate CSR commitment under an approved arrangement.
- Funds transferred/released as reported.
- Expenditure reported by the implementing organization.
- Expenditure verified under the agreed review process.
- Other government scheme or co-funding amount.

Each record must include currency, reporting period, source, date, status, and reviewer where applicable. Support multiple funding sources without aggregating unrelated schemes into a CSR figure.

## 9. Geospatial design

- Use official block, panchayat, and village identifiers where supplied.
- Store coordinates with source and verification date.
- Do not show exact coordinates for sensitive sites or beneficiaries.
- Allow the public map to show generalized locations when required.
- Treat boundaries as versioned reference data.
- Use map layers only after confirming data licenses and accuracy.

## 10. Deployment environments

- Local development: synthetic data only.
- Staging: sanitized test data and restricted access.
- Production: approved hosting and security review; only authorized real records.
- Backups: encrypted, access-controlled, tested restore procedure.
- Releases: versioned migrations, rollback plan, and change approvals.

## 11. Technical decisions still required

- Hosting provider and data residency requirements.
- Authentication provider and government SSO possibility.
- Backend framework and team skill alignment.
- Approved document storage.
- Official administrative geography source.
- Email / SMS / other notification vendors.
- State CSR portal integration path.
- Security testing and audit requirements.
- Accessibility and language review process.
- Ownership, support, SLA, and maintenance model.

## 12. MVP recommendation

Build one Next.js application with clearly separated public and authenticated sections and one backend service. Use PostgreSQL, private object storage, and a well-defined RBAC layer. Keep the first release small: project bank, proposal review, partner interest, milestone updates, basic reports, and audit log.