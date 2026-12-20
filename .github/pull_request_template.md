## Summary

- What does this PR change and why?

## Related Issues

- Closes #

## Verification

- [ ] `npm run format:check`
- [ ] `npm run lint`
- [ ] `npm run typecheck`
- [ ] `npm test` (including `dogfood.test.ts` Grade A 100/100)
- [ ] `npm run build`
- [ ] `npm run test:e2e`

## Security & Privacy Checklist

- [ ] SSRF defense (`url-policy`, `safe-dns`, `egress-proxy`) is unchanged or strengthened
- [ ] Chromium sandbox (`chromiumSandbox: true`) remains enabled in production
- [ ] Strict CSP preserved (no `unsafe-inline`/`unsafe-eval`, no external fonts/CDNs/analytics)
- [ ] All user-facing strings updated in both `vi.ts` and `en.ts` (if UI changed)
- [ ] No visitor IPs, cookie values, or scanned HTML logged or stored
