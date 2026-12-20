import { describe, expect, it } from 'vitest';
import { en, enStructured } from './en.js';
import { findingsEn, findingsVi } from './findings.js';
import { vi, viStructured } from './vi.js';

describe('i18n dictionaries', () => {
  it('vi and en flat dictionaries have the exact same keys', () => {
    const viKeys = Object.keys(vi).sort();
    const enKeys = Object.keys(en).sort();
    expect(enKeys).toEqual(viKeys);
    for (const k of enKeys) {
      expect(en[k as keyof typeof en].trim().length).toBeGreaterThan(0);
      expect(vi[k as keyof typeof vi].trim().length).toBeGreaterThan(0);
    }
  });

  it('vi and en structured dictionaries have matching array lengths', () => {
    expect(enStructured.features.length).toBe(viStructured.features.length);
    expect(enStructured.faqs.length).toBe(viStructured.faqs.length);
    expect(enStructured.toc.length).toBe(viStructured.toc.length);
    expect(enStructured.scoringRows.length).toBe(viStructured.scoringRows.length);
    expect(enStructured.ssrfLayers.length).toBe(viStructured.ssrfLayers.length);
    expect(enStructured.limits.length).toBe(viStructured.limits.length);
    expect(enStructured.privacyPoints.length).toBe(viStructured.privacyPoints.length);
  });

  it('findingsVi and findingsEn cover the exact same finding IDs', () => {
    expect(Object.keys(findingsEn).sort()).toEqual(Object.keys(findingsVi).sort());
  });
});
