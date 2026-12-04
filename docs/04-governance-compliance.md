# Governance, Legal Guardrails, and Data Protection

**Status:** Working checklist for review by the district administration and qualified legal / IT stakeholders. This document is not legal advice.

## 1. Institutional alignment

The Jharkhand CSR Policy, 2020, published in the Jharkhand Gazette on 11 February 2021, is the primary state-policy reference identified during concept preparation. It describes the Jharkhand CSR Authority, district-level coordination and review arrangements, project listings, and development of a web portal.

Before adopting any workflow, the DC Office should confirm:
- Whether the policy has been amended, superseded, or supplemented.
- The current constitution and operating status of the state CSR authority and district-level committee.
- The latest government orders, notifications, and operational guidelines.
- Which body can review, recommend, approve, or publish each project category.
- Whether any existing state portal is operational and how district records should be entered there.
- The authority responsible for hosting, system ownership, support, and data governance.

The application must encode only powers and procedures confirmed by the competent authority.

## 2. CSR law and corporate independence

The platform must be consistent with Section 135 of the Companies Act, 2013, Schedule VII, and the Companies (CSR Policy) Rules, 2014, as amended.

Key design guardrails:
- Corporate boards and their CSR governance structures retain responsibility for their CSR decisions and statutory compliance.
- The district platform can facilitate discovery, coordination, documentation, and monitoring; it must not represent that the DC Office can compel a company to allocate CSR funds.
- A project listed on the portal is not automatically eligible for every company's CSR programme.
- A company's expression of interest is not a financial commitment.
- A district review or listing is not a substitute for corporate legal, financial, technical, or implementing-agency due diligence.
- Verify implementing-agency eligibility and applicable registration requirements under current rules; do not rely on self-declaration alone.
- Map activities to Schedule VII only after qualified review.
- Record the legal basis and approval reference for every formal project/partnership status.

## 3. State and national platform coordination

The district portal should complement:
- The Jharkhand CSR policy and any state CSR portal or authority workflow.
- The National CSR Exchange Portal.
- MCA corporate CSR filings and other official records.

Do not scrape, duplicate, or claim to integrate with another system unless permitted. Integration must be based on published APIs, an official agreement, or written authorization. Until then, provide downloadable records and manual coordination procedures.

## 4. Separate CSR and DMFT

CSR and District Mineral Foundation Trust (DMFT) funding have distinct legal bases, governance, eligibility, approvals, accounting, and reporting. The portal should:
- Maintain separate project funding-source records.
- Keep separate approval references and financial reports.
- Never aggregate CSR and DMFT amounts into one CSR total.
- Prevent duplicate funding claims for the same cost component.
- Record convergence transparently where permitted.
- Avoid recreating functionality already commissioned under a separate DMFT monitoring project.

Ramgarh's official website published an RFP for development and maintenance of a DMFT Work Monitoring Portal in October 2026. The CSR proposal should be reviewed against that initiative to avoid duplication. Any future interoperability should be decided by the district and relevant system owners.

## 5. Proposed governance roles

| Role | Responsibility |
|---|---|
| District administration / competent authority | Overall direction and decisions within applicable delegated powers |
| District nodal officer | Operational coordination, user onboarding, follow-up, and reporting |
| Line department | Need identification, technical scrutiny, site and scheme checks, progress validation |
| Finance / accounts reviewer | Review financial documents within assigned mandate |
| Corporate CSR team | Own CSR due diligence, corporate approvals, commitment, and compliance |
| Implementing agency | Execute agreed work and submit required updates and evidence |
| System owner / IT administrator | Security, uptime, access configuration, backup, and maintenance |
| Auditor / authorized reviewer | Review records, controls, evidence, and audit trail |

A RACI matrix and approval thresholds must be finalized with the district administration.

## 6. Project verification checklist

Before publication, collect and review as applicable:
- Responsible department and named officer.
- Need statement and supporting assessment.
- Location and site readiness.
- Land / ownership / permissions where relevant.
- Beneficiary definition and estimation method.
- Technical scope, drawings, and detailed project report.
- Itemized cost estimate and estimate source/date.
- Implementation schedule and procurement approach.
- Operation and maintenance plan.
- Convergence with existing government schemes.
- Other funding sources and duplicate-funding check.
- Output and outcome indicators.
- Required statutory, environmental, safety, and accessibility clearances.
- Approval decision and order/reference number.

The precise checklist will vary by sector and project type.

## 7. Organization and implementing-agency verification

Maintain:
- Organization legal name and type.
- Registration / incorporation identifiers.
- CIN for companies where applicable.
- CSR Registration Number (CRN) for implementing agencies where applicable under current rules.
- Registered address and official website.
- Authorized signatory / contact verification.
- Relevant experience and capacity documents.
- Conflict-of-interest declaration where required.
- Verification source, date, reviewer, and status.
- Expiry / revalidation date for time-sensitive records.

A portal badge should state what was checked and when. It must not imply a blanket guarantee of competence or legal compliance.

## 8. Financial transparency

Use distinct fields and labels for:
- Estimated project cost.
- Approved project cost.
- CSR commitment documented by the corporate.
- Funds transferred / released as reported.
- Expenditure reported by the implementing agency.
- Expenditure verified under the agreed process.
- Other scheme contribution.
- Balance / variance and reporting period.

Every financial number needs a source, date, currency, reporting period, and status. Do not show a sum as "CSR funds received by the district" unless that exact legal and financial meaning is established and supported.

The portal should not receive, hold, pool, transfer, or disburse CSR funds in the MVP.

## 9. Privacy and personal data

- Collect only data needed for a defined administrative purpose.
- Avoid person-level beneficiary records in the public portal.
- Do not collect Aadhaar, bank account numbers, patient information, personal phone numbers, or other sensitive personal data unless there is a lawful, approved, strictly necessary process.
- Prefer aggregate beneficiary counts and anonymized reports.
- Restrict internal notes and verification documents by role.
- Set retention, archival, correction, and deletion rules.
- Provide privacy notice and contact for correction / grievance.
- Conduct a data-protection review before production.

## 10. Security and audit

- Enforce least-privilege access.
- Use MFA for privileged accounts where supported.
- Encrypt network traffic and stored files.
- Secure file upload and private document access.
- Maintain audit logs for approval, publication, financial verification, user access changes, exports, and document actions.
- Review administrator access periodically.
- Conduct vulnerability assessment and penetration testing before production.
- Define incident reporting, backup, recovery, and breach response.

## 11. Public disclosure policy

Public records may include:
- Project title and public summary.
- Sector and generalized location.
- Approved project status.
- Publicly releasable budget/commitment summaries with precise definitions.
- Milestone status and verified progress summaries.
- Aggregate beneficiary reach and outcome indicators.
- Publicly approved success stories.

Do not disclose:
- Personal or household-level beneficiary data.
- Confidential corporate information.
- Internal deliberations or privileged notes.
- Sensitive infrastructure or site details.
- Unapproved project proposals.
- Restricted contracts or documents.

## 12. Required sign-offs before production

- District administrative approval of project and operating model.
- State-policy and legal review.
- Finance and audit review of financial definitions.
- Departmental approval workflow.
- Data owner and data sharing approval.
- Hosting and cybersecurity approval.
- Accessibility and language review.
- Procurement and maintenance agreement.
- User training and support process.

## 13. Legal disclaimer

This document is a technical and administrative planning aid. It does not establish a government committee, confer statutory authority, approve a CSR project, certify an implementing agency, or create a funding commitment. All decisions remain subject to applicable law, policy, notifications, delegated powers, and written approvals.