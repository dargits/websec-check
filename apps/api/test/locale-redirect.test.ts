import { describe, expect, it } from 'vitest';
import { parseLangCookie, pickPreferredLocale, resolveServerRoute } from '../src/locale-redirect.js';

describe('locale-redirect', () => {
  it('parses lang cookie safely', () => {
    expect(parseLangCookie('lang=vi')).toBe('vi');
    expect(parseLangCookie('foo=1; lang=en; bar=2')).toBe('en');
    expect(parseLangCookie('lang=fr')).toBeNull();
    expect(parseLangCookie(undefined)).toBeNull();
  });

  it('picks preferred locale from cookie, then Accept-Language, then en', () => {
    expect(pickPreferredLocale('lang=en', 'vi-VN,vi;q=0.9')).toBe('en');
    expect(pickPreferredLocale('lang=vi', 'en-US,en;q=0.9')).toBe('vi');
    expect(pickPreferredLocale(undefined, 'vi-VN,vi;q=0.9,en;q=0.8')).toBe('vi');
    expect(pickPreferredLocale(undefined, 'en-US,en;q=0.9')).toBe('en');
    expect(pickPreferredLocale(undefined, 'fr-FR,de;q=0.8')).toBe('en');
    expect(pickPreferredLocale(undefined, 'vi;q=0.8,en;q=0.8')).toBe('vi');
    expect(pickPreferredLocale(undefined, 'en-US;q=0.9,vi;q=0.5')).toBe('en');
    expect(pickPreferredLocale(undefined, undefined)).toBe('en');
  });

  it('redirects / with 302 and Vary', () => {
    expect(resolveServerRoute('/', '?utm=1', undefined, 'vi-VN')).toEqual({
      kind: 'redirect',
      status: 302,
      location: '/vi?utm=1',
      vary: true,
    });
    expect(resolveServerRoute('/', '', 'lang=en', 'vi-VN')).toEqual({
      kind: 'redirect',
      status: 302,
      location: '/en',
      vary: true,
    });
  });

  it('redirects legacy unprefixed paths with 301 preserving query string', () => {
    expect(resolveServerRoute('/privacy', '?ref=2', undefined, 'en-US')).toEqual({
      kind: 'redirect',
      status: 301,
      location: '/en/privacy?ref=2',
      vary: true,
    });
    expect(resolveServerRoute('/r/AbCd12345678', '', 'lang=vi', 'en-US')).toEqual({
      kind: 'redirect',
      status: 301,
      location: '/vi/r/AbCd12345678',
      vary: true,
    });
  });

  it('normalizes trailing slashes with 301', () => {
    expect(resolveServerRoute('/en/about/', '?x=1', undefined, 'en-US')).toEqual({
      kind: 'redirect',
      status: 301,
      location: '/en/about?x=1',
      vary: false,
    });
    expect(resolveServerRoute('/privacy/', '', undefined, 'vi-VN')).toEqual({
      kind: 'redirect',
      status: 301,
      location: '/vi/privacy',
      vary: true,
    });
  });

  it('resolves prerendered routes, dynamic result pages, and real 404s', () => {
    expect(resolveServerRoute('/vi', '', undefined, undefined)).toEqual({
      kind: 'prerender',
      locale: 'vi',
      relPath: 'vi/index.html',
    });
    expect(resolveServerRoute('/en/fingerprint', '', undefined, undefined)).toEqual({
      kind: 'prerender',
      locale: 'en',
      relPath: 'en/fingerprint/index.html',
    });
    expect(resolveServerRoute('/en/r/abc123456789', '', undefined, undefined)).toEqual({
      kind: 'dynamic-result',
      locale: 'en',
    });
    expect(resolveServerRoute('/en/xyz', '', undefined, 'vi-VN')).toEqual({
      kind: 'not-found',
      locale: 'en',
    });
    expect(resolveServerRoute('/vi/unknown/nested', '', undefined, 'en-US')).toEqual({
      kind: 'not-found',
      locale: 'vi',
    });
  });
});
