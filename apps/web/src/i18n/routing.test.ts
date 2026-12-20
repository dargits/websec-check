import { describe, expect, it } from 'vitest';
import {
  detectPreferredLocale,
  extractLocaleFromPath,
  localizePath,
  resolveRedirectTarget,
  stripLocalePrefix,
  switchLocaleInPath,
} from './routing.js';

describe('i18n routing helpers', () => {
  it('detectPreferredLocale prioritizes saved preference, then navigator.language', () => {
    expect(detectPreferredLocale('en', 'vi-VN')).toBe('en');
    expect(detectPreferredLocale('vi', 'en-US')).toBe('vi');
    expect(detectPreferredLocale(null, 'vi-VN')).toBe('vi');
    expect(detectPreferredLocale(null, 'vi')).toBe('vi');
    expect(detectPreferredLocale(null, 'en-US')).toBe('en');
    expect(detectPreferredLocale(null, 'fr-FR')).toBe('en');
    expect(detectPreferredLocale('invalid', 'en-GB')).toBe('en');
  });

  it('extractLocaleFromPath & stripLocalePrefix handle root and nested paths', () => {
    expect(extractLocaleFromPath('/vi')).toBe('vi');
    expect(extractLocaleFromPath('/vi/')).toBe('vi');
    expect(extractLocaleFromPath('/en/r/abc123')).toBe('en');
    expect(extractLocaleFromPath('/fr/about')).toBeNull();
    expect(extractLocaleFromPath('/privacy')).toBeNull();

    expect(stripLocalePrefix('/vi')).toBe('/');
    expect(stripLocalePrefix('/en/privacy')).toBe('/privacy');
    expect(stripLocalePrefix('/en/r/abc')).toBe('/r/abc');
    expect(stripLocalePrefix('/about')).toBe('/about');
  });

  it('localizePath and switchLocaleInPath preserve query and hash', () => {
    expect(localizePath('vi', '/')).toBe('/vi');
    expect(localizePath('en', '/privacy')).toBe('/en/privacy');
    expect(localizePath('en', '/vi/r/abc123')).toBe('/en/r/abc123');

    expect(switchLocaleInPath('/vi/r/abc123', '?tab=1', '#top', 'en')).toBe('/en/r/abc123?tab=1#top');
    expect(switchLocaleInPath('/en', '', '#features', 'vi')).toBe('/vi#features');
  });

  it('resolveRedirectTarget handles /, legacy paths, and unknown prefixes while preserving query/hash', () => {
    expect(resolveRedirectTarget('/', '', '', 'vi')).toBe('/vi');
    expect(resolveRedirectTarget('/', '?ref=1', '#x', 'en')).toBe('/en?ref=1#x');
    expect(resolveRedirectTarget('/privacy', '', '', 'en')).toBe('/en/privacy');
    expect(resolveRedirectTarget('/r/AbCdEf123456', '?a=1', '#f', 'vi')).toBe('/vi/r/AbCdEf123456?a=1#f');
    expect(resolveRedirectTarget('/fr/about', '', '#ssrf', 'en')).toBe('/en/about#ssrf');
    expect(resolveRedirectTarget('/fr', '', '', 'vi')).toBe('/vi');
    expect(resolveRedirectTarget('/unknown-page', '', '', 'en')).toBe('/en/unknown-page');
  });
});
