/**
 * Local E2E fixture servers (§11):
 *   - 4101 (HTTPS): `good` — strict security headers, secure cookie, no 3p scripts → Grade A
 *   - 4102 (HTTP):  companion HTTP→HTTPS redirect server for `good`
 *   - 4103 (HTTP):  `bad` — no headers, Apache/2.4.1, PHP/5.6, insecure session cookie, 10 3p scripts → Grade F
 *   - 4104 (HTTP):  `redirect-to-internal` — 302 Location: http://169.254.169.254/latest/meta-data/
 */
import http from 'node:http';
import https from 'node:https';
import { generateSelfSignedCert } from './self-signed.mjs';

export const FIXTURE_PORTS = {
  goodHttps: 4101,
  goodHttpRedirect: 4102,
  badHttp: 4103,
  redirectInternal: 4104,
};

const { key, cert } = generateSelfSignedCert('127.0.0.1');

const goodHttpsServer = https.createServer({ key, cert }, (_req, res) => {
  res.writeHead(200, {
    'content-type': 'text/html; charset=utf-8',
    'strict-transport-security': 'max-age=63072000; includeSubDomains',
    'content-security-policy': "default-src 'self'; script-src 'self'; frame-ancestors 'none'",
    'x-frame-options': 'DENY',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    'permissions-policy': 'camera=(), microphone=(), geolocation=()',
    'cross-origin-opener-policy': 'same-origin',
    'set-cookie': 'sid=demo; Path=/; Secure; HttpOnly; SameSite=Lax',
  });
  res.end('<!doctype html><html lang="vi"><body><h1>Good Fixture</h1></body></html>');
});

const goodRedirectServer = http.createServer((req, res) => {
  res.writeHead(301, { location: `https://127.0.0.1:${FIXTURE_PORTS.goodHttps}${req.url || '/'}` });
  res.end();
});

const badServer = http.createServer((_req, res) => {
  res.writeHead(200, {
    'content-type': 'text/html; charset=utf-8',
    server: 'Apache/2.4.1',
    'x-powered-by': 'PHP/5.6',
    'set-cookie': 'session_token=weak; Path=/',
  });
  const thirdPartyScripts = Array.from(
    { length: 10 },
    (_, i) => `<script src="https://tracker${i}.invalid/app.js"></script>`,
  ).join('\n');
  res.end(`<!doctype html><html><body><h1>Bad Fixture</h1>${thirdPartyScripts}</body></html>`);
});

const redirectInternalServer = http.createServer((_req, res) => {
  res.writeHead(302, { location: 'http://169.254.169.254/latest/meta-data/' });
  res.end();
});

await Promise.all([
  new Promise((r) => goodHttpsServer.listen(FIXTURE_PORTS.goodHttps, '127.0.0.1', r)),
  new Promise((r) => goodRedirectServer.listen(FIXTURE_PORTS.goodHttpRedirect, '127.0.0.1', r)),
  new Promise((r) => badServer.listen(FIXTURE_PORTS.badHttp, '127.0.0.1', r)),
  new Promise((r) => redirectInternalServer.listen(FIXTURE_PORTS.redirectInternal, '127.0.0.1', r)),
]);

console.log('E2E fixture servers listening on ports 4101-4104');

const shutdown = () => {
  goodHttpsServer.close();
  goodRedirectServer.close();
  badServer.close();
  redirectInternalServer.close();
  process.exit(0);
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
