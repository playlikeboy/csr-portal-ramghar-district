# System administrator guide

The system administrator manages accounts, reference data and settings. **This role has no authority to review, approve or publish projects** — that is by design.

## Users
1. **Administration → Users → New user.** Enter name, official email, designation, role and (for department roles) department, or (for partner roles) organization.
2. Share the first password through an approved channel, or rely on the password-reset email once email is configured.
3. **Deactivate** users who leave or change posts. Deactivation takes effect immediately. Reactivate only on written request.
4. Review privileged accounts (nodal officer, competent authority, system administrator) every quarter.

## Reference data
- **Departments** — official name, code, short name, active flag.
- **Blocks & geography** — district → block → panchayat → village, with official codes, source and **verified** flag. The demo centroids are approximate; replace them with verified GIS data.

## Contact inbox
Messages from the public contact form. Route partnership enquiries to the nodal officer and data corrections to the responsible department.

## Settings
- **Demo mode** — shows the demonstration banner and labels. Must be off in production.
- **Milestone due-soon window** — days ahead to highlight milestones.
- **Public disclaimer** — text shown in the public footer.

## Audit trail
Every administrative action you take is recorded with your name, IP and the before / after values.

Technical operations (deploy, backup, restore, incident response) are in `docs/handover/`.
