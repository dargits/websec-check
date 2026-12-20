# Changelog

All notable changes to **WebSec Check** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-20

### Added

- **Passive Website Security Scanner (`/:lang`, `/:lang/r/:id`):**
  - Real-browser scanning via Playwright Chromium with one isolated `BrowserContext` per scan and `p-queue` concurrency control.
  - 100-point scoring engine (grades **A–F**) across 5 categories: HTTPS/HSTS (25), Security Headers (35), Cookies (15), Mixed Content & Third-Party Scripts (15), and Information Disclosure (10).
  - Beginner-friendly Vietnamese & English explanations plus copy-paste remediation snippets for Nginx, Apache, and Express.
  - Shareable in-memory reports (`/r/:id`, 24-hour LRU TTL) and JSON export.
- **Browser Privacy Check (`/:lang/privacy`):**
  - Public IP, IPv4/IPv6, country, and ISP/ASN lookup via local DB-IP Lite `.mmdb` databases (`GET /api/ip`).
  - Client-side WebRTC ICE candidate inspection (mDNS, local IP exposure, STUN `srflx` vs HTTP IP leak detection).
  - Timezone vs IP country consistency check with deprecated IANA alias resolution (e.g. `Asia/Saigon` → `Asia/Ho_Chi_Minh`) and live UTC offset fallback.
- **Browser Fingerprint Privacy Report (`/:lang/fingerprint`):**
  - 100% client-side privacy education report covering Browser/OS, Locale, Screen, Hardware, Canvas 2D, WebGL, OfflineAudioContext, ~50 fonts, privacy settings, network, and neutral automation signals.
  - Transparent heuristic trackability estimate (High / Medium / Low), consistency checklist, optional opt-in local comparison, and privacy-hardening guidance.
- **Responsive Dark-First UI & Bilingual Support (VI / EN):**
  - Dark & light themes with zero-FOUC initialization, self-hosted Inter & JetBrains Mono fonts, accessible components, subtle CSS animations respecting `prefers-reduced-motion`, and Back-to-Top button.
  - Locale-prefixed URLs (`/vi/...`, `/en/...`) with `lang` cookie persistence and legacy route redirects.
- **Build-Time SSR Prerendering & SEO:**
  - `react-dom/server` prerendering for all static VI/EN routes and localized 404 pages with `hydrateRoot`, font preloads, per-page metadata, canonical/hreflang tags, Open Graph + Twitter cards (`1200×630` self-hosted PNGs), JSON-LD (`WebApplication`, `FAQPage`, `BreadcrumbList`, `Person`), `sitemap.xml`, `robots.txt`, and `manifest.webmanifest`.
  - Server-side HTTP `302` (`/` with `Vary: Accept-Language, Cookie`), `301` (legacy paths & trailing slashes), and real HTTP `404` responses.
- **Testing & CI/CD:**
  - 224 Vitest unit/integration tests (including 80+ SSRF policy tests, egress proxy integration tests, and Grade A 100/100 self-dogfooding) and 22 Playwright E2E tests.
  - GitHub Actions CI, CodeQL, Dependabot, and AWS OIDC production deployment with temporary SSH ingress rules.

### Security

- **4-Layer SSRF Defense:** WHATWG URL normalization + strict IPv4/IPv6 public unicast allowlist, full DNS validation, in-process egress proxy connecting directly to validated IPs (anti-DNS-rebinding, 150 connections / 15 MB per scan), and hardened EC2 infrastructure (no IAM role, IMDSv2 hop limit 1).
- **Hardened Chromium Sandbox on Ubuntu 26.04 / 24.04+:** `chromiumSandbox: true`, non-root `pwuser`, `read_only: true`, `cap_drop: [ALL]`, dedicated AppArmor profile (`websec-chromium`), custom seccomp profile, and fail-fast `/healthz` warm-up check.
- **Strict Self-Protection & Privacy:** Helmet strict CSP (`default-src 'self'`, no `unsafe-inline`/`unsafe-eval`), plain-text rendering of all scanned data, `TRUST_PROXY` scoped to Docker bridge + Nginx `$remote_addr` overwrite, Pino IP redaction, and `access_log off` for `/api/ip`.

[1.0.0]: https://github.com/dargits/websec-check/releases/tag/v1.0.0
