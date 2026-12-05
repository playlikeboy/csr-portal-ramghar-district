# Deployment — Cloudflare Workers + Neon + R2

The application runs as one Cloudflare Worker built with `@opennextjs/cloudflare`. Data lives in Neon Postgres. Documents live in a private R2 bucket.

> **Hosting on the district's own server instead?** The same code runs on any Linux VM with plain PostgreSQL and local disk storage. Follow [SELF-HOSTING.md](SELF-HOSTING.md); nothing in this Cloudflare guide is needed for that.

> Deploy to a production domain only after the competent government authority approves the hosting environment, the security review is complete, and the sign-offs in `HANDOVER-CHECKLIST.md` are recorded.

## 1. Prerequisites

- Node.js 22 and npm.
- A Cloudflare account with Workers and R2 enabled. `npx wrangler login`, or set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
- A Neon project (the demo uses region `aws-ap-southeast-1`, Singapore, the closest to Jharkhand).

## 2. Configuration

| Name | Where | Required | Notes |
|---|---|---|---|
| `DATABASE_URL` | Worker secret | Yes | Neon **pooled** connection string (host contains `-pooler`). |
| `BETTER_AUTH_SECRET` | Worker secret | Yes | 32+ random bytes, e.g. `openssl rand -hex 32`. Rotating it signs everyone out. |
| `BETTER_AUTH_URL` | Worker secret or var | Yes | Public base URL, e.g. `https://csr.example.in`. |
| `APP_URL` | Worker secret or var | Yes | Same as above; used in email links and trusted origins. |
| `TRUSTED_ORIGINS` | var | No | Extra comma-separated origins (for example the `*.workers.dev` URL). |
| `DEMO_MODE` | var (`wrangler.jsonc`) | Yes | `true` shows the demo banner and demo sign-in cards. Set `false` for production. |
| `SEED_DEMO_PASSWORD` | var | Demo only | Password shown on demo sign-in cards. Do not set in production. |
| `EMAIL_API_KEY`, `EMAIL_FROM` | Worker secret | No | Resend-compatible API. Without them notifications are in-app only and marked `NOT_CONFIGURED`. |
| `DATABASE_URL_UNPOOLED` | local `.env` / CI only | For migrations | Neon **direct** connection string (no `-pooler`). Never needed by the Worker. |
| `DATABASE_DRIVER` | var | No | Leave unset on Cloudflare: Neon hosts (`*.neon.tech`) select the Neon serverless driver automatically. `pg` is for self-hosting. |
| `STORAGE_DRIVER` | var | No | Leave unset (`r2`). `local` is for self-hosting. |

Set secrets:

```bash
npx wrangler secret put DATABASE_URL
npx wrangler secret put BETTER_AUTH_SECRET
npx wrangler secret put BETTER_AUTH_URL
npx wrangler secret put APP_URL
# optional
npx wrangler secret put EMAIL_API_KEY
npx wrangler secret put EMAIL_FROM
```

## 3. R2 bucket

```bash
npx wrangler r2 bucket create ramgarh-csr-docs
```

The binding is declared in `wrangler.jsonc` as `DOCS`. Do not enable public access on the bucket. All reads go through `/api/documents/[id]`.

## 4. Database

### Branch strategy (Neon)

| Branch | Use |
|---|---|
| `main` | Production data. Migrations only after testing on a branch. |
| `staging` | Created from `main`; test migrations here against real-shaped data. |
| `demo` | Seeded with illustrative data for presentations. Never mix with production. |
| per-developer / per-PR | Short-lived branches; delete after use. |

### Migrations

Always run migrations with the **direct** (unpooled) connection:

```bash
DATABASE_URL_UNPOOLED='postgresql://...direct-host.../csr?sslmode=require' npx drizzle-kit migrate
```

Generate a new migration after changing `src/server/db/schema.ts`:

```bash
npm run db:generate -- --name short_description
```

Review the SQL in `drizzle/` before applying it.

### Demo seed (demo environments only)

```bash
npm run db:reset   # wipes ALL application data and loads illustrative demo data
```

The seed refuses to run with `NODE_ENV=production` unless `ALLOW_DEMO_SEED=true`. Never run it against production.

## 5. Build and deploy

```bash
npm ci
npm run deploy        # opennextjs-cloudflare build && opennextjs-cloudflare deploy
```

Preview locally in the Workers runtime:

```bash
npm run preview
```

Deploy output prints the `*.workers.dev` URL. Add it to `TRUSTED_ORIGINS` if you use it before a custom domain is attached.

## 6. Custom domain

In the Cloudflare dashboard: **Workers & Pages → ramgarh-csr-connect → Settings → Domains & Routes → Add custom domain**. Then update `BETTER_AUTH_URL` and `APP_URL` and redeploy.

## 7. Rollback

```bash
npx wrangler deployments list
npx wrangler rollback <deployment-id>
```

A rollback restores code only. If a migration changed the schema, restore the database separately (section 8) or ship a forward fix.

## 8. Backups and recovery

- Neon keeps history for point-in-time restore (window depends on the plan). Restore by creating a branch at a timestamp, verifying it, then promoting it or copying data back.
- Take a logical backup before every migration:

  ```bash
  pg_dump "$DATABASE_URL_UNPOOLED" -Fc -f backup-$(date +%F).dump
  ```

  Use a `pg_dump` version that supports Neon SNI (PostgreSQL 14+ client).
- R2: enable object versioning or a lifecycle copy to a second bucket if documents become authoritative records.
- Test a restore every quarter (see `OPERATIONS-RUNBOOK.md`).

## 9. Monitoring

- `npx wrangler tail` streams live logs. The app writes structured JSON lines (`src/server/log.ts`) such as `action.failed`, `email.failed`.
- Workers Observability is enabled in `wrangler.jsonc` (`observability.enabled: true`); view logs and errors in the dashboard.
- Neon console: compute usage, slow queries (`pg_stat_statements`).
- Watch the `notification.email_status = 'FAILED'` count after configuring email.

## 10. Production hardening checklist

- [ ] `DEMO_MODE=false`; demo users deleted; `SEED_DEMO_PASSWORD` unset.
- [ ] Fresh `BETTER_AUTH_SECRET`.
- [ ] Custom domain with HTTPS; HSTS preload considered.
- [ ] Email provider configured and tested (password reset works).
- [ ] Verified geography and departments loaded.
- [ ] Backups and restore tested.
- [ ] Security review findings closed.
