# Operations runbook

Procedures for the District CSR Cell and the technical team. Every procedure below leaves an entry in the audit trail.

## 1. Onboard a district or department user

1. The requesting officer sends a written request (name, designation, office email, department, role).
2. The **system administrator** opens **Administration → Users → New user**, selects the role and, for department roles, the department.
3. The user receives a password-setup link by email (if email is configured), or the administrator shares a temporary password through an approved channel. Ask the user to change it at first sign-in (**My account → Change password**).
4. Record the request reference in the user's notes.

Roles: see `docs/handover/ARCHITECTURE.md` §6. Give the least privilege that does the job. The system administrator role carries no approval authority — do not use it for officers who take decisions.

## 2. Onboard a company or implementing agency

1. The organization registers at `/register`. Its status starts as **Verification pending**.
2. The nodal officer opens **Partners → Corporates** (or **Implementing agencies**), reviews the profile and uploaded documents, checks CIN / CRN against the MCA master data, and records the outcome, the source checked and the date.
3. Registering does not certify an agency. Only a recorded verification does.

## 3. Deactivate a user

When an officer is transferred or leaves, or a partner contact changes:

1. **Administration → Users →** select the user → **Deactivate**, with a reason.
2. Deactivation blocks new sign-ins immediately, and `getActor()` rejects existing sessions on the next request.
3. Reassign open items (review assignments, interest follow-ups) to another officer.

## 4. Correct data

- **Project content** (typo, wrong village): the department edits drafts or returned proposals. After approval, request changes through the nodal officer so the change is reviewed and recorded.
- **Wrong status**: never edit the database directly. Use the workflow actions (return, withdraw from directory, flag delayed). Each needs a reason, stored in the project history.
- **Wrong financial figure**: the district returns the report with a comment; the partner submits a corrected report. Verified figures are never overwritten silently.
- **Emergency SQL fix** (last resort): take a backup, get written approval, run the change in a transaction, and add a manual `audit_event` row describing it (actor, reason, before and after).

## 5. Incident response

| Step | Action |
|---|---|
| Detect | Error spike in Workers Observability, user report, or failed jobs in logs (`wrangler tail`). |
| Contain | Suspected account compromise: deactivate the user and revoke sessions (`DELETE FROM session WHERE user_id = ...`). Suspected secret leak: rotate `BETTER_AUTH_SECRET` (signs everyone out) and the Neon password. |
| Assess | Use the audit trail filtered by actor and time to see what changed. |
| Recover | Roll back code (`wrangler rollback`) or restore data from a Neon point-in-time branch. |
| Report | Inform the District CSR Cell and the IT nodal officer. Follow CERT-In reporting timelines where they apply. |
| Review | Write a short post-incident note and track fixes. |

## 6. Backup restore test (quarterly)

1. In Neon, create a branch from `main` at a timestamp 24 hours ago.
2. Point a local copy of the app at the branch (`DATABASE_URL`), start it, sign in and open three projects, one partnership and the audit trail.
3. Compare record counts with production: `SELECT count(*) FROM project;` and the same for `audit_event`, `document`.
4. Download two documents to confirm R2 objects still match (`document.sha256`).
5. Record the date, the checker and the result. Delete the branch.

## 7. Routine checks

| Frequency | Check |
|---|---|
| Daily | Review queue and delayed-project list on the command centre. |
| Weekly | Partner interests without a next action; milestones due in 14 days. |
| Monthly | Inactive accounts; organizations whose verification has expired; failed email notifications. |
| Quarterly | Restore test; dependency updates (`npm outdated`, `npx astryx upgrade`); access review of privileged roles. |

## 8. Release procedure

1. Merge to `main` after review.
2. Run `npm run typecheck`, `npm test`, and the E2E journeys against staging.
3. Back up the database. Apply migrations to staging, then production.
4. `npm run deploy`. Smoke-test sign-in, the project directory and a document download.
5. If something breaks, `wrangler rollback` and restore the database if a migration was involved.
