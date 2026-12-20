import { describe, expect, it } from 'vitest';
import { gradeForScore, scoreEvidence } from '../src/scanner/scoring.js';
import type { ScanEvidence } from '../src/scanner/types.js';

const ALL_SCORED_IDS = [
  'https.enabled',
  'https.redirect',
  'hsts.present',
  'hsts.subdomains',
  'csp.present',
  'clickjacking',
  'nosniff',
  'referrer',
  'permissions',
  'coop',
  'cookies.secure',
  'cookies.httponly',
  'cookies.samesite',
  'mixed.content',
  'third.party',
  'server.version',
  'powered.by',
];

describe('gradeForScore boundaries', () => {
  it.each([
    [100, 'A'],
    [90, 'A'],
    [89, 'B'],
    [80, 'B'],
    [79, 'C'],
    [65, 'C'],
    [64, 'D'],
    [50, 'D'],
    [49, 'F'],
    [0, 'F'],
  ] as const)('score %i → grade %s', (score, expected) => {
    expect(gradeForScore(score)).toBe(expected);
  });
});

describe('scoreEvidence', () => {
  it('produces 100/A for a hardened HTTPS site and covers all scored finding IDs', () => {
    const good: ScanEvidence = {
      requestedUrl: 'https://good.example/',
      finalUrl: 'https://good.example/',
      statusCode: 200,
      redirectChain: [],
      headers: {
        'strict-transport-security': 'max-age=63072000; includeSubDomains',
        'content-security-policy': "default-src 'self'; script-src 'self'; frame-ancestors 'none'",
        'x-frame-options': 'DENY',
        'x-content-type-options': 'nosniff',
        'referrer-policy': 'no-referrer',
        'permissions-policy': 'camera=(), microphone=(), geolocation=()',
        'cross-origin-opener-policy': 'same-origin',
      },
      tls: { isHttps: true },
      httpRedirect: {
        checked: true,
        redirectedToHttps: true,
        status: 301,
        location: 'https://good.example/',
      },
      cookies: [{ name: 'sid', domain: 'good.example', secure: true, httpOnly: true, sameSite: 'Lax' }],
      subresources: [],
      scripts: [],
      consoleErrors: { count: 0, samples: [] },
      blockedRequests: 0,
      durationMs: 320,
    };

    const result = scoreEvidence(good, '2026-01-01T00:00:00.000Z');
    expect(result.score).toBe(100);
    expect(result.grade).toBe('A');
    expect(result.groups.reduce((s, g) => s + g.maxPoints, 0)).toBe(100);
    const ids = new Set(result.findings.map((f) => f.id));
    for (const id of ALL_SCORED_IDS) expect(ids.has(id)).toBe(true);
  });

  it('produces F for an insecure site with all issues', () => {
    const bad: ScanEvidence = {
      requestedUrl: 'https://bad.example/',
      finalUrl: 'https://bad.example/',
      statusCode: 200,
      redirectChain: [],
      headers: {
        server: 'Apache/2.4.1',
        'x-powered-by': 'PHP/5.6',
      },
      tls: { isHttps: true, certError: 'ERR_CERT_AUTHORITY_INVALID' },
      httpRedirect: { checked: true, redirectedToHttps: false },
      cookies: [{ name: 'sess_token', domain: 'bad.example', secure: false, httpOnly: false, sameSite: '' }],
      subresources: [
        {
          url: 'http://bad.example/img.png',
          resourceType: 'image',
          scheme: 'http:',
          host: 'bad.example',
          failed: false,
          blocked: false,
        },
      ],
      scripts: Array.from({ length: 10 }, (_, i) => ({
        src: `https://tracker${i}.test/t.js`,
        host: `tracker${i}.test`,
        hasIntegrity: false,
        isThirdParty: true,
      })),
      consoleErrors: { count: 1, samples: ['Uncaught Error'] },
      blockedRequests: 2,
      durationMs: 1200,
    };

    const result = scoreEvidence(bad);
    expect(result.score).toBe(0);
    expect(result.grade).toBe('F');
    expect(result.blockedRequests).toBe(2);
    expect(result.findings.some((f) => f.id === 'third.party.sri')).toBe(true);
    expect(result.findings.some((f) => f.id === 'console.errors')).toBe(true);
  });
});
