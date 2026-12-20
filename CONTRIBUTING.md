# Contributing to WebSec Check

Thank you for your interest in contributing! Please read these short guidelines before opening a Pull Request.

## Local Setup

Requires **Node.js 26 LTS** (see `.nvmrc`).

```bash
npm ci
npx playwright install chromium
npm run build -w @websec/shared
```

Run the API and web dev servers in separate terminals:

```bash
npm run dev:api   # http://127.0.0.1:3001
npm run dev:web   # http://127.0.0.1:5173
```

## Required Checks Before Opening a PR

All of the following must pass with zero warnings:

```bash
npm run format:check  # Prettier
npm run lint          # ESLint (--max-warnings=0)
npm run typecheck     # TypeScript strict across all workspaces
npm test              # Vitest unit & integration tests (including dogfooding)
npm run build         # Shared + Web (SSR prerender + sitemap) + API
npm run test:e2e      # Playwright E2E suite
```

## Commit & Branch Conventions

- Follow [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `test:`, `docs:`, `chore:`, `ci:`.
- Branch from `main` and open a Pull Request — never push directly to `main` (merges to `main` deploy to production).
- Keep user-facing text translated in **both Vietnamese and English** (`apps/web/src/i18n/vi.ts` and `en.ts`); code, comments, and developer docs are in English.

## Non-Negotiable Security & Privacy Rules

PRs that weaken any of the following will not be accepted:

1. **SSRF Defense:** Never weaken `url-policy.ts`, `safe-dns.ts`, or `egress-proxy.ts`. Never allow `SSRF_TEST_ALLOW_LOOPBACK=true` outside `NODE_ENV=test`.
2. **Chromium Sandbox:** Never disable `chromiumSandbox: true` in production or add `--no-sandbox` to production Docker/runtime config.
3. **Strict CSP & XSS Safety:** Never add `unsafe-inline` / `unsafe-eval` to `script-src`, never load external fonts/CDNs/analytics, never use `dangerouslySetInnerHTML`, and always render scanned-site data as plain text.
4. **Zero Data Retention:** Never log visitor IPs, cookie values, or scanned page content, and never upload client-side WebRTC/fingerprint data to the server.
5. **Passive Only:** Do not add active vulnerability testing (payload injection, fuzzing, port scanning, brute-forcing) or site crawling.

To report a security vulnerability privately, see [`SECURITY.md`](SECURITY.md).
