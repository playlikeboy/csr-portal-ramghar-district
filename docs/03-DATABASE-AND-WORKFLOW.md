# Database Schema, RBAC Matrix & Workflow Rules

Source of truth:
- Schema: `src/server/db/schema.ts`
- RBAC: `src/server/rbac.ts`
- Workflow: `src/server/workflow.ts`

---

## 1. PostgreSQL Enums (`src/server/db/schema.ts`)

- `role`: `PUBLIC`, `CORPORATE_USER`, `IMPLEMENTING_AGENCY_USER`, `DEPARTMENT_SUBMITTER`, `DEPARTMENT_REVIEWER`, `DISTRICT_CSR_NODAL_OFFICER`, `COMPETENT_AUTHORITY`, `SYSTEM_ADMIN`, `AUDITOR_READ_ONLY`
- `project_status`: `DRAFT`, `SUBMITTED`, `UNDER_REVIEW`, `CHANGES_REQUESTED`, `RECOMMENDED`, `APPROVED_FOR_LISTING`, `PUBLISHED`, `INTEREST_RECEIVED`, `PARTNERSHIP_IN_PROGRESS`, `PARTNERSHIP_FORMALIZED`, `IMPLEMENTATION`, `DELAYED`, `COMPLETED`, `CLOSED`, `REJECTED`, `ARCHIVED`
- `sector`: `EDUCATION`, `HEALTHCARE`, `NUTRITION`, `WATER_SANITATION`, `ENVIRONMENT`, `LIVELIHOODS`, `WOMEN_EMPOWERMENT`, `SPORTS`, `RURAL_DEVELOPMENT`
- `readiness_status`: `CONCEPT`, `DPR_IN_PREPARATION`, `DPR_READY`, `SITE_READY`, `REVIEW_NEEDED`
- `organization_kind`: `CORPORATE`, `IMPLEMENTING_AGENCY`
- `organization_type`: `CORPORATE`, `PSU`, `FOUNDATION`, `NGO`, `TRUST`, `SECTION_8_COMPANY`, `OTHER`
- `verification_status`: `PENDING`, `IN_REVIEW`, `VERIFIED`, `REJECTED`, `EXPIRED`
- `admin_unit_type`: `DISTRICT`, `BLOCK`, `PANCHAYAT`, `VILLAGE`
- `review_level`: `DEPARTMENT`, `NODAL`, `COMPETENT_AUTHORITY`
- `review_decision`: `PENDING`, `RECOMMEND`, `RETURN`, `APPROVE`, `REJECT`, `COMMENT`
- `interest_status`: `NEW`, `ACKNOWLEDGED`, `MEETING_SCHEDULED`, `DUE_DILIGENCE`, `CONVERTED`, `CLOSED`
- `partnership_status`: `DRAFT`, `ACTIVE`, `COMPLETED`, `TERMINATED`
- `milestone_status`: `NOT_STARTED`, `IN_PROGRESS`, `AT_RISK`, `DELAYED`, `COMPLETED`
- `update_status`: `SUBMITTED`, `ACCEPTED`, `RETURNED`, `FLAGGED`
- `financial_status`: `SUBMITTED`, `ACCEPTED`, `RETURNED`, `VERIFIED`
- `document_classification`: `PUBLIC`, `INTERNAL`, `RESTRICTED`
- `document_type`: `DPR`, `TECHNICAL_ESTIMATE`, `APPROVAL_ORDER`, `MOU`, `PROGRESS_EVIDENCE`, `PHOTOGRAPH`, `FINANCIAL_STATEMENT`, `REGISTRATION_CERTIFICATE`, `IMPACT_REPORT`, `OTHER`
- `email_status`: `NOT_APPLICABLE`, `NOT_CONFIGURED`, `QUEUED`, `SENT`, `FAILED`

---

## 2. Database Tables

### Auth & RBAC
- `user`: Better Auth user + `role`, `designation`, `phone`, `isActive`, `departmentId`, `organizationId`, `hasSeenGuide`, `lastLoginAt`
- `session`, `account`, `verification`, `rate_limit`: Better Auth core tables
- `role_definition`, `permission`, `role_permission`: Seeded RBAC mirror tables for auditability

### Master Data & Organizations
- `department`: `officialCode`, `name`, `shortName`, `description`, `nodalContactUserId`, `active`
- `administrative_unit`: `unitType`, `officialCode`, `name`, `nameHi`, `parentId`, `centroidLat`, `centroidLng`, `isVerified`, `source`, `effectiveFrom`, `effectiveTo`
- `organization`: `kind`, `organizationType`, `legalName`, `displayName`, `cin`, `crn`, `registrationReference`, `pan`, `registeredAddress`, `website`, `csrContactName/Email/Phone`, `sectorsOfInterest[]`, `blockPreferences[]`, `annualCsrProgramme`, `experienceSummary`, `pastProjects`, `yearEstablished`, `verificationStatus`, `verificationSource`, `verificationNotes`, `verifiedAt`, `verifiedBy`, `isDemo`, `deletedAt`
- `organization_member`: `(organizationId, userId)` unique, `memberRole`, `isAuthorizedContact`

### Projects & Governance
- `project`: `referenceNumber`, `slug`, `title`, `sector`, `subsector`, `departmentId`, `ownerUserId`, `reviewerUserId`, `needStatement`, `objectives`, `proposedIntervention`, `description`, `district`, `blockId`, `panchayat`, `village`, `locationDescription`, `latitude`, `longitude`, `isLocationSensitive`, `targetBeneficiaries`, `beneficiaryDefinition`, `beneficiaryMethodology`, `estimatedBudget`, `approvedBudget`, `estimateDate`, `durationMonths`, `startDate`, `expectedCompletionDate`, `readinessStatus`, `expectedOutputs`, `expectedOutcomes`, `environmentalConsiderations`, `operationMaintenancePlan`, `schemeConvergence`, `status`, `approvalReference`, `approvedAt`, `approvedBy`, `publishedAt`, `coverImageUrl`, `isDemo`, `deletedAt`, `createdBy`
- `project_status_history`: immutable transition log (`fromStatus`, `toStatus`, `actorUserId`, `actorRole`, `reason`, `reference`)
- `project_review`: formal review records (`reviewLevel`, `reviewerUserId`, `decision`, `comments`, `isInternal`, `decisionReference`)
- `project_bookmark`: `(userId, projectId)` saved projects for partners
- `document`: `projectId`, `organizationId`, `documentType`, `title`, `classification`, `storageKey`, `fileName`, `mimeType`, `sizeBytes`, `sha256`, `version`, `supersedesId`, `uploadedBy`, `isDemo`, `deletedAt`

### Engagement, Partnerships & Monitoring
- `partner_interest`: `projectId`, `organizationId`, `contactUserId`, `interestScope`, `proposedSupport`, `indicativeAmount`, `status`, `assignedUserId`, `nextAction`, `nextActionDue`
- `interest_activity`: `interestId`, `activityType` (`MEETING | CALL | NOTE | STATUS`), `occurredOn`, `participants`, `summary`, `nextAction`, `actorUserId`
- `partnership`: `projectId`, `interestId`, `agreementReference`, `effectiveDate`, `endDate`, `responsibilities`, `reportingSchedule`, `status`, `recordedBy`
- `partnership_party`: `(partnershipId, organizationId)`, `partyRole` (`CSR_FUNDER | IMPLEMENTING_AGENCY`)
- `milestone`: `projectId`, `title`, `deliverable`, `ownerOrganizationId`, `dueDate`, `status`, `progressPercent`, `completedAt`, `sortOrder`
- `progress_update`: `projectId`, `milestoneId`, `organizationId`, `periodStart`, `periodEnd`, `narrative`, `physicalProgressValue`, `physicalProgressUnit`, `milestoneProgressPercent`, `status`, `submittedBy`, `reviewedBy`, `reviewedAt`, `reviewComment`
- `financial_report`: `projectId`, `organizationId`, `periodStart`, `periodEnd`, `csrCommitment`, `fundsReleased`, `expenditureReported`, `expenditureVerified`, `otherSchemeFunding`, `otherSchemeName`, `currency`, `sourceDocumentId`, `status`, `submittedBy`, `reviewedBy`, `reviewedAt`, `reviewComment`
- `impact_indicator`: `projectId`, `name`, `definition`, `unit`, `baseline`, `target`, `methodology`, `frequency`, `disaggregation`, `source`
- `impact_observation`: `indicatorId`, `periodStart`, `periodEnd`, `actualValue`, `measurementMethod`, `evidenceDocumentId`, `evidenceSource`, `reportedBy`, `reviewedBy`, `reviewStatus`

### Platform
- `notification`: `userId`, `eventType`, `title`, `body`, `href`, `readAt`, `emailStatus`, `emailError`
- `audit_event`: `actorUserId`, `actorRole`, `action`, `targetType`, `targetId`, `summary`, `beforeData`, `afterData`, `ipAddress`, `userAgent`
- `contact_message`: `name`, `email`, `organization`, `subject`, `message`, `status`
- `system_setting`: `key`, `value` (jsonb), `description`, `updatedBy`, `updatedAt`

---

## 3. Workflow Transitions & Guards (`src/server/workflow.ts`)

| Key | From | To | Permission | Guards / Requirements |
|---|---|---|---|---|
| `submit` | `DRAFT` | `SUBMITTED` | `project.submit` | Same department |
| `resubmit` | `CHANGES_REQUESTED` | `SUBMITTED` | `project.submit` | Same department, reason required |
| `start_review` | `SUBMITTED` | `UNDER_REVIEW` | `project.review_department` | Same department |
| `request_changes` | `SUBMITTED`, `UNDER_REVIEW`, `RECOMMENDED` | `CHANGES_REQUESTED` | `project.comment_internal` | Same dept if `DEPARTMENT_*`; reason required |
| `recommend` | `UNDER_REVIEW` | `RECOMMENDED` | `project.review_nodal` | Reason required; `hasDepartmentRecommendation === true` |
| `approve_for_listing` | `RECOMMENDED` | `APPROVED_FOR_LISTING` | `project.decide` | Only `DISTRICT_CSR_NODAL_OFFICER`; reason + formal reference required |
| `reject` | `SUBMITTED`, `UNDER_REVIEW`, `RECOMMENDED` | `REJECTED` | `project.decide` | Only `DISTRICT_CSR_NODAL_OFFICER`; reason + formal reference required |
| `publish` | `APPROVED_FOR_LISTING` | `PUBLISHED` | `project.publish` | — |
| `unpublish` | `PUBLISHED`, `INTEREST_RECEIVED` | `APPROVED_FOR_LISTING` | `project.publish` | Reason required |
| `mark_interest_received` | `PUBLISHED` | `INTEREST_RECEIVED` | `interest.manage` | — |
| `start_partnership` | `PUBLISHED`, `INTEREST_RECEIVED` | `PARTNERSHIP_IN_PROGRESS` | `partnership.manage` | — |
| `formalize_partnership` | `PARTNERSHIP_IN_PROGRESS` | `PARTNERSHIP_FORMALIZED` | `partnership.manage` | Formal reference + `hasFormalPartnership === true` |
| `start_implementation` | `PARTNERSHIP_FORMALIZED` | `IMPLEMENTATION` | `project.manage_lifecycle` | `hasMilestones === true` |
| `mark_delayed` | `IMPLEMENTATION` | `DELAYED` | `project.manage_lifecycle` | Reason required |
| `resume` | `DELAYED` | `IMPLEMENTATION` | `project.manage_lifecycle` | Reason required |
| `complete` | `IMPLEMENTATION`, `DELAYED` | `COMPLETED` | `project.manage_lifecycle` | Reason required |
| `close` | `COMPLETED` | `CLOSED` | `project.manage_lifecycle` | Reason required |
| `archive` | `DRAFT`, `REJECTED`, `CLOSED`, `CHANGES_REQUESTED` | `ARCHIVED` | `project.archive` | Reason required |

Publicly visible statuses (`PUBLIC_STATUSES`): `PUBLISHED`, `INTEREST_RECEIVED`, `PARTNERSHIP_IN_PROGRESS`, `PARTNERSHIP_FORMALIZED`, `IMPLEMENTATION`, `DELAYED`, `COMPLETED`, `CLOSED`.
