# Ramgarh CSR Connect

**District CSR Partnership, Project Discovery & Impact Monitoring Portal**

> One District. One Platform. Collaborative Development. Measurable Impact.

Ramgarh CSR Connect is a proposed district-level digital coordination platform for the Office of the Deputy Commissioner, Ramgarh, Jharkhand. It is intended to help government departments publish verified development requirements, help companies and eligible implementing agencies discover potential CSR partnerships, and help the district administration monitor project implementation and outcomes.

**Project status:** Concept and planning repository. This repository does not represent an approved Government of Jharkhand or Ramgarh district system. No government endorsement, project approval, funding commitment, or production deployment is implied.

## Why this project

Ramgarh has a significant industrial and mining ecosystem as well as development priorities across education, healthcare, nutrition, drinking water, livelihoods, environment, and community infrastructure. A structured project bank and monitoring workflow could make it easier to connect verified local needs with suitable CSR partners.

The Jharkhand CSR Policy, 2020, published in the Jharkhand Gazette on 11 February 2021, already envisages a state-level CSR portal, project listings, a shelf of projects, corporate registration and proposal formats, MoUs, and coordination/monitoring arrangements. The proposed district portal should therefore be designed as a district coordination and implementation layer aligned with the state framework—not as a competing state platform.

## What the platform is intended to provide

| Interface | Intended users | Main capabilities |
|---|---|---|
| Public portal | Residents, civil society, public visitors | Explore published projects, locations, sectors, progress summaries, and impact stories |
| Corporate / partner workspace | Companies, CSR teams, eligible implementing agencies | Discover projects, review documents, express interest, and submit implementation updates |
| District administration workspace | DC Office, nodal officers, departmental coordinators | Verify requirements, manage workflows, coordinate partners, review progress, and generate reports |

## Core modules

- District project bank with documented requirements and estimated budgets.
- Corporate and implementing-agency directory with due-diligence status.
- Departmental project submission and verification workflow.
- Project discovery and partner-interest management.
- Geo-tagging by block, panchayat, and village where appropriate.
- Milestone, physical-progress, and financial-progress reporting.
- Impact indicators and beneficiary reporting.
- Document repository for DPRs, approvals, MoUs, and reports.
- Role-based access, audit trail, and downloadable reports.

## District coverage

The intended district geography covers the six administrative blocks listed on the district's official website: Ramgarh, Patratu, Gola, Mandu, Chitarpur, and Dulmi. Block, panchayat, and village master data must be validated with the district administration before production use.

## Documentation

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

## Proposed technology direction

The following is a starting recommendation, not a final procurement decision:

- Frontend: Next.js / React with a responsive, accessible design system.
- Backend: NestJS or FastAPI, selected after requirements and hosting constraints are confirmed.
- Database: PostgreSQL; evaluate PostGIS for project and administrative-boundary mapping.
- File storage: approved object storage with access controls and retention policies.
- Authentication: secure role-based access with stronger controls for administrators.
- Reporting: server-generated PDF and spreadsheet exports.
- Hosting: only on an environment approved by the competent government authority and after security review.

A modular monolith is likely sufficient for the first pilot. Avoid premature microservices.

## Important boundaries

1. The portal facilitates discovery and coordination; it does not compel any company to allocate CSR funds.
2. A company remains responsible for its own CSR eligibility assessment, approvals, due diligence, and statutory compliance.
3. The portal should not receive or hold CSR money in its MVP. Actual fund transfers must follow approved legal and financial arrangements.
4. CSR and DMFT records, budgets, approvals, and reporting must remain separate.
5. Project records must be verified by the appropriate department and competent authority before being shown as approved or funding-ready.
6. National and state platforms should be complemented, not duplicated. Any integration requires authorization and technical feasibility assessment.

## Current context for discussion

A parliamentary annexure dated 4 August 2026 reports district-wise CSR expenditure in Jharkhand and lists Ramgarh at ₹25.77 crore for FY 2024–25, compared with ₹0.65 crore for FY 2023–24. These are historical reported expenditure figures, not funds available to the district administration or a guaranteed pipeline for future projects. Reconfirm the official source and figures before using them in a formal presentation.

Ramgarh's official website also published a separate RFP for a DMFT Work Monitoring Portal in October 2026. That system has a distinct funding and governance purpose. The CSR proposal should avoid duplicate work-monitoring functionality and explore integration only where formally approved.

## Suggested first milestone

Build a demonstrable MVP with:
- A public project directory and block/sector filters.
- A project detail page with clearly marked verification status.
- A partner-interest form.
- A restricted administration workspace for project verification and workflow management.
- Basic milestone and impact reporting.
- Synthetic demonstration records clearly labelled as samples.

## Repository principles

- Keep all sample records visibly marked as illustrative.
- Do not commit personal, beneficiary, confidential, or unpublished government data.
- Do not use government logos, seals, or official branding without written permission.
- Record the source and verification date for every public statistic.
- Keep a human approval step before any project is published as verified or approved.

## License and use

No license has been selected in this concept stage. Do not assume this repository grants permission to deploy the platform on behalf of a government authority. Select an appropriate license and deployment model only after the project owner and intended governance arrangement are confirmed.

---

**Proposed for discussion with:** Office of the Deputy Commissioner, Ramgarh, Jharkhand.