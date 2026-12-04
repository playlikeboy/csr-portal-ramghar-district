# Product Requirements: Ramgarh CSR Connect

**Document status:** Draft requirements for discovery and MVP planning.

## 1. Product intent

Provide one controlled digital workspace for district CSR project discovery and coordination. The system must support a transparent project lifecycle while preserving the legal and financial independence of companies and implementing agencies.

## 2. User groups and roles

| Role | Typical permissions |
|---|---|
| Public visitor | View published projects, public reports, impact stories |
| Corporate user | Maintain organization profile, browse listed projects, express interest, view own partnership records |
| Implementing-agency user | Maintain agency profile, submit capability information, update assigned projects where authorized |
| Departmental submitter | Create and edit draft project requirements for own department |
| Departmental reviewer | Review assigned proposals, request changes, recommend a decision |
| District CSR nodal officer | Coordinate submissions, assign reviews, prepare reports, manage partner enquiries |
| District administrator / competent authority | Make decisions within formally delegated authority, approve publication where assigned |
| System administrator | Manage access and configuration; should not make project-approval decisions by virtue of technical access alone |
| Auditor / read-only reviewer | View authorized records and audit history |

Permissions must be configurable and based on least privilege. A person's job title alone must not automatically confer approval powers in the system.

## 3. Key user journeys

### Journey A: Department submits a project need

1. Authorized departmental user signs in.
2. Selects sector, block, panchayat, and location detail.
3. Enters need statement, objective, target beneficiaries, estimated cost, timeline, outputs, outcomes, and operating/maintenance plan.
4. Uploads supporting documents.
5. Saves as draft or submits for review.
6. Receives a tracking number and sees the review status.
7. Responds to clarification requests.

### Journey B: Department / district team verifies the project

1. Reviewer opens the assigned proposal.
2. Checks completeness, need evidence, site readiness, cost basis, duplication, scheme convergence, and outcome indicators.
3. Records comments and requested corrections.
4. Recommends approval, return, or rejection.
5. Competent authority records the decision and supporting reference.
6. Approved-for-listing projects move to the public project bank after publication checks.

### Journey C: Company discovers a project

1. Corporate user creates an organization profile.
2. Completes the platform's organization-verification process.
3. Filters projects by sector, location, cost range, and readiness.
4. Opens a project page and permitted documents.
5. Expresses interest and identifies a point of contact.
6. District nodal team coordinates a follow-up.
7. Company performs its own due diligence and statutory assessment.
8. If agreed, parties record the partnership details and reporting plan.

An expression of interest must never be represented as a CSR commitment.

### Journey D: Partner reports progress

1. Authorized partner user opens an assigned project.
2. Submits milestone progress and reporting period.
3. Enters financial information in clearly separated categories.
4. Uploads evidence and supporting documents.
5. Departmental reviewer checks the submission.
6. Reviewer accepts, returns for correction, or flags an issue.
7. Public progress summary is updated only after review and according to publication policy.

### Journey E: District leadership reviews the portfolio

1. Authorized user opens dashboard.
2. Filters by block, sector, department, partner, and status.
3. Reviews project health, upcoming milestones, overdue updates, and risks.
4. Opens project details and audit history.
5. Exports a dated report for review meetings.

## 4. Functional requirements

### FR-01: Organization directory
- Create corporate and implementing-agency profiles.
- Record legal name, organization type, CIN or relevant registration identifiers, registered address, website, and authorized contacts.
- Record verification source, date, reviewer, and status.
- Keep sensitive verification documents access-restricted.
- Support deactivation and correction history.

### FR-02: Department and geography master data
- Maintain department, block, panchayat, and village references.
- Use official administrative master data supplied or confirmed by the district.
- Do not let users create free-text administrative units where a verified master exists.
- Support changes to boundaries and names with effective dates where required.

### FR-03: Project bank
- Create project records with a unique reference number.
- Capture need, objectives, sector, location, beneficiaries, cost, timeline, outputs, outcomes, readiness, and documents.
- Support project stages and explicit publication eligibility.
- Support filters and search.
- Separate public fields from restricted internal notes.

### FR-04: Proposal workflow
- Support draft, submitted, under review, returned, recommended, approved for listing, rejected, and archived states.
- Route reviews to the responsible department.
- Require reviewer comments and decision metadata.
- Record who changed status and when.
- Do not permit a technical administrator to bypass the approval chain without an auditable privileged action.

### FR-05: Partner interest and matching
- Allow a verified corporate user to submit interest in a published project.
- Capture intended next step, contact, date, and notes.
- Provide internal status tracking.
- Do not automate or imply a funding commitment.
- Record the eventual partnership agreement reference only when supplied and reviewed.

### FR-06: Project monitoring
- Define milestones with owners, due dates, evidence requirements, and status.
- Collect physical-progress updates.
- Collect financial reports with distinct categories.
- Allow reviewers to accept, return, or flag updates.
- Maintain an evidence trail and version history.
- Provide delay and missing-update alerts.

### FR-07: Impact reporting
- Define output and outcome indicators for each project.
- Record baseline, target, actual, measurement period, method, and source.
- Avoid unsupported claims of attribution.
- Distinguish direct beneficiaries, indirect reach, and estimated reach.
- Store methodology and reporting period.

### FR-08: Document management
- Store DPRs, estimates, approvals, MoUs, progress reports, photographs, and completion documents.
- Apply role-based access and download controls.
- Store file type, upload date, uploader, version, and document status.
- Scan uploads for malware in production.
- Do not expose restricted files through public URLs.

### FR-09: Dashboards and reports
- Display counts and sums with clear definitions and reporting dates.
- Provide sector-wise, block-wise, department-wise, organization-wise, and status-wise views.
- Allow export to PDF and spreadsheet.
- Show data freshness and incomplete reporting warnings.
- Prevent double-counting across funding sources.

### FR-10: Notifications
- Notify users about submission, review, return, decision, milestone due dates, and missing reports.
- Provide email notifications in the MVP; other channels require approval and templates.
- Avoid placing sensitive project or beneficiary details in notification text.

### FR-11: Audit and administration
- Log authentication events, privileged actions, record changes, status decisions, file access where required, exports, and configuration changes.
- Record actor, timestamp, action, target, before/after values where appropriate, and reason.
- Support access revocation and user deactivation.
- Provide audit exports to authorized reviewers.

## 5. Dashboard definitions

The dashboard must not combine unlike financial concepts.

| Metric | Definition |
|---|---|
| Projects listed | Projects approved for public listing within selected filters |
| Partner enquiries | Expressions of interest received; not funding commitments |
| Partnerships formalized | Projects with a reviewed agreement reference |
| Estimated project cost | Latest approved estimate for the project scope |
| CSR commitment | Amount documented by the company as committed under an approved arrangement |
| Funds released / transferred | Amount reported as transferred under the applicable arrangement; the platform does not initiate the transfer |
| Expenditure reported | Amount submitted by the implementing organization |
| Expenditure verified | Amount reviewed and verified by the designated authority / reviewer under the agreed process |
| Physical progress | Milestone or engineer/department-verified progress, according to defined methodology |
| Beneficiaries reached | Reported persons or households measured using a defined method and period |

## 6. MVP scope

### Must have
- Public project directory and project detail pages.
- Secure login for internal and partner users.
- Role-based permissions.
- Organization profiles and manual verification status.
- Project submission, review, and publication workflow.
- Partner-interest workflow.
- Milestones and progress update capture.
- Basic financial reporting fields.
- Block and sector filters.
- Audit logging.
- PDF/CSV export.
- Hindi/English-ready interface structure.

### Should have
- Map view using approved district geography.
- Document versioning.
- Email notifications.
- Project health dashboard.
- Public success stories.
- Basic data quality checks.

### Later
- Integration with state or national portals, subject to authorization.
- Advanced analytics and configurable impact frameworks.
- Mobile-first field reporting / offline workflows.
- GIS layers and geospatial analysis.
- Public APIs and single sign-on, subject to government standards.

### Out of scope for MVP
- Holding or transferring CSR funds.
- Payment gateway or escrow.
- Automatic CSR eligibility decisions.
- Automated approval of projects.
- Replacement of the national CSR Exchange Portal or state CSR portal.
- Combining CSR with DMFT or other funds.
- Publishing personal beneficiary records.
- Unverified AI-generated project recommendations or impact claims.

## 7. Non-functional requirements

- Security: secure session management, least privilege, MFA for privileged accounts where supported.
- Privacy: data minimization, purpose limitation, retention and deletion rules, restricted access to sensitive data.
- Auditability: reliable, append-only audit records for approvals and sensitive actions.
- Availability: target availability to be agreed with the hosting authority.
- Performance: project list and dashboard views should remain usable on ordinary mobile connections.
- Accessibility: keyboard navigation, semantic structure, contrast, readable typography, and accessible form errors.
- Localization: Hindi and English content support; translations reviewed by a qualified human.
- Maintainability: typed APIs, database migrations, automated tests, structured logs, documented deployment.
- Resilience: scheduled backups, restore testing, monitoring, and incident response.
- Interoperability: documented data export and standards-based APIs where approved.

## 8. Acceptance criteria for pilot

The pilot can be considered ready for controlled use when:
- A department can submit a project and track its status.
- A reviewer can return a proposal with reasons and record a decision.
- A public visitor can only see approved-for-publication project fields.
- A partner can express interest without being represented as committed funding.
- An authorized user can record and review a milestone update.
- The system can export a dated report with clearly defined financial metrics.
- Every project status change has an actor and timestamp.
- Restricted documents cannot be accessed by unauthorized users.
- Demo records are visibly labelled and cannot be mistaken for verified district projects.
- A backup and restore test and a basic security review have been completed.