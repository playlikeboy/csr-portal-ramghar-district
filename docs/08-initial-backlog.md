# Initial Engineering Backlog

**Planning status:** Draft backlog for an MVP pilot. Priority labels are provisional and must be refined after discovery.

## Epic 0 — Product discovery and governance

| ID | Priority | Task | Acceptance criteria |
|---|---|---|---|
| DISC-01 | P0 | Interview district stakeholders | Notes capture actors, pain points, current systems, and decisions needed |
| DISC-02 | P0 | Map current state CSR workflow | Existing state portal and district process are documented |
| DISC-03 | P0 | Define project approval matrix | Every review and approval action has an identified authority |
| DISC-04 | P0 | Define public/internal/restricted data classes | Fields and documents have a named classification |
| DISC-05 | P0 | Select pilot departments and sample projects | Pilot scope is approved and project owners are identified |

## Epic 1 — Application foundation

| ID | Priority | Task | Acceptance criteria |
|---|---|---|---|
| BASE-01 | P0 | Set up application and design system | Responsive shell, navigation, error states, and loading states |
| BASE-02 | P0 | Implement authentication | Secure login, session expiry, account deactivation |
| BASE-03 | P0 | Implement RBAC | Server-side checks cover each protected API and page |
| BASE-04 | P0 | Implement organization membership | Users can belong to approved organizations |
| BASE-05 | P0 | Implement audit event foundation | Sensitive actions create actor, target, time, and action records |
| BASE-06 | P1 | Add localization structure | UI supports English and Hindi content keys |

## Epic 2 — Geography and reference data

| ID | Priority | Task | Acceptance criteria |
|---|---|---|---|
| GEO-01 | P0 | Create department master | Authorized admin can manage validated department records |
| GEO-02 | P0 | Create block master | Six block records are loaded only after district validation |
| GEO-03 | P1 | Add panchayat / village references | Imported from official source with identifiers and effective dates |
| GEO-04 | P1 | Add map integration | Map shows approved locations and hides restricted coordinates |

## Epic 3 — Organization registry

| ID | Priority | Task | Acceptance criteria |
|---|---|---|---|
| ORG-01 | P0 | Corporate profile | Legal name, type, contact, identifier, and status fields |
| ORG-02 | P0 | Implementing-agency profile | Registration identifiers and review status can be recorded |
| ORG-03 | P0 | Verification workflow | Reviewer records evidence, source, date, and decision |
| ORG-04 | P1 | Organization document vault | Restricted documents are served only to authorized roles |

## Epic 4 — Project bank and review

| ID | Priority | Task | Acceptance criteria |
|---|---|---|---|
| PROJ-01 | P0 | Create project schema | Required scope, sector, location, need, cost, timeline, and indicators |
| PROJ-02 | P0 | Department project form | Authorized submitter can save and submit a draft |
| PROJ-03 | P0 | Review assignment | Nodal officer can assign a project to a department reviewer |
| PROJ-04 | P0 | Review comments and return | Reviewer can request corrections with reasons |
| PROJ-05 | P0 | Competent authority decision | Decision and reference are recorded according to configured workflow |
| PROJ-06 | P0 | Public project listing | Only approved-for-publication records appear publicly |
| PROJ-07 | P1 | Public search and filters | Sector, block, status, and cost-range filters work |
| PROJ-08 | P1 | Project document download | Public and restricted attachments follow access classification |

## Epic 5 — Partner engagement

| ID | Priority | Task | Acceptance criteria |
|---|---|---|---|
| PART-01 | P0 | Project interest form | Verified partner can express interest in a published project |
| PART-02 | P0 | Interest management | District team can assign owner and follow-up status |
| PART-03 | P1 | Meeting and follow-up log | Authorized users can record date, participants, and next actions |
| PART-04 | P1 | Partnership record | Formal agreement metadata is separate from an enquiry |
| PART-05 | P1 | Partner project workspace | Partner sees only projects and documents they are authorized to access |

## Epic 6 — Project monitoring and impact

| ID | Priority | Task | Acceptance criteria |
|---|---|---|---|
| MON-01 | P0 | Milestone configuration | Project owner can define due dates, deliverables, and evidence |
| MON-02 | P0 | Progress update form | Partner can submit period, status, narrative, and evidence |
| MON-03 | P0 | Progress review | Reviewer can accept, return, or flag an update |
| MON-04 | P0 | Financial report categories | Commitment, release, reported expenditure, and verified expenditure are separate |
| MON-05 | P1 | Impact indicator library | Indicators include definition, unit, target, and methodology |
| MON-06 | P1 | Project health dashboard | Delays and missing updates are visible |

## Epic 7 — Reporting

| ID | Priority | Task | Acceptance criteria |
|---|---|---|---|
| REP-01 | P0 | Admin summary dashboard | Counts and totals have definitions and filters |
| REP-02 | P0 | CSV export | Authorized report exports with generation date and filters |
| REP-03 | P1 | PDF project report | Project brief includes status, timeline, and approved public details |
| REP-04 | P1 | Portfolio report | Block, sector, department, and status summaries |
| REP-05 | P1 | Data freshness indicator | Dashboard shows last updated and stale records |

## Epic 8 — Quality and launch readiness

| ID | Priority | Task | Acceptance criteria |
|---|---|---|---|
| QA-01 | P0 | Unit and integration tests | Workflow and authorization logic are covered |
| QA-02 | P0 | Access-control testing | Unauthorized data and documents cannot be retrieved |
| QA-03 | P0 | Backup and restore test | Test restore is documented |
| QA-04 | P0 | Security review | Critical and high findings addressed before pilot |
| QA-05 | P0 | Accessibility review | Key workflows keyboard usable and form errors accessible |
| QA-06 | P0 | User guide and training | Nodal and departmental users have instructions |
| QA-07 | P0 | Production approval checklist | Hosting, data owner, privacy, and support sign-offs are complete |

## Suggested first sprint

1. Confirm scope, current government workflow, and approver roles.
2. Define project submission fields and statuses.
3. Create role and permission matrix.
4. Produce low-fidelity wireframes for public and admin journeys.
5. Create initial schema and synthetic data.
6. Demonstrate project submission, departmental review, and publication gate.

## Definition of done

A backlog item is complete only when the behavior is implemented, authorization is enforced server-side, validation and error states are handled, relevant tests pass, audit requirements are met, and documentation is updated.