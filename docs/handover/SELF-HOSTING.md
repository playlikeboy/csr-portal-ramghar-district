# Self-hosting on the district's own server

Ramgarh CSR Connect can run on a server that the district controls: an NIC cloud VM, a State Data Centre VM, or any Linux machine. You need only **PostgreSQL** for data and the **server's own disk** for uploaded documents. No Cloudflare, Neon or other outside service is required.

The same code still deploys to Cloudflare Workers (see [DEPLOYMENT.md](DEPLOYMENT.md)). You choose one way of hosting; the application behaves the same in both.

| | Cloudflare (current demo) | Own server (this guide) |
|---|---|---|
| Application | Cloudflare Worker | Node.js 22 (in Docker, or directly) |
| Database | Neon Postgres | PostgreSQL 16 on the same or another server |
| Documents | Cloudflare R2 bucket | A folder on the server's disk |
| HTTPS | Cloudflare | Caddy or nginx on the server |

There are two ways to install it:

- **Option A — Docker Compose (recommended).** One command starts the app and the database. Sections 2 to 7.
- **Option B — Without Docker.** Node.js 22 + PostgreSQL 16 + systemd (or pm2). Section 8.

---

## 1. What you need

**Server**

| | Minimum | Recommended |
|---|---|---|
| CPU | 2 vCPU | 4 vCPU |
| Memory | 4 GB RAM | 8 GB RAM |
| Disk | 40 GB SSD | 80 GB SSD (documents and backups grow over time) |
| Operating system | 64-bit Linux: Ubuntu 22.04/24.04 LTS, RHEL/Rocky/Alma 9, or similar | |

Building the application needs about 3 GB of free memory for a few minutes. On a smaller server, add swap or build the image on another machine.

**Software (Option A)**: Docker Engine 24 or newer with the Compose plugin (`docker compose version` must work). Install it from the official guide: <https://docs.docker.com/engine/install/>. Also `git` (or a release `.zip` of this repository).

**Network**

- A domain or sub-domain, for example `csr.ramgarh.gov.in`, pointing to the server's public IP address.
- Ports **80** and **443** open to the internet (for the website and for the HTTPS certificate). Keep every other port closed. The database port (5432) is never exposed by this setup.
- Optional: outbound HTTPS (port 443) if you configure an email provider.

---

## 2. Install with Docker Compose

Run these commands on the server as a user who can run `docker`.

**Step 1 — Get the code**

```bash
sudo mkdir -p /opt/ramgarh-csr && sudo chown "$USER" /opt/ramgarh-csr
git clone <repository-url> /opt/ramgarh-csr
cd /opt/ramgarh-csr
```

**Step 2 — Create the settings file**

```bash
cp .env.example .env
chmod 600 .env
openssl rand -hex 32     # copy the output: it is your BETTER_AUTH_SECRET
openssl rand -hex 16     # copy the output: it is your POSTGRES_PASSWORD
nano .env
```

In `.env`, set at least these values. You can leave the Neon lines (`DATABASE_URL`, `DATABASE_URL_UNPOOLED`) as they are: the Docker setup ignores them and builds its own database address.

| Setting | Example | What it is |
|---|---|---|
| `POSTGRES_PASSWORD` | `5f0c…` (from step 2) | Password for the database. |
| `BETTER_AUTH_SECRET` | `a91e…` (64 characters) | Signs login sessions. Changing it signs everyone out. |
| `APP_URL` | `https://csr.ramgarh.gov.in` | The exact address people type in the browser. Login fails if this is wrong. |
| `DEMO_MODE` | `false` | `true` only for a demo/training copy. |
| `SEO_INDEXING` | (unset) | Public pages can be found in search engines. Set `false` on a staging or training copy: every page gets `noindex` and robots.txt blocks all crawlers. |
| `APP_BIND` / `APP_PORT` | `127.0.0.1` / `3000` | Where the app listens. Keep `127.0.0.1` when a reverse proxy (section 3) is in front. |
| `EMAIL_API_KEY`, `EMAIL_FROM` | | Optional. Without them, password-reset emails are not sent and notifications stay in the app. |

**Step 3 — Start everything**

```bash
docker compose up -d --build
```

The first build takes 5 to 15 minutes. This command:

1. starts PostgreSQL 16 with its data in the Docker volume `pgdata`;
2. runs the database migrations (the `migrate` job), then exits;
3. starts the application on `127.0.0.1:3000`, saving uploaded documents in the Docker volume `uploads`.

Check that it is running:

```bash
docker compose ps                       # db and app should be "healthy"; migrate "exited (0)"
curl -I http://127.0.0.1:3000/          # should print HTTP/1.1 200 OK
```

**Step 4 — Create the first administrator** (real installation)

```bash
docker compose run --rm \
  -e ADMIN_EMAIL=it.cell@ramgarh.gov.in \
  -e ADMIN_NAME="District IT Cell" \
  -e ADMIN_PASSWORD='choose-a-long-password' \
  migrate npm run db:create-admin
```

Sign in at `https://<your-domain>/login` with this account and create the other users (nodal officer, competent authority, departments) from **Admin → Users**. Running the command again with the same email changes nothing.

**Step 4 (alternative) — Demo / training copy only**

To load the illustrative demo data instead (fictional companies, projects and the demo accounts shown on the login page), set `DEMO_MODE=true` in `.env`, run `docker compose up -d --build`, then:

```bash
docker compose run --rm migrate npm run db:seed
```

Never load demo data into the real installation.

---

## 3. HTTPS with a reverse proxy

The app listens only on `127.0.0.1:3000`. A reverse proxy in front of it handles HTTPS. Use **one** of the two options below.

### Option 1 — Caddy (simplest: gets and renews the certificate by itself)

Install Caddy from <https://caddyserver.com/docs/install>, then put this in `/etc/caddy/Caddyfile`:

```caddy
csr.ramgarh.gov.in {
    encode gzip
    reverse_proxy 127.0.0.1:3000
}
```

```bash
sudo systemctl reload caddy
```

That is all. Caddy gets a Let's Encrypt certificate and renews it automatically.

### Option 2 — nginx

Use this when the data centre already runs nginx, or when NIC provides the certificate files.

```nginx
server {
    listen 80;
    server_name csr.ramgarh.gov.in;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name csr.ramgarh.gov.in;

    ssl_certificate     /etc/ssl/csr/fullchain.pem;   # from NIC, or from certbot (below)
    ssl_certificate_key /etc/ssl/csr/privkey.pem;

    client_max_body_size 20m;      # documents can be up to 15 MB

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

For a free certificate: `sudo certbot --nginx -d csr.ramgarh.gov.in` (install `certbot` and `python3-certbot-nginx` first). Then `sudo nginx -t && sudo systemctl reload nginx`.

After HTTPS works, make sure `APP_URL` in `.env` is the `https://` address and run `docker compose up -d` again.

---

## 4. Backups

Back up **both** the database and the uploaded documents. Keep copies on a different machine or storage (for example the data centre's backup storage).

Create `/opt/ramgarh-csr/backup.sh`:

```bash
#!/bin/sh
set -eu
cd /opt/ramgarh-csr
DEST=/var/backups/ramgarh-csr
STAMP=$(date +%F-%H%M)
mkdir -p "$DEST"

# 1. Database (custom format, compressed)
docker compose exec -T db pg_dump -U csr -d csr -Fc > "$DEST/db-$STAMP.dump"

# 2. Uploaded documents
docker compose exec -T app tar czf - -C /data/uploads . > "$DEST/uploads-$STAMP.tgz"

# 3. Keep 14 days of backups on this server
find "$DEST" -type f -mtime +14 -delete
```

```bash
chmod 700 /opt/ramgarh-csr/backup.sh
sudo mkdir -p /var/backups/ramgarh-csr && sudo chown "$USER" /var/backups/ramgarh-csr
crontab -e
```

Add this line to run it every night at 02:00:

```cron
0 2 * * * /opt/ramgarh-csr/backup.sh >> /var/log/ramgarh-csr-backup.log 2>&1
```

Then copy `/var/backups/ramgarh-csr` to another machine every day (for example with `rsync` from the backup server). Also keep a safe copy of the `.env` file: without `BETTER_AUTH_SECRET` and `POSTGRES_PASSWORD` you cannot use a restored copy as before.

**Restore** (test this every quarter on a spare VM, see `OPERATIONS-RUNBOOK.md`):

```bash
cd /opt/ramgarh-csr
docker compose stop app
docker compose exec -T db pg_restore -U csr -d csr --clean --if-exists < /var/backups/ramgarh-csr/db-YYYY-MM-DD-HHMM.dump
docker compose run --rm -T --no-deps --entrypoint sh app -c 'tar xzf - -C /data/uploads' < /var/backups/ramgarh-csr/uploads-YYYY-MM-DD-HHMM.tgz
docker compose start app
```

---

## 5. Updating to a new version

```bash
cd /opt/ramgarh-csr
./backup.sh                      # always back up first
git pull                         # or unpack the new release over the folder (keep .env)
docker compose up -d --build     # rebuilds, runs new migrations, restarts the app
docker image prune -f            # optional: remove old images
```

Users may see a short interruption (under a minute) while the app restarts.

**If something goes wrong**: go back to the previous code (`git checkout <previous-tag>`) and run `docker compose up -d --build` again. If the update changed the database, also restore the backup you took (section 4).

---

## 6. Everyday commands

| Task | Command (run in `/opt/ramgarh-csr`) |
|---|---|
| See status | `docker compose ps` |
| Read app logs | `docker compose logs -f app` |
| Restart the app | `docker compose restart app` |
| Stop everything | `docker compose down` (data is kept) |
| Start again | `docker compose up -d` |
| Open a database shell | `docker compose exec db psql -U csr -d csr` |

`docker compose down -v` **deletes the database and all documents**. Do not use `-v` on a real installation.

The containers restart automatically after a server reboot (as long as Docker starts at boot: `sudo systemctl enable docker`).

---

## 7. Common problems

| Problem | Cause and fix |
|---|---|
| `Set POSTGRES_PASSWORD in .env` (or another `Set …` message) | A required value is missing in `.env`. Fill it and run the command again. |
| Login does nothing or says "invalid origin" | `APP_URL` does not match the address in the browser (check `https`, `www`, port). Fix `.env`, then `docker compose up -d`. |
| Document upload fails behind nginx | Add `client_max_body_size 20m;` (section 3). |
| App is not "healthy" | `docker compose logs app`. The line `Invalid environment configuration` names the setting that is wrong. |
| `migrate` exited with an error | `docker compose logs migrate`. Usually the database password in `.env` was changed after the database was first created; put the original password back. |
| Demo banner shows / does not show | `DEMO_MODE` is read when the image is built. Change it in `.env`, then `docker compose up -d --build`. |

---

## 8. Option B — Without Docker (Node.js 22 + PostgreSQL 16)

Use this when Docker is not allowed on the server.

**Step 1 — Install software** (Ubuntu example; on RHEL use `dnf` and the PostgreSQL/NodeSource repositories)

- Node.js 22 LTS: <https://nodejs.org/en/download> (or `nvm`, or the NodeSource packages).
- PostgreSQL 16: <https://www.postgresql.org/download/linux/>.

**Step 2 — Create the database**

```bash
sudo -u postgres psql -c "CREATE USER csr WITH PASSWORD 'choose-a-strong-password';"
sudo -u postgres psql -c "CREATE DATABASE csr OWNER csr;"
```

**Step 3 — Get the code and settings**

```bash
sudo useradd --system --create-home --home-dir /opt/ramgarh-csr csr
sudo -u csr git clone <repository-url> /opt/ramgarh-csr/app
cd /opt/ramgarh-csr/app
sudo -u csr cp .env.example .env && sudo chmod 600 .env
sudo mkdir -p /var/lib/ramgarh-csr/uploads && sudo chown -R csr:csr /var/lib/ramgarh-csr
```

Edit `.env` and set:

```ini
DATABASE_URL=postgresql://csr:choose-a-strong-password@127.0.0.1:5432/csr
DATABASE_URL_UNPOOLED=
DATABASE_DRIVER=pg
STORAGE_DRIVER=local
STORAGE_DIR=/var/lib/ramgarh-csr/uploads
BETTER_AUTH_SECRET=<output of: openssl rand -hex 32>
BETTER_AUTH_URL=https://csr.ramgarh.gov.in
APP_URL=https://csr.ramgarh.gov.in
DEMO_MODE=false
```

If PostgreSQL runs on another server, use its address and add `?sslmode=require` to `DATABASE_URL`.

**Step 4 — Install, migrate, create the administrator, build**

```bash
sudo -u csr npm ci
sudo -u csr npm run db:migrate
sudo -u csr ADMIN_EMAIL=it.cell@ramgarh.gov.in ADMIN_PASSWORD='choose-a-long-password' npm run db:create-admin
sudo -u csr npm run build:node
sudo -u csr cp -r public .next/standalone/
sudo -u csr cp -r .next/static .next/standalone/.next/
```

(For a demo copy: `DEMO_MODE=true` and `npm run db:setup` instead of `db:create-admin`. `db:setup` runs migrations and loads the demo data.)

**Step 5 — Run it as a service (systemd)**

Create `/etc/systemd/system/ramgarh-csr.service`:

```ini
[Unit]
Description=Ramgarh CSR Connect
After=network.target postgresql.service

[Service]
User=csr
WorkingDirectory=/opt/ramgarh-csr/app/.next/standalone
Environment=NODE_ENV=production PORT=3000 HOSTNAME=127.0.0.1
ExecStart=/usr/bin/node --env-file=/opt/ramgarh-csr/app/.env server.js
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now ramgarh-csr
sudo systemctl status ramgarh-csr
curl -I http://127.0.0.1:3000/
```

Logs: `journalctl -u ramgarh-csr -f`.

**pm2 instead of systemd** (if you prefer):

```bash
sudo npm install -g pm2
cd /opt/ramgarh-csr/app/.next/standalone
sudo -u csr NODE_ENV=production PORT=3000 HOSTNAME=127.0.0.1 pm2 start server.js --name ramgarh-csr --node-args="--env-file=/opt/ramgarh-csr/app/.env"
sudo -u csr pm2 save && sudo pm2 startup systemd -u csr --hp /opt/ramgarh-csr
```

**Step 6 — HTTPS**: same as section 3.

**Backups without Docker**

```bash
pg_dump "postgresql://csr:PASSWORD@127.0.0.1:5432/csr" -Fc -f /var/backups/ramgarh-csr/db-$(date +%F).dump
tar czf /var/backups/ramgarh-csr/uploads-$(date +%F).tgz -C /var/lib/ramgarh-csr/uploads .
```

Schedule them with cron as in section 4.

**Updates without Docker**

```bash
cd /opt/ramgarh-csr/app
sudo -u csr git pull
sudo -u csr npm ci
sudo -u csr npm run db:migrate
sudo -u csr npm run build:node
sudo -u csr cp -r public .next/standalone/ && sudo -u csr cp -r .next/static .next/standalone/.next/
sudo systemctl restart ramgarh-csr
```

---

## 9. How it works (for the IT team)

- **Database driver** (`src/server/db/index.ts`, rule in `src/server/env.ts`). `DATABASE_DRIVER=pg` uses `node-postgres` with one shared connection pool (size `DATABASE_POOL_MAX`, default 10) for all queries and transactions. `DATABASE_DRIVER=neon` uses the Neon serverless driver (Cloudflare). When `DATABASE_DRIVER` is empty, a database host ending in `.neon.tech` selects `neon` and every other host selects `pg`. The Docker image always sets `pg`.
- **Document storage** (`src/server/storage.ts`). `STORAGE_DRIVER=local` stores files under `STORAGE_DIR` (`/data/uploads` in Docker). Storage keys are checked so that no file can be written or read outside that folder. Files are never served directly: every download goes through `/api/documents/[id]`, which checks the user's permissions first. `STORAGE_DRIVER=r2` (the default) uses the Cloudflare R2 binding.
- **Build** (`next.config.ts`). `npm run build:node` sets `BUILD_TARGET=node`, which produces a self-contained Node.js server in `.next/standalone`. The Cloudflare build (`npm run cf:build`) does not set it and is unchanged.
- **Scripts**: `npm run db:migrate` (apply migrations), `npm run db:create-admin` (first administrator + role registry), `npm run db:setup` (migrations + demo data, demo copies only), `npm run db:seed` / `db:reset` (demo data only).
- **Docker files**: `Dockerfile` (stages `tools` and `runner`), `docker-compose.yml` (services `db`, `migrate`, `app`; volumes `pgdata`, `uploads`), `.dockerignore`.

## 10. Security checklist for the own-server setup

- [ ] `DEMO_MODE=false`; demo data never loaded; strong, unique `BETTER_AUTH_SECRET` and `POSTGRES_PASSWORD`.
- [ ] Only ports 80 and 443 open in the firewall; SSH limited to the data-centre network or VPN.
- [ ] HTTPS works and `APP_URL` uses `https://`.
- [ ] `.env` readable only by the service user (`chmod 600`).
- [ ] Nightly backups run, are copied off the server, and a restore has been tested.
- [ ] Operating system security updates applied regularly (`unattended-upgrades` or the data centre's patch process).
- [ ] The rest of [HANDOVER-CHECKLIST.md](HANDOVER-CHECKLIST.md) and [SECURITY.md](SECURITY.md) completed.
