# Deployment Guide — WebSec Check (`websec.shyit.id.vn`)

This guide covers provisioning a dedicated AWS EC2 `t3.micro` instance (Ubuntu 26.04 LTS — also compatible with Ubuntu 24.04 LTS, 1 GB RAM + 2 GB swap, 20 GB gp3) and connecting GitHub Actions OIDC deployment.

---

## 1. EC2 Instance Hardening (Layer 4 SSRF Defense)

When launching the EC2 instance in `ap-southeast-1`:

1. **Instance type & storage:** `t3.micro`, Ubuntu 26.04 LTS (or 24.04 LTS), 20 GB `gp3` root volume.
2. **IAM instance profile:** **None** (do NOT attach an IAM role to this EC2 instance).
3. **Metadata options:**
   - **IMDSv2:** Required (`HttpTokens=required`)
   - **Hop limit:** `1` (`HttpPutResponseHopLimit=1`) — prevents containers on a bridged Docker network from reaching `169.254.169.254` even if all application-level SSRF guards were bypassed.
   ```bash
   aws ec2 modify-instance-metadata-options \
     --instance-id <INSTANCE_ID> \
     --http-tokens required \
     --http-put-response-hop-limit 1 \
     --http-endpoint enabled
   ```
4. **Security Group:**
   - Inbound: TCP `80` (`0.0.0.0/0`, `::/0`), TCP `443` (`0.0.0.0/0`, `::/0`), TCP `22` (admin IP only; GitHub Actions temporarily authorizes/revokes its own `/32`).
   - Outbound: TCP `80`, `443`, UDP/TCP `53` (or default all outbound if apt/GHCR mirrors require it).

---

## 2. Host Setup (Swap, Docker, Nginx, Certbot)

SSH into the instance and run:

### 2.1 Create 2 GB swap (required for Chromium on 1 GB RAM)

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
echo 'vm.swappiness=20' | sudo tee /etc/sysctl.d/99-swap.conf
sudo sysctl --system
```

### 2.2 Install Docker & Compose plugin

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
  | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
sudo usermod -aG docker "$USER"
```

Log out and log back in so the `docker` group takes effect.

### 2.3 Install Nginx & Certbot

```bash
sudo apt-get install -y nginx certbot python3-certbot-nginx
sudo cp deploy/nginx-websec.conf /etc/nginx/sites-available/websec
sudo ln -sf /etc/nginx/sites-available/websec /etc/nginx/sites-enabled/websec
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx

# Point DNS A/AAAA record for websec.shyit.id.vn to the EC2 IP first, then:
sudo certbot --nginx -d websec.shyit.id.vn --redirect
```

### 2.4 Prepare `~/websec/.env`

```bash
mkdir -p ~/websec/deploy
cp .env.example ~/websec/.env
chmod 600 ~/websec/.env
```

Edit `~/websec/.env` as needed (defaults in `.env.example` are production-ready for `t3.micro`).

---

## 3. Chromium sandbox on Ubuntu 26.04 / 24.04+

WebSec Check runs Chromium with its OS sandbox **enabled** (`chromiumSandbox: true`) inside a hardened container (`pwuser`, `read_only: true`, `cap_drop: [ALL]`). On Ubuntu 26.04 (and 24.04+), two kernel/container interactions prevent Chromium's namespace sandbox from starting unless configured properly:

1. **AppArmor unprivileged userns restriction (`kernel.apparmor_restrict_unprivileged_userns=1`):**
   Ubuntu 26.04 and 24.04 block unprivileged processes under Docker's default `docker-default` AppArmor profile from creating user namespaces (`clone(CLONE_NEWUSER)`).
   - **Our fix:** We ship [`deploy/apparmor/websec-chromium`](../deploy/apparmor/websec-chromium) (`docker-default` plus `userns,`) and [`deploy/install-apparmor.sh`](../deploy/install-apparmor.sh). `docker-compose.yml` applies `apparmor=websec-chromium` and `deploy.yml` installs & verifies the profile (`sudo aa-status | grep -q websec-chromium`) on every deploy.
   - **Why we did NOT disable the sandbox or the global sysctl:** Running `--no-sandbox` would leave Chromium's renderer exposed directly to the container OS when visiting untrusted URLs, and setting `kernel.apparmor_restrict_unprivileged_userns=0` globally would weaken every other process on the host. Scoping `userns,` to the single `websec-chromium` AppArmor profile preserves both protections. (GitHub Actions CI relaxes `apparmor_restrict_unprivileged_userns` only on disposable runner VMs that exclusively load our local test fixtures, whereas production keeps the host sysctl enabled and relies on the dedicated AppArmor profile.)

2. **Seccomp + `cap_drop: [ALL]` (`chroot` syscall):**
   Playwright's upstream seccomp profile only allows `chroot` when the container holds `CAP_SYS_CHROOT`. Because `docker-compose.yml` drops **all** Linux capabilities (`cap_drop: [ALL]`), Chromium's namespace sandbox fails with `Check failed: sys_chroot(...)`.
   - **Our fix:** [`deploy/seccomp-profile.json`](../deploy/seccomp-profile.json) adds an unconditional `{"names":["chroot"],"action":"SCMP_ACT_ALLOW"}` rule while keeping `cap_drop: [ALL]`.
   - **Why this is safe:** Allowing the syscall in seccomp does not grant permission to `chroot` — the Linux kernel still enforces `CAP_SYS_CHROOT` inside the caller's user namespace. Because the container process has no capabilities in its own user namespace, only Chromium's freshly created sandbox user namespace can call `chroot`.

3. **Fail-fast warm-up & healthcheck:**
   On startup, the API eagerly launches Chromium once and reports `browser: "ready" | "error"` and `sandbox: true | false` on `GET /healthz`. Both the Docker healthcheck and `deploy.yml` require `browser == "ready"` and `sandbox == true` or the deployment fails and prints container logs.

---

## 4. AWS IAM OIDC Role & GitHub Secrets

1. Ensure the GitHub OIDC identity provider (`token.actions.githubusercontent.com`, audience `sts.amazonaws.com`) exists in AWS IAM.
2. Create an IAM role (e.g. `gha-websec-deploy`) using:
   - Trust policy: `deploy/iam-trust-policy.json` (replace `<ACCOUNT_ID>`).
     - Note on the `sub` claim: GitHub sends immutable owner/repository IDs in the format `repo:<owner>@<owner_id>/<repo>@<repo_id>:environment:<env>` to prevent repojacking attacks (for this repository: `repo:dargits@221788292/websec-check@1504288391:environment:production`). If you fork this repository, replace `<owner>`, `<owner_id>`, `<repo>`, and `<repo_id>` with your own GitHub account/repository IDs.
   - Inline permission policy: `deploy/iam-permission-policy.json` (replace `<ACCOUNT_ID>` and `<SG_ID>`).
3. In GitHub repository **Settings → Environments**, create an environment named `production` and add these secrets:
   - `AWS_DEPLOY_ROLE_ARN` — ARN of the OIDC role above
   - `AWS_SG_ID` — EC2 Security Group ID (`sg-...`)
   - `SERVER_HOST` — EC2 public IP or hostname
   - `SERVER_USER` — SSH username (e.g. `ubuntu`)
   - `SSH_PRIVATE_KEY` — dedicated deploy SSH private key

The `deploy` job automatically logs in to `ghcr.io` on the EC2 host with `GITHUB_TOKEN` (`packages: read`), pulls the image, and immediately logs out (`docker logout ghcr.io`), so private GHCR packages work on the very first deploy without storing long-lived registry credentials on the server.

---

## 5. Rollback

Every deployment tags the image with its full commit SHA. To roll back to a previous commit `<OLD_SHA>`:

```bash
cd ~/websec
sed -i 's/^IMAGE_TAG=.*/IMAGE_TAG=<OLD_SHA>/' .env
docker compose pull
docker compose up -d
curl -sf http://127.0.0.1:3001/healthz
```

---

## 6. Troubleshooting

- **Container fails to start Chromium ("No usable sandbox" or `sys_chroot`):** The app warms up Chromium at startup with `chromiumSandbox: true` and refuses to fall back to `--no-sandbox` in production. Verify:
  1. `sudo aa-status | grep websec-chromium` shows the profile loaded (re-run `sudo bash deploy/install-apparmor.sh` if missing).
  2. `deploy/seccomp-profile.json` contains the unconditional `chroot` allow rule and sits next to `docker-compose.yml`.
  3. `init: true` is set and `/tmp` tmpfs is `256m`.
  4. Check `curl -s http://127.0.0.1:3001/healthz` and `docker logs --tail=100 websec-check`.
     (Only in local dev environments without user namespaces may you set `CHROMIUM_SANDBOX=false`.)
- **OOM kills:** Confirm 2 GB swap is active (`free -h`), `SCAN_CONCURRENCY=1`, and `mem_limit: 700m` in `docker-compose.yml`.
- **Disk full on 20 GB volume:** Run `docker system prune -af` — Playwright images are ~1.5 GB each; `deploy.yml` prunes old images automatically before pulling.
- **`Not authorized to perform sts:AssumeRoleWithWebIdentity`:** Check that the IAM trust policy `token.actions.githubusercontent.com:sub` matches the exact `sub` claim emitted by GitHub Actions — newer repositories use the immutable ID-based format `repo:<owner>@<owner_id>/<repo>@<repo_id>:environment:production` rather than `repo:<owner>/<repo>:environment:production`. Also verify `aud` is `sts.amazonaws.com`, the `deploy` job has `environment: production` + `id-token: write`, and `AWS_DEPLOY_ROLE_ARN` points to the right role ARN.
- **`/api/ip` shows `127.0.0.1` or `172.18.0.1`:** Verify `proxy_set_header X-Forwarded-For $remote_addr;` is present in `/etc/nginx/sites-available/websec`, `TRUST_PROXY=loopback, uniquelocal` is set (default), and the container port is bound to `127.0.0.1:3001` on the host so only Nginx can reach it over the Docker bridge.

---

## 7. SEO (Post-Deploy)

After deploying to `https://websec.shyit.id.vn`, complete these one-time manual verification steps:

1. **Verify prerendered HTML & HTTP status codes (without JavaScript):**
   ```bash
   curl -sI https://websec.shyit.id.vn/ | grep -iE 'HTTP|location|vary'        # 302 + Vary: Accept-Language, Cookie
   curl -sI https://websec.shyit.id.vn/privacy | grep -iE 'HTTP|location'     # 301 -> /vi/privacy or /en/privacy
   curl -sI https://websec.shyit.id.vn/en/about/ | grep -iE 'HTTP|location'   # 301 -> /en/about
   curl -sI https://websec.shyit.id.vn/en/xyz | grep -iE 'HTTP|x-robots-tag'  # 404 + noindex, nofollow
   curl -s https://websec.shyit.id.vn/en/about | grep -o '<h1[^>]*>[^<]*</h1>'
   ```
2. **Google Search Console:**
   - Add the domain property `websec.shyit.id.vn` and verify ownership via the DNS `TXT` record at your DNS provider.
   - Submit `https://websec.shyit.id.vn/sitemap.xml` under **Indexing → Sitemaps**.
   - Use **URL Inspection** on `/vi`, `/en`, `/vi/privacy`, `/en/privacy`, `/vi/fingerprint`, `/en/fingerprint` to confirm Google sees the prerendered HTML, canonical, `hreflang`, and JSON-LD (`WebApplication`, `FAQPage`, `BreadcrumbList`).
3. **Social link-preview debuggers:**
   - Test `https://websec.shyit.id.vn/vi` and `https://websec.shyit.id.vn/en` (plus `/privacy` and `/fingerprint`) with the Open Graph / Facebook Sharing Debugger, LinkedIn Post Inspector, and X/Twitter Card Validator to verify the `1200×630` `/og/*.png` cards render cleanly.
