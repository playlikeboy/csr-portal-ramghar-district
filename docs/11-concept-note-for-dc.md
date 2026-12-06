# Ramgarh CSR Connect — Concept Note for the Deputy Commissioner

**One place to plan, fund, track and show every CSR project in Ramgarh district.**

Prepared by: **Shaswat Raj**, developer of Ramgarh CSR Connect
Proposed for discussion with: Office of the Deputy Commissioner, Ramgarh, Jharkhand
Live demo: https://ramgarh-csr-connect.campusloop.workers.dev

> **Illustrative demo — not an official district system.** All projects, companies, amounts and people in the demo are made-up sample data. Nothing in this note means the district or the government has approved, endorsed or used the portal. The cost below is a proposal for discussion.

---

## 1. What is CSR?

CSR means **Corporate Social Responsibility**. Under **Section 135 of the Companies Act, 2013**, larger companies must spend at least 2% of their average net profit (of the last three years) on social work. The kinds of work allowed are listed in **Schedule VII** of the Act — for example education, health, drinking water, sanitation, livelihoods, environment and rural development. Companies report this spending to the Ministry of Corporate Affairs (MCA), and summary data is published on the **MCA National CSR Portal** (csr.gov.in).

## 2. The problem

- **District projects wait for money.** Schools, health centres and water schemes have real needs, but many proposals sit in files with no funder.
- **CSR money is scattered.** Each company picks its own projects in its own way. The district often learns about them late, or not at all.
- **Hard to track.** Progress, spending and results are kept in letters, Excel sheets and WhatsApp messages. It is hard to know what was promised, what was spent and what was actually built.
- **No single public record.** Citizens cannot see which CSR projects exist in their block, who is paying, and whether the work is done.

## 3. The solution

**Ramgarh CSR Connect** is a website (web portal) for the district. It brings departments, companies, NGOs and the district office onto one system.

- Departments put their **verified needs** in one **project bank**.
- Companies **find projects** that match their CSR goals and say they are interested.
- The district **reviews, approves and publishes** projects with a clear record of who decided what.
- NGOs and agencies **report progress, spending and results** with photos and documents.
- The district — and the public — can **see everything in one place**.

A working version is live today on demo data.

## 4. What the portal does

| Feature | What it means |
|---|---|
| Project bank | One list of all district project needs, with cost, location, people helped and documents. |
| Matching with companies | Companies filter by sector, block and budget, save projects and "express interest". |
| Approval workflow (16 stages) | Every project moves through clear stages — from Draft, Submitted and Under review to Published, Partnership formalized, Implementation, Completed and Closed. Each step records who acted, when and why. |
| Monitoring | Milestones, money (committed, released, spent, verified) and impact numbers for each project. |
| Deep filters and analytics | Drill down from district to block, panchayat and single project. Click any number to see the records behind it. |
| District map | All projects on a map of the six blocks. Sensitive sites (schools, health centres) are shown only at block level. |
| Reports | Ready reports in PDF, Excel and CSV for review meetings. |
| Role-based access (9 roles) | Each person sees only what their role allows. Companies see only their own records. |
| Audit log | Every action is saved with name, time and before/after values. It cannot be quietly changed. |
| Hindi and English | A Hindi / English switch is built in. Every screen is fully translated and checked during the build. |

## 5. CSR monitoring and data transparency

This is the heart of the portal.

- **It monitors CSR spending.** For each project the portal keeps separate figures for: estimated cost, approved cost, **money committed** by the company, **money released**, **money spent** (as reported by the agency), and **money verified** by the district.
- **It gives CSR data transparency.** The public pages show published projects, where they are, their stage, and the money committed, released, spent and verified. Anyone can download the data.
- **It shows delays early.** Late milestones and delayed projects are flagged on the district dashboard.
- **It never handles money.** No funds pass through the portal. It only records and shows what was agreed and reported.

## 6. Where it runs (hosting)

The portal is easy to host:

- **On the district's own server** — NIC, the state data centre, or any Linux server with Docker and PostgreSQL. Data stays with the district.
- **Or on cloud** — for a fast start, with backups.

The district owns the data in both cases.

## 7. Why the district should do this

- **Transparency** — one public record of CSR work in Ramgarh.
- **Faster funding** — ready, verified projects are easy for companies to pick.
- **Less paperwork** — forms, approvals and reports are online.
- **Accountability** — every step and every rupee reported is on record.
- **Citizen trust** — people can see what is being done in their area.

## 8. How we will do it (step plan)

1. Meet the CSR nodal officer and 2–3 pilot departments. Understand the current process.
2. Collect the real project list and the current CSR partners.
3. Set the portal to the district's own approval steps, forms and names.
4. Add Hindi screens and district branding (only with permission).
5. Set it up on the district server or cloud. Run security tests.
6. Train officers, departments, companies and NGOs.
7. Launch the pilot. Fix issues. Then open it to all departments.

## 9. Who does what

| Who | Role |
|---|---|
| Deputy Commissioner | Sponsor. Gives direction and approves the pilot. |
| District CSR nodal officer | Owns the portal day to day. Reviews, recommends and publishes projects. |
| Line departments | Submit project needs and verify them. |
| Companies (CSR teams) | Find projects, express interest and fund them under their own CSR rules. |
| NGOs / implementing agencies | Do the work and report progress, spending and results. |
| Competent authority | Approves projects for listing, with a formal order number. |
| Auditor | Checks records and the audit log (read-only). |
| Shaswat Raj | Builds, sets up, trains and maintains the portal. |

## 10. Freelancer's role

The freelancer, Shaswat Raj, built Ramgarh CSR Connect and will be the one point of contact from start to handover. The freelancer will:

- **Understand** the district's process with the nodal officer and departments.
- **Customise** the portal — forms, approval steps, reports, Hindi screens.
- **Load real data** — the current project list and partners.
- **Set up** the portal on the district server or cloud, with backups and security checks.
- **Train** officers, departments, companies and NGOs, and write simple user manuals.
- **Support and maintain** it after launch — fixes, updates and small changes.
- **Hand over** all code, data and documents to the district.

## 11. Timeline — go-live in 6 to 8 weeks

| Weeks | Work |
|---|---|
| Week 1–2 | Requirements and real data collection |
| Week 3–4 | Customisation, Hindi screens and district branding |
| Week 5–6 | Testing with departments and training |
| Week 7–8 | Launch and handover |

## 12. Cost (proposal for discussion)

- **One-time build and launch: ₹3,50,000** — covers customisation to the district's process, loading real project data, Hindi, setup on district server or cloud, security testing, training for officers and departments, user manuals, and 3 months free support after launch.
- **Yearly maintenance: ₹1,80,000 per year (₹15,000 per month)** — bug fixes, security updates, backup checks, small changes (up to 8 hours a month), and a help desk for officers.
- **Hosting at actual cost:** ₹0 if on the district/NIC server; about ₹1,500–₹4,000 per month on cloud.
- **New features outside scope:** ₹6,000 per working day, quoted in advance.
- **Suggested payment:** 40% on work order, 40% at go-live, 20% after 30 days of stable use.

## 13. Outcome — what Ramgarh gains

Picture the next CSR review: one screen shows every project and every rupee. Answers in seconds, not weeks.

- **Every CSR rupee in view** — committed, released, spent and verified, on one record.
- **Projects funded faster** — companies pick from a ready, checked list instead of waiting for files.
- **No project slips quietly** — delays are flagged before they become complaints.
- **Meetings run on facts** — reports for the state, MCA or the public in one click.
- **Citizens see the work in their own block** — trust earned in plain view.
- **A model for other districts** — Ramgarh leads, others follow.

**Low risk, quick start:** the portal is already built and running. A small pilot proves it, and the district owns all code and data. Without one record, CSR money keeps going where it is easiest, not where it is needed most.

## 14. What we ask today

1. **Approval for a pilot** with 2–3 departments.
2. **Nominate a CSR nodal officer** to work with us.
3. **Share the current project list** and the list of CSR partners.
4. **Advise on hosting** — district/NIC server or cloud.

---

**Sources:** Companies Act, 2013 — Section 135 and Schedule VII (Ministry of Corporate Affairs, https://www.mca.gov.in); MCA National CSR Portal (https://www.csr.gov.in).

*Illustrative demo — not an official district system. Demo data is not real. No endorsement by the district or any government body is claimed.*
