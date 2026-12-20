<p align="center">
  <img src="apps/web/public/og/home-en.png" alt="WebSec Check — Free Website Security Checker" width="840" />
</p>

<p align="center">
  <a href="https://github.com/dargits/websec-check/actions/workflows/ci.yml"><img src="https://github.com/dargits/websec-check/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://github.com/dargits/websec-check/actions/workflows/codeql.yml"><img src="https://github.com/dargits/websec-check/actions/workflows/codeql.yml/badge.svg" alt="CodeQL" /></a>
  <a href="https://github.com/dargits/websec-check/actions/workflows/deploy.yml"><img src="https://github.com/dargits/websec-check/actions/workflows/deploy.yml/badge.svg" alt="Deploy" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-22c55e.svg" alt="License: MIT" /></a>
  <a href="https://websec.shyit.id.vn"><img src="https://img.shields.io/badge/Live_Demo-websec.shyit.id.vn-22d3ee.svg" alt="Live Demo" /></a>
</p>

<p align="center">
  <a href="README.md">Tiếng Việt</a> | <strong>English</strong>
</p>

# WebSec Check

> Open-source passive website security scanner (**A–F**), browser privacy checker (public IP, WebRTC leak test, timezone consistency), and client-side browser fingerprint report.

- **Live Demo:** https://websec.shyit.id.vn
- **Author:** Bàn Hữu Sự ([@dargits](https://github.com/dargits))
- **License:** [MIT](LICENSE) · **Docs:** [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

---

## Technical Highlights

- **4-Layer SSRF Defense:** In-process egress proxy resolves DNS once and opens TCP sockets directly to validated public IPs — defeating DNS rebinding, internal redirects, and cloud metadata access — see [§3 4-Layer SSRF Defense](#3-4-layer-ssrf-defense).
- **Chromium OS Sandbox Enabled on Ubuntu 26.04:** Keeps `chromiumSandbox: true` and `cap_drop: [ALL]` via a dedicated AppArmor profile (`websec-chromium`) and seccomp profile instead of disabling the sandbox or weakening host sysctl — see [Chromium Sandbox on Ubuntu 26.04](#chromium-sandbox-on-ubuntu-2604-and-2404) & [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md#3-chromium-sandbox-on-ubuntu-2604--2404).
- **Hardened AWS OIDC Deployments:** Zero static AWS credentials; uses GitHub OIDC with immutable ID-based `sub` claim (prevents repojacking) and a temporary SSH port 22 rule always revoked in `if: always()` — see [§6 Production Deployment](#6-production-deployment) & [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md#4-github-actions-oidc--secrets).
- **Zero Data Retention:** No database, no analytics, visitor IPs redacted in Pino logs and excluded from Nginx `access_log` on `/api/ip`, no cookie values or scanned HTML stored; scan results live in RAM for at most 24 hours — see [§7 Limitations & Roadmap](#7-limitations--roadmap) & [`SECURITY.md`](SECURITY.md).
- **Prerendered Bilingual SEO (VI / EN):** Build-time SSR prerendering (`react-dom/server` + `hydrateRoot`) for all public routes, with `hreflang`, canonical URLs, JSON-LD, `sitemap.xml`, `1200×630` OG cards, and proper HTTP 302/301/404 status codes — see [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md#7-seo-post-deploy).
- **224 Unit/Integration Tests (Vitest) + 22 E2E Tests (Playwright):** Covers SSRF bypasses, A–F scoring, WebRTC classification, fingerprint analysis, JS-disabled SSR SEO, and self-dogfooding at **Grade A (100/100)** — see [§5 Local Development & Testing](#5-local-development--testing).

---

## 1. What Problem Does WebSec Check Solve?

Many small websites work fine on the surface while accidentally shipping without critical browser-level security headers (CSP, HSTS), secure cookie flags (`Secure`, `HttpOnly`, `SameSite`), or clean HTTPS subresources (mixed content), or while leaking server versions (`Server`, `X-Powered-By`). On the visitor side, many VPN/proxy users assume their real IP is hidden while WebRTC quietly leaks it.

**WebSec Check** provides 3 free, zero-account tools in **Vietnamese and English**:

| Page                                   | What It Does                                                                                                                                                                                                        | Where It Runs             |
| :------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :------------------------ |
| **`/` Website Scan**                   | Opens a URL in a real headless browser (Playwright Chromium), inspects HTTPS, security headers, cookies, mixed content, third-party scripts, and version disclosure → **A–F** grade with Nginx/Apache/Express fixes | Server                    |
| **`/privacy` Browser Privacy**         | Shows public IP, country/ISP, runs a **WebRTC leak test** (local IP / mDNS / STUN `srflx` vs HTTP IP), and checks timezone consistency → ✅ Safe / ⚠️ Leak verdict with remediation steps                           | Mostly in visitor browser |
| **`/fingerprint` Browser Fingerprint** | Privacy-education report inspecting permission-free browser signals (Canvas 2D, WebGL, Audio, ~50 fonts, consistency checks, automation flags) and transparent trackability estimate — zero server uploads          | 100% in visitor browser   |

### Screenshots

|                   Home (EN, Dark, 1280px)                    |                     Scan Result `/r/:id`                      |                     Browser Privacy `/privacy`                     |                         Browser Fingerprint `/fingerprint`                         |
| :----------------------------------------------------------: | :-----------------------------------------------------------: | :----------------------------------------------------------------: | :--------------------------------------------------------------------------------: |
| ![WebSec Check Home (EN)](docs/images/home-en-dark-1280.png) | ![WebSec Check Scan Result](docs/images/result-dark-1280.png) | ![WebSec Check Browser Privacy](docs/images/privacy-dark-1280.png) | ![WebSec Check Browser Fingerprint (EN)](docs/images/fingerprint-en-dark-1280.png) |

More Light theme, Vietnamese, and mobile (390px) screenshots are available in [`docs/images/`](docs/images/).

---

## 2. Architecture

```mermaid
flowchart LR
    User["Visitor Browser"] -->|HTTPS 443| Nginx["Host Nginx + Let's Encrypt"]
    Nginx -->|HTTP 127.0.0.1:3001| API["Express 5 API + SPA (Docker, pwuser)"]
    API --> Queue["p-queue + LRU Cache (RAM only)"]
    Queue --> Browser["Playwright Chromium (1 BrowserContext / scan)"]
    Browser --> Proxy["Egress Proxy (127.0.0.1, SSRF Guard)"]
    Proxy -->|TCP to validated public IP| Target["Target Website"]
    API --> GeoIP["DB-IP Lite (.mmdb local)"]
```

---

## 3. 4-Layer SSRF Defense

Because the server visits untrusted user-supplied URLs, **SSRF prevention** is the top security invariant:

1. **Layer 1 — Pure URL & IP Policy (`apps/api/src/security/url-policy.ts`):** Parses with WHATWG `URL` (normalizing decimal/hex/octal IPs such as `2130706433`, `0x7f000001`, `0177.0.0.1`, `127.1`), permits `http:`/`https:` only, rejects credentials in URLs, restricts ports to `ALLOWED_PORTS` (`80,443`), unwraps IPv4-mapped IPv6 (`::ffff:127.0.0.1`), allows public `unicast` ranges only (IPv6 `2000::/3`), blocks internal hostnames (`localhost`, `*.local`, `*.internal`, single-label hosts), and explicitly denylists cloud metadata (`169.254.169.254`, `fd00:ec2::254`).
2. **Layer 2 — Full DNS Validation (`apps/api/src/security/safe-dns.ts`):** Resolves with `dns.promises.lookup(..., { all: true })` and rejects the target if **any** returned address is non-public.
3. **Layer 3 — In-Process Egress Proxy (`apps/api/src/security/egress-proxy.ts`):** The real enforcement point for all Chromium traffic (including redirects, iframes, images, fetch/XHR, WebSockets) and HTTP→HTTPS redirect checks. Resolves DNS **once**, validates every address, and connects TCP sockets directly to the **validated IP** (defeating DNS rebinding). Enforces per-scan caps of 150 connections and 15 MB transferred.
4. **Layer 4 — Infrastructure (`docs/DEPLOYMENT.md`):** Dedicated EC2 instance with **no IAM role**, **IMDSv2 required** with **hop limit = 1**, non-root container (`pwuser`), `read_only: true` (`/tmp` tmpfs 256 MB), `cap_drop: [ALL]`, Chromium OS sandbox explicitly enabled (`chromiumSandbox: true`; `CHROMIUM_SANDBOX=false` is dev-only and rejected in `NODE_ENV=production`) backed by the `websec-chromium` AppArmor profile and custom seccomp profile.

### Chromium Sandbox on Ubuntu 26.04 (and 24.04+)

Ubuntu 26.04 (and 24.04+) enables `kernel.apparmor_restrict_unprivileged_userns=1` by default, preventing unprivileged processes from creating user namespaces for Chromium's sandbox. Rather than passing `--no-sandbox` or disabling the host sysctl globally, WebSec Check uses:

- **AppArmor (`deploy/apparmor/websec-chromium`):** Based on `docker-default` with `userns,` scoped solely to the WebSec Check container (installed and verified automatically via `deploy/install-apparmor.sh` in `deploy.yml`).
- **Seccomp (`deploy/seccomp-profile.json`) + `cap_drop: [ALL]`:** Adds an unconditional `chroot` allow rule so Chromium's namespace sandbox succeeds while keeping `cap_drop: [ALL]` (safe because the kernel still requires `CAP_SYS_CHROOT` inside the caller's user namespace, which only Chromium's sandbox namespace holds).
- **Fail-fast `/healthz`:** The API warms up Chromium at startup and reports `browser: "ready" | "error"` and `sandbox: true | false`; deployments fail unless `browser == "ready"` and `sandbox == true`.

---

## 4. Scoring Methodology (100 Points)

| Category             | Points | Checks                                                                                                                                                                           |
| :------------------- | :----: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **HTTPS**            | **25** | `https.enabled` (10), `https.redirect` (5), `hsts.present` ≥ 6 months (7; half if shorter), `hsts.subdomains` (3)                                                                |
| **Security Headers** | **35** | `csp.present` (12; −4 for `'unsafe-inline'` without nonce/hash or `*`, −2 for `'unsafe-eval'`), `clickjacking` (7), `nosniff` (5), `referrer` (4), `permissions` (4), `coop` (3) |
| **Cookies**          | **15** | `cookies.secure` (6), `cookies.httponly` for session/auth-like cookies (5), `cookies.samesite` (4). No cookies → full points                                                     |
| **Content**          | **15** | `mixed.content` (10), `third.party` script hosts: ≤3 → 5, 4–8 → 3, >8 → 0. Missing SRI & console errors are `info` (0 pts)                                                       |
| **Info Disclosure**  | **10** | `server.version` (5), `powered.by` / `X-Generator` / `X-AspNet-Version` (5)                                                                                                      |

**Grades:** **A** ≥ 90 · **B** ≥ 80 · **C** ≥ 65 · **D** ≥ 50 · **F** < 50.

---

## 5. Local Development & Testing

Requirement: **Node.js 26 LTS** (see `.nvmrc`).

```bash
# Install dependencies & Playwright Chromium
npm ci
npx playwright install chromium

# (Optional) Download DB-IP Lite databases for /api/ip
node scripts/download-geoip.mjs

# Build shared types & start dev servers (2 terminals)
npm run build -w @websec/shared
npm run dev:api   # API at http://127.0.0.1:3001
npm run dev:web   # Vite dev server at http://127.0.0.1:5173
```

### Quality & Test Scripts

```bash
npm run lint          # ESLint (--max-warnings=0)
npm run format:check  # Prettier
npm run typecheck     # Strict TypeScript across all workspaces
npm test              # Vitest (224 tests: SSRF, scanner, scoring, API, WebRTC, fingerprint, SEO, dogfooding)
npm run build         # Build shared + web (SSR prerender + sitemap) + api
npm run test:e2e      # Playwright E2E (22 tests against local fixtures: good, bad, redirect-to-internal)
```

---

## 6. Production Deployment

See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for the full EC2 setup guide. CI/CD runs via GitHub Actions → GHCR → AWS OIDC → temporary SSH port 22 rule → `docker compose pull && up -d` → revoke port 22 (`if: always()`).

### Required GitHub Secrets (`production` Environment)

- `AWS_DEPLOY_ROLE_ARN` — IAM Role ARN for OIDC (see `deploy/iam-trust-policy.json` & `deploy/iam-permission-policy.json`)
- `AWS_SG_ID` — EC2 Security Group ID
- `SERVER_HOST` — EC2 public IP or hostname
- `SERVER_USER` — SSH username (e.g. `ubuntu`)
- `SSH_PRIVATE_KEY` — Dedicated deploy SSH private key

---

## 7. Limitations & Roadmap

**Non-goals (strictly out of scope):**

- No active vulnerability testing (no payload injection, fuzzing, port scanning, directory brute-forcing, or login attempts).
- No site crawling (loads exactly one page plus one plain-HTTP redirect check).
- No user accounts, no database, no analytics, no storing visitor IPs or cookie values.

**Planned future work:**

- DNS leak test on `/privacy`.
- Client-side score comparison across scans in the same browser.

---

## 8. Attribution

Country and ASN geolocation on `/privacy` is powered by **DB-IP Lite** under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): [IP Geolocation by DB-IP](https://db-ip.com).
