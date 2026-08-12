# POS ERP — VPS Deployment Guide (Ubuntu 24.04 + Docker Compose)

Step-by-step manual deployment using Docker Compose in production mode.

---

## 1. Prerequisites

- A VPS running **Ubuntu 24.04** (min **4 GB RAM**, 2 vCPU recommended).
- **SSH access** to the VPS.
- A **domain** (`barakahcloudmart.com`) + **subdomain** (`apps.barakahcloudmart.com`).

### DNS — point everything to the VPS IP

In your DNS provider (Cloudflare, Namecheap, GoDaddy, cPanel, etc.) create:

| Type | Name | Value |
|------|------|-------|
| A | `@` | `<VPS_IP>` |
| A | `www` | `<VPS_IP>` |
| A | `apps` | `<VPS_IP>` |

(or a single `A *` wildcard record pointing to `<VPS_IP>` for the subdomain).

> Routing summary after deployment:
> - `https://barakahcloudmart.com` → **E-commerce storefront** (`frontend-member`)
> - `https://apps.barakahcloudmart.com` → **Admin dashboard** (`frontend-admin`)
> - `/api/` on either domain → **backend API**

> The production stack runs ALL services:
> `nginx`, `postgres`, `redis`, `backend-api`, `frontend-admin`, `frontend-member`, `rabbitmq`, `minio`, `ai-service`

---

## 2. Connect & Update the Server

```bash
ssh root@your-server-ip
```

Update the system:

```bash
sudo apt update && sudo apt upgrade -y
```

---

## 3. Install Docker + Docker Compose

### Option A — Docker Engine + Compose plugin (recommended)

```bash
# Install prerequisites
sudo apt install -y ca-certificates curl gnupg

# Add Docker's official GPG key
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | \
  sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg

# Add the repository
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Install Docker + compose plugin
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# Enable & start Docker
sudo systemctl enable docker
sudo systemctl start docker
```

Verify:

```bash
docker --version
docker compose version
```

---

## 4. Clone the Project

```bash
sudo mkdir -p /opt/pos-erp
sudo git clone https://github.com/your-org/pos-erp.git /opt/pos-erp
cd /opt/pos-erp
```

---

## 5. Create the Production `.env`

```bash
cp .env.production.example .env
nano .env
```

Fill in at least these **REQUIRED** values:

| Variable | Description |
|----------|-------------|
| `SECRET_KEY` | Random string ≥ 64 chars (see generation below) |
| `DB_PASSWORD` | Strong Postgres password |
| `RABBITMQ_USER` / `RABBITMQ_PASS` | RabbitMQ credentials |
| `MINIO_ACCESS_KEY` / `MINIO_SECRET_KEY` | MinIO credentials |
| `DOMAIN_NAME` | Your main domain, e.g. `barakahcloudmart.com` |
| `APPS_SUBDOMAIN` | Admin subdomain, e.g. `apps.barakahcloudmart.com` |
| `CORS_ORIGINS` | JSON array of allowed origins (main + subdomain) |

Generate a secure `SECRET_KEY`:

```bash
openssl rand -hex 32
```

Optional values (leave blank if not used): `OPENAI_API_KEY`, `SENTRY_DSN`, SMTP, Twilio, SSLCOMMERZ / bKash / Nagad / Rocket keys.

---

## 6. Configure Nginx Domain + SSL

The nginx config is **already pre-configured** for the two-domain routing:

- `docker/nginx/nginx.conf` — the config actually loaded by the container
- `docker/nginx/sites/default.conf` — kept in sync as reference

Routing:
- `barakahcloudmart.com` (and `www`) → **storefront** (`frontend-member:3001`) at `/`
- `apps.barakahcloudmart.com` → **admin dashboard** (`frontend-admin:3000`) at `/`
- `/api/` on both → **backend API**
- Port 80 auto-redirects to HTTPS

> ⚠️ If you want to change the hostnames later, edit
> `docker/nginx/nginx.conf` (the `server_name` lines) and redeploy.
> Do **not** use unsupported `localhost` / `_` in production.

### 6a. Add SSL certificates

The prod compose mounts `docker/nginx/ssl` → `/etc/nginx/ssl` and expects:
`fullchain.pem` and `privkey.pem` — a **SAN certificate** valid for
**all three** hostnames: `barakahcloudmart.com`, `www.barakahcloudmart.com`,
`apps.barakahcloudmart.com`.

**Option 1 — Let's Encrypt (certbot)**

```bash
# On the VPS, BEFORE starting nginx on port 443 (standalone mode):
sudo apt install -y certbot
sudo certbot certonly --standalone \
  -d barakahcloudmart.com -d www.barakahcloudmart.com -d apps.barakahcloudmart.com \
  --agree-tos --email you@example.com
```

Then copy the certs into the ssl folder:

```bash
sudo cp /etc/letsencrypt/live/barakahcloudmart.com/fullchain.pem docker/nginx/ssl/fullchain.pem
sudo cp /etc/letsencrypt/live/barakahcloudmart.com/privkey.pem  docker/nginx/ssl/privkey.pem
```

> You can also issue the cert after the stack is up, but nginx **will not start
> on port 443** until the cert files exist. Use `certbot certonly --standalone`
> first, or temporarily start with `up` → stop certbot port-use conflicts.

**Option 2 — Cloudflare Origin cert**

Generate a **Cloudflare Origin Certificate** for
`barakahcloudmart.com.barakahcloudmart.com` and `apps.barakahcloudmart.com`
(the panel accepts `*.barakahcloudmart.com` + `barakahcloudmart.com`),
then upload the two `.pem` files to `docker/nginx/ssl/fullchain.pem` and
`docker/nginx/ssl/privkey.pem`.

**Option 3 — Self-signed (only for testing, not production)**

```bash
sudo mkdir -p docker/nginx/ssl
sudo openssl req -x509 -nodes -days 365 \
  -newkey rsa:2048 \
  -keyout docker/nginx/ssl/privkey.pem \
  -out docker/nginx/ssl/fullchain.pem \
  -subj "/CN=barakahcloudmart.com"
```

> ⚠️ If the ssl folder is currently empty, both the dir and files must exist
> before starting nginx or the container will fail with a mount error.
> The folder already exists in the repo (`docker/nginx/ssl/`).

---

## 7. Deploy the Production Stack

```bash
cd /opt/pos-erp

# Build images + start everything in the background
sudo docker compose \
  -f docker/docker-compose.yml \
  -f docker/docker-compose.prod.yml \
  up -d --build
```

This is equivalent to `make prod-build`.

---

## 8. Run Migrations & Verify

### Run database migrations

```bash
sudo docker compose \
  -f docker/docker-compose.yml \
  -f docker/docker-compose.prod.yml \
  run --rm backend-api alembic upgrade head
```

> The backend image already runs `scripts/init_and_seed.py` on startup,
> which creates the admin user, company accounts, master data and seeds
> Bangladeshi products. No extra seed step needed.

### Check health

```bash
# Backend API (bound to 127.0.0.1:8000)
curl http://localhost:8000/health

# Listing containers
sudo docker compose -f docker/docker-compose.yml -f docker/docker-compose.prod.yml ps

# Tail logs
sudo docker logs -f pos_erp_api
```

### Open your site

- E-commerce **storefront**: `https://barakahcloudmart.com` → `frontend-member:3001`
- **Admin dashboard**:      `https://apps.barakahcloudmart.com` → `frontend-admin:3000`
- API:                      `https://barakahcloudmart.com/api/v1/` (or `.apps.barakahcloudmart.com/api/v1/`)

---

## 9. Routine Operations

```bash
# Tail all logs
sudo docker compose -f docker/docker-compose.yml -f docker/docker-compose.prod.yml logs -f

# Restart a service
sudo docker compose -f docker/docker-compose.yml -f docker/docker-compose.prod.yml restart backend-api

# Rebuild latest code + redeploy
cd /opt/pos-erp && sudo git pull
sudo docker compose -f docker/docker-compose.yml -f docker/docker-compose.prod.yml up -d --build

# Down (stop services, keep data volumes)
sudo docker compose -f docker/docker-compose.yml -f docker/docker-compose.prod.yml down
```

### Database shell

```bash
sudo docker compose -f docker/docker-compose.yml -f docker/docker-compose.prod.yml \
  exec postgres psql -U pos_erp_user -d pos_erp
```

### Backups

Automatic backups are **enabled by default** (`BACKUP_ENABLED=true`) and written
to the `backup_data` volume inside the container at `/app/backups`.
To copy them to the host:

```bash
sudo docker cp pos_erp_api:/app/backups /opt/pos-erp-host-backups
```

---

## 10. Firewall (UFW)

Open only 80/443 (SSH is normally already open):

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status
```

---

## 11. Troubleshooting

| Symptom | Likely cause / fix |
|---------|--------------------|
| `ENOMEM: not enough memory, scandir ...` | Host RAM exhausted. Close the old stack, increase pagefile / Docker VM RAM, or disable `ai-service`. |
| Nginx fails with mount error on `ssl` | `docker/nginx/ssl/` empty — put certs in before `up`. |
| `SECRET_KEY is required` | `.env` missing or `SECRET_KEY` empty — see step 5. |
| `400` / bad gateway at `/api/` | Backend container not healthy yet — `docker logs pos_erp_api`; wait for migrations/seed to finish on first boot. |
| Frontend build OOM | Add `NODE_OPTIONS` is already capped at 512m in prod compose; raise VPS RAM to ≥4 GB. |
| Still HTTP (no redirect) | `server_name` in `docker/nginx/nginx.conf` doesn't match your domain, or certs missing — verify both (steps 6a/6b). |
| `apps.barakahcloudmart.com` doesn't resolve | DNS A record for `apps` missing or not propagated — see step 1. |
| Wrong app shown on a domain | Check `server_name` of the matching block in `docker/nginx/nginx.conf` (storefront ↔ main, admin ↔ subdomain). |

### Handy one-liners

```bash
# See memory usage
free -h

# See resource usage of the stack
sudo docker stats
```

---

## 12. Alternative: Automate with GitHub Actions

The repo already contains `.github/workflows/deploy.yml`. If you prefer push-based
deploys (CD) instead of manual SSH:

1. Add the repo to a GitHub repo.
2. Set these **repository secrets**:
   - `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_PORT`
   - `SLACK_WEBHOOK` (optional)
3. On every successful CI on `main`, or via manual `workflow_dispatch`,
   the pipeline copies `docker/`, `backend-api/`, `frontend-admin/`,
   `frontend-member/`, `ai-service/` to `/opt/pos-erp` and runs
   `docker-compose -f docker/docker-compose.yml -f docker/docker-compose.prod.yml up -d --force-recreate`.

> Note: the two-domain routing lives in `docker/nginx/nginx.conf` and is
> committed to the repo, so the CD pipeline will keep it. Only the **SSL certs**
> in `docker/nginx/ssl/` must be maintained manually on the VPS.

---

## Final checklist

- [ ] Docker engine + compose plugin installed
- [ ] Project cloned to `/opt/pos-erp`
- [ ] `.env` created with strong secrets (incl. `DOMAIN_NAME`, `CORS_ORIGINS`)
- [ ] DNS: `@`, `www`, `apps` A records → VPS IP
- [ ] SSL SAN cert (`barakahcloudmart.com`, `www.*`, `apps.*`) in `docker/nginx/ssl/`
- [ ] Stack up with `up -d --build`
- [ ] Migrations applied (`alembic upgrade head`)
- [ ] `https://barakahcloudmart.com` loads the storefront
- [ ] `https://apps.barakahcloudmart.com` loads the admin dashboard
- [ ] UFW allows 80/443