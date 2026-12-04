# Proposed Data Dictionary

**Status:** Conceptual schema for discussion. Field names and retention rules must be finalized with the data owner.

## 1. Organization

| Field | Type | Notes |
|---|---|---|
| id | UUID | Internal immutable identifier |
| legal_name | String | Name as per official records |
| display_name | String | Public-facing name, if approved |
| organization_type | Enum | Corporate, PSU, foundation, NGO, other |
| cin | String, nullable | Applicable company identifier |
| crn | String, nullable | CSR Registration Number where applicable under current rules |
| registration_reference | String, nullable | Other registration identifier |
| registered_address | Text, restricted | Not necessarily public |
| website | URL, nullable | Public website |
| verification_status | Enum | Pending, in_review, verified, rejected, expired |
| verification_source | Text | Source checked |
| verified_at | DateTime, nullable | Date of verification |
| verified_by | User ID, nullable | Reviewer |

## 2. Department

| Field | Type | Notes |
|---|---|---|
| id | UUID | Internal identifier |
| official_code | String, nullable | Official code if available |
| name | String | Official department name |
| nodal_contact_user_id | UUID, nullable | Named system contact |
| active | Boolean | Current status |

## 3. AdministrativeUnit

| Field | Type | Notes |
|---|---|---|
| id | UUID | Internal identifier |
| unit_type | Enum | District, block, panchayat, village |
| official_code | String, nullable | Official master-data identifier |
| name | String | Official name |
| parent_id | UUID, nullable | Parent administrative unit |
| geometry_reference | String, nullable | Reference to approved GIS geometry |
| effective_from | Date, nullable | Boundary/name validity |
| effective_to | Date, nullable | Boundary/name validity |

## 4. ProjectRequirement

| Field | Type | Notes |
|---|---|---|
| id | UUID | Internal identifier |
| reference_number | String | Human-readable unique reference |
| title | String | Project title |
| need_statement | Text | Problem or gap |
| objectives | Text | Intended objectives |
| sector | Enum / reference | Approved sector taxonomy |
| department_id | UUID | Responsible department |
| owner_user_id | UUID | Named project owner |
| administrative_unit_id | UUID | Approved geography reference |
| location_description | Text | Public-safe / internal location description |
| coordinates | Point, nullable | Restricted if site sensitivity requires |
| beneficiary_definition | Text | Target group definition |
| beneficiary_estimate | Integer, nullable | Estimation method required |
| estimated_cost | Decimal | Currency and estimate date required |
| estimated_duration_months | Integer | Expected duration |
| readiness_status | Enum | Draft, concept, DPR_ready, site_ready, review_needed |
| scheme_convergence | JSON / relation | Other schemes and funding sources |
| approval_reference | String, nullable | Official order / approval reference |
| publication_status | Enum | Internal, approved_for_listing, published, unpublished |
| created_at / updated_at | DateTime | Lifecycle timestamps |

## 5. ProposalReview

| Field | Type | Notes |
|---|---|---|
| id | UUID | Internal identifier |
| project_id | UUID | Project under review |
| review_level | String | Department / nodal / competent authority |
| reviewer_user_id | UUID | Reviewer |
| decision | Enum | Pending, recommend, return, approve, reject |
| comments | Text | Reason and required action |
| decision_reference | String, nullable | Formal decision reference |
| decided_at | DateTime, nullable | Decision time |

## 6. PartnerInterest

| Field | Type | Notes |
|---|---|---|
| id | UUID | Internal identifier |
| project_id | UUID | Published project |
| organization_id | UUID | Interested organization |
| contact_user_id | UUID | Authorized contact |
| expression_date | DateTime | Date of enquiry |
| interest_scope | Text | What the organization wants to discuss |
| status | Enum | New, acknowledged, meeting, due_diligence, closed |
| assigned_user_id | UUID, nullable | District follow-up owner |
| next_action_due | Date, nullable | Follow-up date |

An interest record is not a commitment, sanction, or transfer of funds.

## 7. Partnership

| Field | Type | Notes |
|---|---|---|
| id | UUID | Internal identifier |
| project_id | UUID | Linked project |
| agreement_reference | String | Document / agreement reference |
| effective_date | Date | Start date |
| end_date | Date, nullable | End date |
| partners | Relation | One or more organization records |
| responsibilities | Text | Parties' responsibilities |
| reporting_schedule | String | Agreed reporting frequency |
| status | Enum | Draft, active, completed, terminated |
| approved_by | User ID, nullable | District-side reviewer as applicable |

## 8. Milestone

| Field | Type | Notes |
|---|---|---|
| id | UUID | Internal identifier |
| project_id | UUID | Parent project |
| title | String | Milestone |
| deliverable | Text | Expected evidence |
| owner_organization_id | UUID, nullable | Responsible organization |
| due_date | Date | Target date |
| status | Enum | Not_started, in_progress, at_risk, delayed, completed |
| completed_at | DateTime, nullable | Completion date |

## 9. ProgressUpdate

| Field | Type | Notes |
|---|---|---|
| id | UUID | Internal identifier |
| project_id | UUID | Parent project |
| milestone_id | UUID, nullable | Related milestone |
| reporting_period_start | Date | Period start |
| reporting_period_end | Date | Period end |
| narrative | Text | Progress narrative |
| physical_progress_value | Decimal, nullable | Only with defined metric |
| physical_progress_unit | String, nullable | e.g. facilities completed |
| status | Enum | Submitted, accepted, returned, flagged |
| submitted_by | UUID | Submitter |
| reviewed_by | UUID, nullable | Reviewer |
| reviewed_at | DateTime, nullable | Review date |

## 10. FinancialReport

| Field | Type | Notes |
|---|---|---|
| id | UUID | Internal identifier |
| project_id | UUID | Parent project |
| organization_id | UUID | Reporting organization |
| period_start / period_end | Date | Reporting period |
| approved_estimate | Decimal, nullable | Approved project estimate |
| csr_commitment | Decimal, nullable | Corporate commitment documented |
| funds_released | Decimal, nullable | Reported funds transferred/released |
| expenditure_reported | Decimal, nullable | Submitted expenditure |
| expenditure_verified | Decimal, nullable | Verified amount |
| other_scheme_funding | Decimal, nullable | Kept separate from CSR |
| currency | String | Default INR; explicit currency |
| source_document_id | UUID, nullable | Supporting document |
| status | Enum | Submitted, accepted, returned, verified |
| reviewed_by / reviewed_at | UUID / DateTime | Verification metadata |

## 11. ImpactIndicator and ImpactObservation

Indicator fields:
- id, project_id, name, definition, unit, baseline, target, methodology, frequency, disaggregation, source, owner.

Observation fields:
- id, indicator_id, reporting_period, actual_value, measurement_method, evidence_document_id, reported_by, reviewed_by, review_status.

Do not report beneficiary numbers without a definition and method. Distinguish individuals, households, direct beneficiaries, indirect reach, and estimated reach.

## 12. Document

| Field | Type | Notes |
|---|---|---|
| id | UUID | Internal identifier |
| entity_type / entity_id | String / UUID | Linked entity |
| document_type | Enum | DPR, estimate, approval, MoU, report, photograph, completion, other |
| storage_key | String | Private storage reference, never public raw path |
| file_name | String | Original filename |
| mime_type | String | Validated MIME type |
| checksum | String | Integrity check |
| classification | Enum | Public, internal, confidential, restricted |
| version | Integer | Version number |
| uploaded_by | UUID | Uploader |
| uploaded_at | DateTime | Upload time |

## 13. AuditEvent

Required fields:
- id.
- actor_user_id.
- action.
- entity_type and entity_id.
- timestamp.
- request / correlation identifier.
- before and after values where appropriate.
- reason / approval reference for sensitive changes.
- source IP or device metadata only where lawful and approved.

Audit events should be append-only for ordinary application users. Apply a suitable retention policy.

## 14. Data modelling rules

- Use immutable internal IDs and human-readable references separately.
- Use decimal types for currency; never floating-point arithmetic for financial values.
- Store money with currency, period, and status.
- Store timestamps in UTC and render in the user's local timezone.
- Version project estimates, agreements, and major scope changes.
- Maintain public-safe and restricted fields separately.
- Use foreign keys and constraints to avoid orphaned records.
- Do not infer an approval from a published or imported record without its official decision reference.
- Do not store bank or payment credentials.