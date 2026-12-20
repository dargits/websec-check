import { describe, expect, it } from 'vitest';
import { checkIp, checkUrl, withDefaultScheme, type PolicyOptions } from '../src/security/url-policy.js';

const policy: PolicyOptions = { allowedPorts: [80, 443], blockedHosts: [], allowLoopback: false };

describe('url-policy: required bypass attempts are rejected (§6)', () => {
  const rejected = [
    'http://127.0.0.1',
    'http://localhost',
    'http://LOCALHOST.',
    'http://foo.localhost',
    'http://0.0.0.0',
    'http://0',
    'http://[::1]',
    'http://[::]',
    'http://[::ffff:127.0.0.1]',
    'http://[::ffff:7f00:1]',
    'http://2130706433',
    'http://0x7f000001',
    'http://0177.0.0.1',
    'http://127.1',
    'http://10.0.0.1',
    'http://172.16.5.5',
    'http://192.168.1.1',
    'http://100.64.0.1',
    'http://169.254.169.254/latest/meta-data/',
    'http://[fd00:ec2::254]',
    'http://metadata.google.internal',
    'http://intranet',
    'http://user:pass@example.com',
    'https://example.com:8443',
    'ftp://example.com',
    'file:///etc/passwd',
    'gopher://example.com',
    'javascript:alert(1)',
    'data:text/html,hi',
  ];
  it.each(rejected)('rejects %s', (input) => {
    const v = checkUrl(input, policy);
    expect(v.ok).toBe(false);
    if (!v.ok) expect(v.reason.length).toBeGreaterThan(0);
  });
});

describe('url-policy: extra hardening cases', () => {
  const rejected = [
    'http://127.0.0.1.',
    'http://127.255.255.254',
    'http://[0:0:0:0:0:ffff:7f00:1]',
    'http://[::ffff:a9fe:a9fe]', // mapped 169.254.169.254
    'http://[::127.0.0.1]', // IPv4-compatible (deprecated) — not global unicast
    'http://[fe80::1]',
    'http://[fc00::1]',
    'http://[64:ff9b::7f00:1]', // NAT64 embedding 127.0.0.1
    'http://[2002:7f00:1::]', // 6to4 embedding 127.0.0.1
    'http://[2001::1]', // Teredo
    'http://[2001:db8::1]', // documentation
    'http://[ff02::1]',
    'http://224.0.0.1',
    'http://255.255.255.255',
    'http://198.18.0.1',
    'http://192.0.2.1',
    'http://0x0a.0.0.1',
    'http://012.0.0.1',
    'http://169.254.1.1',
    'http://foo.local',
    'http://foo.internal',
    'http://router.home.arpa',
    'http://:pass@example.com',
    'http://example.com:22',
    'ws://example.com',
    'vbscript:msgbox(1)',
    '',
    '   ',
    `https://example.com/${'a'.repeat(2048)}`,
  ];
  it.each(rejected)('rejects %s', (input) => {
    expect(checkUrl(input, policy).ok).toBe(false);
  });

  it('distinguishes INVALID_URL from URL_NOT_ALLOWED', () => {
    const invalid = checkUrl('http://exa mple.com', policy);
    expect(invalid.ok === false && invalid.code).toBe('INVALID_URL');
    const notAllowed = checkUrl('http://10.0.0.1', policy);
    expect(notAllowed.ok === false && notAllowed.code).toBe('URL_NOT_ALLOWED');
  });

  it('applies the operator denylist as suffix match', () => {
    const p = { ...policy, blockedHosts: ['evil.com'] };
    expect(checkUrl('https://evil.com', p).ok).toBe(false);
    expect(checkUrl('https://a.b.evil.com', p).ok).toBe(false);
    expect(checkUrl('https://notevil.com', p).ok).toBe(true);
  });
});

describe('url-policy: WHATWG normalization of numeric hosts', () => {
  it.each([
    ['http://2130706433', '127.0.0.1'],
    ['http://0x7f000001', '127.0.0.1'],
    ['http://0177.0.0.1', '127.0.0.1'],
    ['http://127.1', '127.0.0.1'],
    ['http://0', '0.0.0.0'],
  ])('%s is parsed as %s', (input, expected) => {
    expect(new URL(input).hostname).toBe(expected);
  });
});

describe('url-policy: accepted URLs', () => {
  it.each([
    'https://example.com',
    'http://example.com/path?q=1',
    'https://93.184.215.14',
    'https://[2606:4700::1]',
  ])('accepts %s', (input) => {
    expect(checkUrl(input, policy).ok).toBe(true);
  });

  it('normalizes the result', () => {
    const v = checkUrl('  HTTPS://Example.COM./a#frag ', policy);
    expect(v.ok).toBe(true);
    if (v.ok) {
      expect(v.hostname).toBe('example.com');
      expect(v.port).toBe(443);
      expect(v.url.hash).toBe('');
      expect(v.ip).toBeNull();
    }
  });

  it('adds https:// to bare hosts but never to real schemes', () => {
    expect(withDefaultScheme('example.com/x')).toBe('https://example.com/x');
    expect(withDefaultScheme('example.com:443')).toBe('https://example.com:443');
    expect(withDefaultScheme('javascript:alert(1)')).toBe('javascript:alert(1)');
    expect(checkUrl('example.com', policy).ok).toBe(true);
  });
});

describe('url-policy: test-only loopback escape hatch', () => {
  const testPolicy = { ...policy, allowLoopback: true };
  it('allows loopback only', () => {
    expect(checkUrl('http://127.0.0.1', testPolicy).ok).toBe(true);
    expect(checkUrl('http://localhost', testPolicy).ok).toBe(true);
    expect(checkUrl('http://[::1]', testPolicy).ok).toBe(true);
    expect(checkUrl('http://169.254.169.254', testPolicy).ok).toBe(false);
    expect(checkUrl('http://10.0.0.1', testPolicy).ok).toBe(false);
    expect(checkUrl('http://0.0.0.0', testPolicy).ok).toBe(false);
  });
});

describe('checkIp', () => {
  it.each(['8.8.8.8', '1.1.1.1', '2606:4700:4700::1111'])('allows public %s', (ip) => {
    expect(checkIp(ip, policy).ok).toBe(true);
  });
  it.each(['169.254.169.254', 'fd00:ec2::254', '::ffff:10.0.0.1', 'not-an-ip', '100.100.100.200'])(
    'rejects %s',
    (ip) => {
      expect(checkIp(ip, policy).ok).toBe(false);
    },
  );
});
