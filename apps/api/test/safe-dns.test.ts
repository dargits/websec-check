import { afterEach, describe, expect, it, vi } from 'vitest';
import { pickResolver, resolveAndValidate, type Resolver } from '../src/security/safe-dns.js';
import type { PolicyOptions } from '../src/security/url-policy.js';

const policy: PolicyOptions = { allowedPorts: [80, 443], blockedHosts: [], allowLoopback: false };

const fakeResolver =
  (table: Record<string, string[]>): Resolver =>
  async (host) => {
    const ips = table[host];
    if (!ips) throw Object.assign(new Error('ENOTFOUND'), { code: 'ENOTFOUND' });
    return ips.map((address) => ({ address, family: address.includes(':') ? 6 : 4 }));
  };

describe('safe-dns', () => {
  const resolver = fakeResolver({
    'public.example': ['93.184.215.14', '2606:2800:21f:cb07:6820:80da:af6b:8b2c'],
    'private.example': ['10.0.0.5'],
    'mixed.example': ['93.184.215.14', '192.168.1.10'],
    'metadata.example': ['169.254.169.254'],
    'mapped.example': ['::ffff:127.0.0.1'],
    'empty.example': [],
  });

  it('accepts a host whose every address is public', async () => {
    const v = await resolveAndValidate('public.example', policy, resolver);
    expect(v.ok).toBe(true);
    if (v.ok) expect(v.addresses).toHaveLength(2);
  });

  it('rejects a host resolving to a private IP', async () => {
    expect((await resolveAndValidate('private.example', policy, resolver)).ok).toBe(false);
  });

  it('rejects a host returning one public AND one private IP', async () => {
    expect((await resolveAndValidate('mixed.example', policy, resolver)).ok).toBe(false);
  });

  it('rejects a host resolving to the metadata IP or a mapped loopback', async () => {
    expect((await resolveAndValidate('metadata.example', policy, resolver)).ok).toBe(false);
    expect((await resolveAndValidate('mapped.example', policy, resolver)).ok).toBe(false);
  });

  it('rejects when resolution fails or returns nothing', async () => {
    const v = await resolveAndValidate('nx.example', policy, resolver);
    expect(v.ok).toBe(false);
    if (!v.ok) expect('dnsFailed' in v && v.dnsFailed).toBe(true);
    expect((await resolveAndValidate('empty.example', policy, resolver)).ok).toBe(false);
  });

  it('applies name rules before DNS (no lookup for localhost)', async () => {
    const spy = vi.fn(resolver);
    expect((await resolveAndValidate('localhost', policy, spy)).ok).toBe(false);
    expect(spy).not.toHaveBeenCalled();
  });

  it('validates IP literals without DNS', async () => {
    const spy = vi.fn(resolver);
    expect((await resolveAndValidate('127.0.0.1', policy, spy)).ok).toBe(false);
    expect((await resolveAndValidate('93.184.215.14', policy, spy)).ok).toBe(true);
    expect(spy).not.toHaveBeenCalled();
  });
});

describe('pickResolver', () => {
  const original = process.env.NODE_ENV;
  afterEach(() => {
    process.env.NODE_ENV = original;
  });

  it('allows injection in test', () => {
    const r: Resolver = async () => [];
    expect(pickResolver(r)).toBe(r);
  });

  it('refuses injection outside NODE_ENV=test', () => {
    process.env.NODE_ENV = 'production';
    expect(() => pickResolver(async () => [])).toThrow(/NODE_ENV=test/);
  });
});
