# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in **WebSec Check** — especially an SSRF bypass, egress proxy escape, XSS in scanned-site rendering, or visitor IP logging — please report it responsibly instead of opening a public issue:

- **GitHub Security Advisories:** Use the "Report a vulnerability" button in the Security tab of `dargits/websec-check`.
- Include reproduction steps, impact, and (if possible) a minimal proof of concept.

We aim to acknowledge reports within 72 hours and release a fix promptly.

## Security & Privacy Guarantees

- **Passive scanning only:** WebSec Check never performs active vulnerability testing, fuzzing, port scanning, or crawling.
- **4-layer SSRF defense:** URL/IP allowlist, DNS pre-validation, in-process egress proxy connecting directly to validated IPs (anti-DNS-rebinding), and hardened EC2 deployment (no IAM role, IMDSv2 hop limit 1).
- **No visitor IP storage:** Visitor IPs are redacted from pino logs and `/api/ip` has Nginx `access_log off;`. WebRTC checks run entirely client-side.
- **No cookie value storage:** Only cookie metadata (`name`, `domain`, `secure`, `httpOnly`, `sameSite`) is inspected; values are discarded immediately.
- **XSS-safe rendering:** All scanned-site data is rendered strictly as text (`dangerouslySetInnerHTML` is banned by ESLint).
