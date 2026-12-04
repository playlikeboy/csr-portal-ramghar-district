# Local development

## 1. Requirements

- Node.js 22, npm 10.
- A Neon project (free tier is enough) or any PostgreSQL 15+ database reachable over TLS.
- Optional: Wrangler login, only to preview in the Workers runtime or deploy.

## 2. Setup

```bash
git clone https://github.com/playlikeboy/csr-portal-ramghar-district.git
cd csr-portal-ramghar-district
npm install
cp .env.example .env          # then fill DATABASE_URL, DATABASE_URL_UNPOOLED, BETTER_AUTH_SECRET
npm run db:migrate            # applies drizzle/*.sql using DATABASE_URL_UNPOOLED
npm run db:reset              # loads illustrative demo data (wipes the database first)
npm run dev                   # http://localhost:3000
```

The seed prints every demo account. All share the password in `SEED_DEMO_PASSWORD` (default `Ramgarh@Demo2026`). Demo accounts exist **only** in demo databases.

### Why `--webpack`?

`npm run dev` and `npm run build` use `next dev --webpack` / `next build --webpack`. Turbopack needs native SWC bindings built against glibc ≥ 2.29. Older Linux (for example RHEL 8, glibc 2.28) falls back to WASM bindings, which Turbopack does not support. On a newer OS you may drop `--webpack`.

### Cloudflare bindings in development

`next.config.ts` calls `initOpenNextCloudflareForDev()`, so `next dev` gets local emulations of the bindings in `wrangler.jsonc` (the R2 bucket `DOCS` is emulated on disk under `.wrangler/`). Uploaded files in development never reach the real bucket.

## 3. Useful scripts

| Script | What it does |
|---|---|
| `npm run dev` | Next.js dev server (webpack). |
| `npm run typecheck` | `tsc --noEmit` (strict). |
| `npm run lint` | ESLint. |
| `npm test` | Vitest unit tests (`tests/unit`). |
| `npx vitest run -c vitest.integration.config.mts` | HTTP integration tests against a running server (`INTEGRATION_BASE_URL`, default `http://localhost:3100`). |
| `npm run test:e2e` | Playwright journeys (`E2E_BASE_URL`, default `http://localhost:3100`). Start the app first. |
| `npm run db:generate` | Create a migration from schema changes. |
| `npm run db:migrate` | Apply migrations. |
| `npm run db:seed` / `db:reset` | Seed demo data (reset wipes first). |
| `npm run theme:build` | Rebuild the Astryx Ramgarh theme after editing `src/themes/ramgarh/ramgarhTheme.ts`. |
| `npm run preview` | Build for Workers and run locally in `workerd`. |
| `npm run deploy` | Build and deploy to Cloudflare. |

## 4. Tests

```bash
npm test                                                     # unit: workflow, RBAC, passwords, formats, upload validation
INTEGRATION_BASE_URL=http://localhost:3000 npx vitest run -c vitest.integration.config.mts
npx playwright install chromium
E2E_BASE_URL=http://localhost:3000 npm run test:e2e
```

E2E journeys create uniquely named records (suffix with a timestamp) and never delete data, so they can run against a shared demo database. Run them against a dedicated Neon branch when possible.

## 5. Conventions

- **UI:** Astryx components only. Read a component's API with `npx astryx component <Name> --dense` before using it. No raw `<div>`, no hard-coded colours or pixel spacing — use component props and theme tokens.
- **Server:** every server action uses `runAction(schema, input, fn)` and starts with `requireActor(permission)`. Every page in a workspace sits under a layout that calls `requirePageActor({workspace})`.
- **Status changes:** only through `transitionProject()` in `src/server/services/projects.ts`.
- **Money:** strings from NUMERIC columns; format with `formatINR` / `formatINRCompact`. Never add categories together.
- **Demo data:** set `is_demo = true` and show `<DemoTag />`.
- **Next.js 16:** `params` and `searchParams` are Promises. Read `node_modules/next/dist/docs/` before using a new API.

## 6. Troubleshooting

| Symptom | Fix |
|---|---|
| `Invalid environment configuration` | A required variable in `.env` is missing; see `.env.example`. |
| `INVALID_ORIGIN` on sign-in | Add your origin to `TRUSTED_ORIGINS` or use `localhost:3000`/`3100`. |
| `psql: Endpoint ID is not specified` | Your `psql` is too old for Neon SNI; use a PostgreSQL 14+ client or `?options=endpoint%3D<endpoint-id>`. |
| `Turbopack is not supported on this platform` | Use the npm scripts (they pass `--webpack`). |
| Upload fails with “Document storage … not configured” | Run through `npm run dev` (bindings are emulated) or check the `DOCS` R2 binding. |
