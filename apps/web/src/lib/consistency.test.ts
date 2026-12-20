import { describe, expect, it } from 'vitest';
import { checkTimezoneConsistency, formatTimezoneDisplay } from './consistency';

describe('checkTimezoneConsistency', () => {
  it('accepts deprecated IANA alias Asia/Saigon for VN and exposes canonical Asia/Ho_Chi_Minh', () => {
    const res = checkTimezoneConsistency('Asia/Saigon', 'VN', 'Vietnam');
    expect(res.status).toBe('ok');
    expect(res.kind).toBe('match');
    expect(res.canonicalTimezone).toBe('Asia/Ho_Chi_Minh');
    expect(formatTimezoneDisplay(res.browserTimezone, res.canonicalTimezone)).toBe(
      'Asia/Saigon (= Asia/Ho_Chi_Minh)',
    );
  });

  it('accepts canonical Asia/Ho_Chi_Minh for VN without redundant alias suffix', () => {
    const res = checkTimezoneConsistency('Asia/Ho_Chi_Minh', 'VN', 'Vietnam');
    expect(res.status).toBe('ok');
    expect(res.kind).toBe('match');
    expect(res.canonicalTimezone).toBe('Asia/Ho_Chi_Minh');
    expect(formatTimezoneDisplay(res.browserTimezone, res.canonicalTimezone)).toBe('Asia/Ho_Chi_Minh');
  });

  it('accepts deprecated aliases Asia/Calcutta (IN), Europe/Kiev (UA), America/Buenos_Aires (AR)', () => {
    const india = checkTimezoneConsistency('Asia/Calcutta', 'IN', 'India');
    expect(india.status).toBe('ok');
    expect(india.canonicalTimezone).toBe('Asia/Kolkata');

    const ukraine = checkTimezoneConsistency('Europe/Kiev', 'UA', 'Ukraine');
    expect(ukraine.status).toBe('ok');
    expect(ukraine.canonicalTimezone).toBe('Europe/Kyiv');

    const argentina = checkTimezoneConsistency('America/Buenos_Aires', 'AR', 'Argentina');
    expect(argentina.status).toBe('ok');
    expect(argentina.canonicalTimezone).toBe('America/Argentina/Buenos_Aires');
  });

  it('warns on genuine mismatch Asia/Tokyo + VN', () => {
    const res = checkTimezoneConsistency('Asia/Tokyo', 'VN', 'Vietnam');
    expect(res.status).toBe('warn');
    expect(res.kind).toBe('mismatch');
  });

  it('falls back to current UTC offset for unknown timezone IDs (same offset -> ok, different -> warn)', () => {
    const okRes = checkTimezoneConsistency('Custom/Indochina', 'VN', 'Vietnam', {
      browserOffsetMinutes: 420,
      now: new Date('2026-06-15T12:00:00Z'),
    });
    expect(okRes.status).toBe('ok');
    expect(okRes.kind).toBe('offset_match');

    const warnRes = checkTimezoneConsistency('Custom/Other', 'VN', 'Vietnam', {
      browserOffsetMinutes: -300,
      now: new Date('2026-06-15T12:00:00Z'),
    });
    expect(warnRes.status).toBe('warn');
    expect(warnRes.kind).toBe('mismatch');
  });

  it('returns info when IP country is unavailable', () => {
    const res = checkTimezoneConsistency('Asia/Saigon', null, null);
    expect(res.status).toBe('info');
    expect(res.kind).toBe('no_country');
    expect(res.canonicalTimezone).toBe('Asia/Ho_Chi_Minh');
  });
});
