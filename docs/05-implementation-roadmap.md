# Implementation Roadmap

**Proposed planning horizon:** 10 weeks for a controlled MVP pilot, subject to stakeholder availability, approvals, data readiness, hosting, and security requirements.

## 1. Delivery approach

Build a narrow, demonstrable pilot first. Validate the workflow with the DC Office and selected departments before expanding district coverage or adding advanced integrations.

## 2. Ten-week plan

| Period | Workstream | Deliverables | Exit criteria |
|---|---|---|---|
| Weeks 1–2 | Discovery and governance | Stakeholder map, approved workflow draft, data template, policy review checklist, pilot department shortlist | Nodal contact and workflow owners identified; scope agreed |
| Weeks 3–4 | UX and foundation | Information architecture, design system, database schema, authentication, RBAC, audit foundation | Core screens reviewed; access model tested |
| Weeks 5–6 | Project registry | Department submission, review workflow, project bank, project detail pages, document access | End-to-end project submission and verification works |
| Weeks 7–8 | Partner and monitoring | Corporate profiles, partner-interest workflow, milestones, progress updates, financial categories, reporting | Partner enquiry and project monitoring work in staging |
| Week 9 | Testing and readiness | Accessibility checks, security review, backup/restore test, data-quality review, user guide | Critical issues resolved; pilot sign-off checklist complete |
| Week 10 | Controlled pilot | Pilot onboarding, training, demo, feedback log, revised release plan | Selected users can complete agreed pilot journeys |

This is a planning estimate, not a delivery guarantee. A government procurement or hosting process may materially change the timeline.

## 3. Phase 0: Before development

### Stakeholder discovery
- Office of the Deputy Commissioner.
- District CSR nodal / coordination stakeholders.
- Department of Industries / state CSR authority representatives as appropriate.
- District planning / development and finance stakeholders.
- Pilot line departments.
- Potential corporate CSR teams.
- Eligible implementing agencies.
- District IT / NIC / hosting / security stakeholders.

### Discovery questions
1. What state-level CSR portal exists today and what district workflows does it already support?
2. Which district committee or authority is currently responsible for project review?
3. Which types of proposals can be listed and at what approval stage?
4. Who owns and updates project data?
5. What information may be public?
6. Which existing databases or portals must be integrated or left separate?
7. What hosting and cybersecurity standards apply?
8. Which project sectors and departments are suitable for the pilot?

## 4. Pilot scope

Recommended pilot:
- Two or three participating departments.
- A small, representative set of verified project proposals.
- Public project directory.
- One administrative proposal and review workflow.
- One corporate partner-interest workflow.
- Basic milestone and financial reporting.
- A limited map using approved geography.

Do not choose pilot projects solely because they are easy to enter. Select them based on departmental readiness, clear ownership, documentation quality, and meaningful potential outcomes.

## 5. Suggested pilot departments

Final selection must be made by the district administration. Possible departments for discussion include:
- Education.
- Health.
- Drinking water and sanitation.
- Rural development.
- Women and child development / nutrition.
- Skill development.
- Forest / environment.
- Sports and youth affairs.

## 6. Delivery workstreams

### Product and design
- Stakeholder interviews.
- Process mapping.
- Content design in Hindi and English.
- Accessible design system.
- Low-bandwidth mobile testing.

### Engineering
- Authentication and organization accounts.
- Role and permission model.
- Project submission and review.
- Public project pages.
- Partner interest.
- Milestone updates.
- Financial and impact reporting.
- Audit trail and exports.

### Data operations
- Official department and geography master data.
- Project template and required fields.
- Verification of each initial record.
- Data freshness and owner assignment.
- Safe demo dataset.

### Governance and security
- Approval and publication responsibilities.
- Legal review.
- Hosting and security approvals.
- Data classification.
- Backup, incident, and support procedures.

### Training and adoption
- Nodal officer training.
- Department submitter and reviewer training.
- Partner onboarding guide.
- Public help content.
- Feedback and issue escalation.

## 7. Pilot success measures

Baseline and targets should be set after discovery. Suggested indicators:

| Indicator | How to measure |
|---|---|
| Department onboarding | Number of participating departments with active coordinators |
| Project completeness | Share of submitted projects meeting required-field checklist |
| Review turnaround | Median time from submission to first review decision |
| Project visibility | Number of verified projects published with public-safe information |
| Partner engagement | Number of qualified partner enquiries and follow-up meetings |
| Monitoring freshness | Share of active projects with an update in the expected reporting window |
| Evidence completeness | Share of progress updates with required supporting evidence |
| Data quality | Number of duplicate, stale, or returned records |
| User adoption | Active departmental and partner users during pilot |
| Public transparency | Availability of current, dated public project summaries and reports |

The portal should not set "CSR amount raised" as its only success metric. Project quality, additionality, implementation, outcomes, and reporting quality also matter.

## 8. Release gates

### Gate A — Discovery sign-off
- Policy and authority model reviewed.
- Project workflow agreed.
- Data owners identified.
- Pilot scope selected.

### Gate B — Staging sign-off
- Core journeys demonstrated.
- Roles and permissions tested.
- Audit logging verified.
- Test data clearly labelled.

### Gate C — Pilot approval
- Security and hosting review complete.
- Privacy notice and data rules approved.
- User training completed.
- Support and issue management defined.
- Written approval to use real project data obtained.

### Gate D — Expansion decision
- Pilot findings documented.
- Defects and process gaps addressed.
- Ongoing ownership and funding for maintenance clarified.
- State integration path reviewed.

## 9. Indicative team

The actual team depends on procurement and delivery model. A lean build may require:
- Product / project lead.
- UI/UX designer.
- Frontend engineer.
- Backend engineer.
- QA / security reviewer.
- District nodal officer and departmental subject-matter reviewers.
- GIS/data support as required.

Government users are process owners and approvers; they should not be treated as substitute software testers only.

## 10. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Existing state platform duplicates features | Complete a system and workflow assessment first |
| Unclear approval authority | Obtain written process sign-off before encoding workflow |
| Low-quality project data | Mandatory templates, departmental owner, validation checks |
| Corporate interest does not convert to support | Track interest separately from commitment and partnership |
| Duplicate funding | Capture scheme convergence and funding components |
| Delayed updates | Named project owner, reminders, escalation dashboard |
| Sensitive information exposed | Public/internal/restricted classification and publication review |
| Unapproved hosting | Obtain IT and cybersecurity approval before production |
| Platform has no long-term owner | Define operational budget, support, and maintenance before rollout |
| Confusion with DMFT | Separate funding source, workflows, accounting, and reports |

## 11. After-pilot roadmap

Potential subsequent releases:
- All-six-block expansion.
- Richer GIS and approved boundary layers.
- Advanced impact assessment.
- State / national portal integration where authorized.
- Mobile-friendly field reporting and offline capture.
- Additional language support.
- Public annual CSR impact report.
- Open data export for non-sensitive approved fields.