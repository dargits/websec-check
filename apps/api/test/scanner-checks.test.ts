import { describe, expect, it } from 'vitest';
import { checkContent } from '../src/scanner/checks/content.js';
import { checkCookies } from '../src/scanner/checks/cookies.js';
import { checkDisclosure } from '../src/scanner/checks/disclosure.js';
import { checkHeaders, parseCsp } from '../src/scanner/checks/headers.js';
import { checkHttps, parseHsts } from '../src/scanner/checks/https.js';
import { isThirdPartyHost, parseSetCookieHeader } from '../src/scanner/collect.js';
import { truncateEvidence, type ScanEvidence } from '../src/scanner/types.js';

function baseEvidence(overrides: Partial<ScanEvidence> = {}): ScanEvidence {
  return {
    requestedUrl: 'https://example.com/',
    finalUrl: 'https://example.com/',
    statusCode: 200,
    redirectChain: [],
    headers: {
      'strict-transport-security': 'max-age=31536000; includeSubDomains',
      'content-security-policy': "default-src 'self'; script-src 'self'; frame-ancestors 'none'",
      'x-frame-options': 'DENY',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
      'permissions-policy': 'camera=(), microphone=()',
      'cross-origin-opener-policy': 'same-origin',
    },
    tls: { isHttps: true },
    httpRedirect: { checked: true, redirectedToHttps: true, status: 301, location: 'https://example.com/' },
    cookies: [],
    subresources: [],
    scripts: [],
    consoleErrors: { count: 0, samples: [] },
    blockedRequests: 0,
    durationMs: 500,
    ...overrides,
  };
}

const byId = <T extends { id: string }>(arr: T[], id: string): T => {
  const found = arr.find((x) => x.id === id);
  if (!found) throw new Error(`Missing finding ${id}`);
  return found;
};

describe('checkHttps', () => {
  it('gives full 25 points for strong HTTPS + redirect + HSTS + includeSubDomains', () => {
    const findings = checkHttps(baseEvidence());
    expect(findings.reduce((s, f) => s + f.points, 0)).toBe(25);
    expect(findings.every((f) => f.status === 'pass')).toBe(true);
  });

  it('gives half points for short HSTS max-age and 0 for missing includeSubDomains', () => {
    const ev = baseEvidence({
      headers: { 'strict-transport-security': 'max-age=86400' },
    });
    const findings = checkHttps(ev);
    expect(byId(findings, 'hsts.present').points).toBe(3.5);
    expect(byId(findings, 'hsts.present').status).toBe('warn');
    expect(byId(findings, 'hsts.subdomains').points).toBe(0);
  });

  it('fails HTTPS when certError is present or page is HTTP', () => {
    const certEv = baseEvidence({
      tls: { isHttps: true, certError: 'net::ERR_CERT_DATE_INVALID' },
      httpRedirect: { checked: false, redirectedToHttps: false },
    });
    const certFindings = checkHttps(certEv);
    expect(byId(certFindings, 'https.enabled').points).toBe(0);
    expect(byId(certFindings, 'https.enabled').status).toBe('fail');
    expect(byId(certFindings, 'hsts.present').points).toBe(0);

    const httpEv = baseEvidence({
      requestedUrl: 'http://example.com/',
      finalUrl: 'http://example.com/',
      tls: { isHttps: false },
      httpRedirect: { checked: false, redirectedToHttps: false },
      headers: {},
    });
    const httpFindings = checkHttps(httpEv);
    expect(httpFindings.reduce((s, f) => s + f.points, 0)).toBe(0);
  });

  it('counts HTTP → HTTPS main navigation upgrade as redirect pass', () => {
    const ev = baseEvidence({
      requestedUrl: 'http://example.com/',
      finalUrl: 'https://example.com/',
      httpRedirect: { checked: false, redirectedToHttps: false },
    });
    const findings = checkHttps(ev);
    expect(byId(findings, 'https.redirect').points).toBe(5);
  });

  it('parseHsts handles edge cases', () => {
    expect(parseHsts(undefined)).toEqual({ present: false, maxAge: null, includeSubDomains: false });
    expect(parseHsts('max-age="15552000"; IncludeSubDomains; preload')).toEqual({
      present: true,
      maxAge: 15552000,
      includeSubDomains: true,
    });
  });
});

describe('checkHeaders', () => {
  it('gives full 35 points for strict security headers', () => {
    const findings = checkHeaders(baseEvidence());
    expect(findings.reduce((s, f) => s + f.points, 0)).toBe(35);
    expect(findings.every((f) => f.status === 'pass')).toBe(true);
  });

  it('deducts CSP points for unsafe-inline (without nonce/hash), wildcard, and unsafe-eval', () => {
    const f1 = byId(
      checkHeaders(
        baseEvidence({ headers: { 'content-security-policy': "script-src 'self' 'unsafe-inline'" } }),
      ),
      'csp.present',
    );
    expect(f1.points).toBe(8);
    expect(f1.status).toBe('warn');

    const f2 = byId(
      checkHeaders(
        baseEvidence({
          headers: { 'content-security-policy': "script-src 'self' 'unsafe-inline' 'nonce-abc123'" },
        }),
      ),
      'csp.present',
    );
    expect(f2.points).toBe(12);

    const f3 = byId(
      checkHeaders(baseEvidence({ headers: { 'content-security-policy': "default-src * 'unsafe-eval'" } })),
      'csp.present',
    );
    expect(f3.points).toBe(6);
  });

  it('accepts either X-Frame-Options or CSP frame-ancestors for clickjacking', () => {
    const viaCsp = byId(
      checkHeaders(baseEvidence({ headers: { 'content-security-policy': "frame-ancestors 'self'" } })),
      'clickjacking',
    );
    expect(viaCsp.points).toBe(7);

    const viaXfo = byId(
      checkHeaders(baseEvidence({ headers: { 'x-frame-options': 'SAMEORIGIN' } })),
      'clickjacking',
    );
    expect(viaXfo.points).toBe(7);

    const wildcardFa = byId(
      checkHeaders(baseEvidence({ headers: { 'content-security-policy': 'frame-ancestors *' } })),
      'clickjacking',
    );
    expect(wildcardFa.points).toBe(0);
  });

  it('penalizes unsafe-url referrer-policy and missing headers', () => {
    const findings = checkHeaders(
      baseEvidence({
        headers: { 'referrer-policy': 'unsafe-url', 'cross-origin-opener-policy': 'unsafe-none' },
      }),
    );
    expect(findings.reduce((s, f) => s + f.points, 0)).toBe(0);
    expect(byId(findings, 'referrer').status).toBe('fail');
    expect(byId(findings, 'nosniff').status).toBe('fail');
    expect(byId(findings, 'permissions').status).toBe('warn');
    expect(byId(findings, 'coop').status).toBe('warn');
  });

  it('parseCsp keeps first duplicate directive per spec', () => {
    const map = parseCsp("script-src 'self'; script-src *");
    expect(map.get('script-src')).toEqual(["'self'"]);
  });
});

describe('checkCookies', () => {
  it('gives full 15 points when no cookies are set', () => {
    const findings = checkCookies(baseEvidence({ cookies: [] }));
    expect(findings.reduce((s, f) => s + f.points, 0)).toBe(15);
  });

  it('scores proportionally and only penalizes HttpOnly on session-like cookies', () => {
    const ev = baseEvidence({
      cookies: [
        { name: 'session_id', domain: 'example.com', secure: true, httpOnly: false, sameSite: 'Lax' },
        { name: 'theme', domain: 'example.com', secure: false, httpOnly: false, sameSite: '' },
      ],
    });
    const findings = checkCookies(ev);
    expect(byId(findings, 'cookies.secure').points).toBe(3); // 1/2 * 6
    expect(byId(findings, 'cookies.httponly').points).toBe(0); // 0/1 * 5 (only session_id judged)
    expect(byId(findings, 'cookies.samesite').points).toBe(2); // 1/2 * 4
  });

  it('marks non-session cookies without HttpOnly as info with full points', () => {
    const ev = baseEvidence({
      cookies: [{ name: 'locale', domain: 'example.com', secure: true, httpOnly: false, sameSite: 'Strict' }],
    });
    const findings = checkCookies(ev);
    expect(byId(findings, 'cookies.httponly').points).toBe(5);
    expect(byId(findings, 'cookies.httponly').status).toBe('info');
  });

  it('parseSetCookieHeader never retains cookie values', () => {
    const parsed = parseSetCookieHeader(
      'auth_token=SUPER_SECRET_VALUE_123; Path=/; Secure; HttpOnly; SameSite=Lax',
      'example.com',
    );
    expect(parsed).toEqual({
      name: 'auth_token',
      domain: 'example.com',
      secure: true,
      httpOnly: true,
      sameSite: 'Lax',
    });
    expect(JSON.stringify(parsed)).not.toContain('SUPER_SECRET_VALUE_123');
  });
});

describe('checkContent', () => {
  it('fails mixed.content when an HTTPS page loads http: subresources', () => {
    const ev = baseEvidence({
      subresources: [
        {
          url: 'http://cdn.example.net/pic.jpg',
          resourceType: 'image',
          scheme: 'http:',
          host: 'cdn.example.net',
          failed: false,
          blocked: false,
        },
      ],
    });
    const findings = checkContent(ev);
    expect(byId(findings, 'mixed.content').points).toBe(0);
    expect(byId(findings, 'mixed.content').status).toBe('fail');
    expect(byId(findings, 'mixed.content').evidence).toContain('http://cdn.example.net/pic.jpg');
  });

  it('scores third-party script hosts across <=3 (5), 4-8 (3), >8 (0) and reports missing SRI', () => {
    const makeScripts = (n: number) =>
      Array.from({ length: n }, (_, i) => ({
        src: `https://host${i}.cdn.test/a.js`,
        host: `host${i}.cdn.test`,
        hasIntegrity: false,
        isThirdParty: true,
      }));

    expect(byId(checkContent(baseEvidence({ scripts: makeScripts(3) })), 'third.party').points).toBe(5);
    expect(byId(checkContent(baseEvidence({ scripts: makeScripts(4) })), 'third.party').points).toBe(3);
    expect(byId(checkContent(baseEvidence({ scripts: makeScripts(8) })), 'third.party').points).toBe(3);
    const f9 = checkContent(baseEvidence({ scripts: makeScripts(9) }));
    expect(byId(f9, 'third.party').points).toBe(0);
    expect(byId(f9, 'third.party.sri').status).toBe('info');
    expect(byId(f9, 'third.party.sri').maxPoints).toBe(0);
  });

  it('emits console.errors as info finding when count > 0', () => {
    const findings = checkContent(
      baseEvidence({ consoleErrors: { count: 2, samples: ['TypeError: x', 'Blocked by CSP'] } }),
    );
    const ce = byId(findings, 'console.errors');
    expect(ce.status).toBe('info');
    expect(ce.maxPoints).toBe(0);
    expect(ce.evidence).toContain('TypeError: x');
  });

  it('isThirdPartyHost recognizes subdomains and multi-part TLDs', () => {
    expect(isThirdPartyHost('www.example.com', 'cdn.example.com')).toBe(false);
    expect(isThirdPartyHost('websec.shyit.id.vn', 'api.shyit.id.vn')).toBe(false);
    expect(isThirdPartyHost('websec.shyit.id.vn', 'other.id.vn')).toBe(true);
    expect(isThirdPartyHost('example.com', 'evil.net')).toBe(true);
  });
});

describe('checkDisclosure', () => {
  it('gives 10 points when no version or powered-by headers are exposed', () => {
    const findings = checkDisclosure(baseEvidence({ headers: { server: 'nginx' } }));
    expect(findings.reduce((s, f) => s + f.points, 0)).toBe(10);
  });

  it('penalizes Server with version and X-Powered-By / X-Generator', () => {
    const findings = checkDisclosure(
      baseEvidence({ headers: { server: 'Apache/2.4.1 (Ubuntu)', 'x-powered-by': 'PHP/5.6' } }),
    );
    expect(byId(findings, 'server.version').points).toBe(0);
    expect(byId(findings, 'powered.by').points).toBe(0);
  });
});

describe('truncateEvidence', () => {
  it('truncates long strings to 300 chars by default', () => {
    const out = truncateEvidence('a'.repeat(500));
    expect(out.length).toBe(300);
    expect(out.endsWith('…')).toBe(true);
  });
});
