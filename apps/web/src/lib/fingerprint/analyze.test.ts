import { describe, expect, it } from 'vitest';
import { parseIceCandidate } from '../webrtc.js';
import { analyzeFingerprint, computeFingerprintId } from './analyze.js';
import type { CollectedSignals } from './types.js';

function makeSignals(overrides: Partial<CollectedSignals> = {}): CollectedSignals {
  return {
    browser: {
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      platform: 'Win32',
      vendor: 'Google Inc.',
      uaChSupported: true,
      uaChBrands: ['Chromium 131', 'Google Chrome 131'],
      uaChMobile: false,
      uaChPlatform: 'Windows',
      uaChHighEntropy: {
        platform: 'Windows',
        platformVersion: '15.0.0',
        architecture: 'x86',
      },
    },
    locale: {
      language: 'vi-VN',
      languages: ['vi-VN', 'en-US'],
      timeZone: 'Asia/Ho_Chi_Minh',
      intlLocale: 'vi-VN',
      timezoneOffset: -420,
    },
    screen: {
      width: 1920,
      height: 1080,
      availWidth: 1920,
      availHeight: 1040,
      colorDepth: 24,
      devicePixelRatio: 1,
      prefersColorScheme: 'dark',
      prefersReducedMotion: false,
      pointer: 'fine',
      hover: 'hover',
    },
    hardware: {
      hardwareConcurrency: 8,
      deviceMemory: 8,
      maxTouchPoints: 0,
    },
    graphics: {
      canvasSupported: true,
      canvasHash: 'a1b2c3d4e5f60708',
      canvasRandomized: false,
      webglSupported: true,
      webglVendor: 'Google Inc. (NVIDIA)',
      webglRenderer: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0)',
      webglParamsHash: '1122334455667788',
      webglExtensionsCount: 34,
    },
    audio: {
      supported: true,
      hash: '9988776655443322',
      randomized: false,
    },
    fonts: {
      supported: true,
      detected: [
        'Arial',
        'Calibri',
        'Cambria',
        'Consolas',
        'Courier New',
        'Georgia',
        'Segoe UI',
        'Tahoma',
        'Times New Roman',
        'Verdana',
        'Inter',
      ],
      testedCount: 50,
    },
    privacy: {
      cookieEnabled: true,
      doNotTrack: null,
      globalPrivacyControl: false,
      pdfViewerEnabled: true,
    },
    network: {
      ipInfo: {
        ip: '203.0.113.10',
        family: 4,
        country: { code: 'VN', name: 'Vietnam' },
        asn: { number: 45899, org: 'VNPT' },
        acceptLanguage: 'vi-VN,vi;q=0.9',
      },
      webrtcAvailable: true,
      webrtcCandidates: [
        parseIceCandidate('candidate:1 1 udp 1 abc.local 5000 typ host')!,
        parseIceCandidate('candidate:2 1 udp 1 203.0.113.10 5001 typ srflx raddr 0.0.0.0 rport 0')!,
      ],
    },
    automation: {
      webdriver: false,
      hasWindowChrome: true,
      pluginsLength: 5,
      outerWidth: 1280,
      outerHeight: 800,
    },
    items: [],
    ...overrides,
  };
}

const byId = <T extends { id: string }>(arr: T[], id: string): T => {
  const item = arr.find((x) => x.id === id);
  if (!item) throw new Error(`Missing item ${id}`);
  return item;
};

describe('computeFingerprintId', () => {
  it('is deterministic and excludes volatile fields (IP, WebRTC, outer window dims)', async () => {
    const a = makeSignals();
    const b = makeSignals({
      network: { ipInfo: null, webrtcAvailable: false, webrtcCandidates: [] },
      automation: { ...a.automation, outerWidth: 500, outerHeight: 400 },
    });
    const idA = await computeFingerprintId(a);
    const idB = await computeFingerprintId(b);
    expect(idA).toMatch(/^[0-9a-f]{16}$/);
    expect(idA).toBe(idB);

    const c = makeSignals({
      graphics: { ...a.graphics, canvasHash: 'ffffffffffffffff' },
    });
    expect(await computeFingerprintId(c)).not.toBe(idA);
  });
});

describe('analyzeFingerprint: trackability levels', () => {
  it('classifies a fully exposed desktop Chromium as high trackability', async () => {
    const res = await analyzeFingerprint(makeSignals());
    expect(res.trackability.level).toBe('high');
    expect(res.trackability.exposedCount).toBe(6);
    expect(res.trackability.protectionCount).toBe(0);
    expect(res.consistencyWarnCount).toBe(0);
    expect(res.automationSignals).toEqual([]);
  });

  it('classifies a hardened / randomized browser (RFP + randomized canvas/audio + hidden WebGL) as low', async () => {
    const base = makeSignals();
    const res = await analyzeFingerprint(
      makeSignals({
        browser: { ...base.browser, uaChHighEntropy: null },
        locale: { ...base.locale, timeZone: 'UTC', language: 'en-US', intlLocale: 'en-US' },
        screen: {
          ...base.screen,
          width: 1000,
          height: 800,
          availWidth: 1000,
          availHeight: 800,
          devicePixelRatio: 1,
        },
        graphics: { ...base.graphics, canvasRandomized: true, webglRenderer: null },
        audio: { ...base.audio, randomized: true },
        fonts: { supported: true, detected: ['Arial', 'Georgia'], testedCount: 50 },
      }),
    );
    expect(res.trackability.level).toBe('low');
    expect(res.trackability.protectionCount).toBe(4);
    expect(byId(res.trackability.rules, 'canvas_audio_randomized').active).toBe(true);
    expect(byId(res.trackability.rules, 'rfp_rounded').active).toBe(true);
  });

  it('classifies a partially protected browser as medium', async () => {
    const base = makeSignals();
    const res = await analyzeFingerprint(
      makeSignals({
        browser: { ...base.browser, uaChHighEntropy: null },
        audio: { supported: false, hash: null, randomized: false },
        fonts: {
          supported: true,
          detected: ['Arial', 'Georgia', 'Verdana', 'Tahoma', 'Segoe UI', 'Inter'],
          testedCount: 50,
        },
      }),
    );
    expect(res.trackability.level).toBe('medium');
  });
});

describe('analyzeFingerprint: consistency checks', () => {
  it('flags OS/platform, OS/WebGL, mobile/input, timezone/IP, Intl/language, WebRTC leak, and screen sanity mismatches', async () => {
    const base = makeSignals();
    const res = await analyzeFingerprint(
      makeSignals({
        browser: {
          ...base.browser,
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Mobile Chrome/131.0.0.0',
          platform: 'MacIntel',
          uaChPlatform: 'macOS',
          uaChMobile: true,
        },
        locale: {
          ...base.locale,
          language: 'vi-VN',
          languages: ['vi-VN', 'vi'],
          intlLocale: 'en-US',
          timeZone: 'America/New_York',
        },
        screen: { ...base.screen, width: 1920, availWidth: 2000, pointer: 'fine' },
        hardware: { ...base.hardware, maxTouchPoints: 0 },
        graphics: { ...base.graphics, webglRenderer: 'Apple GPU' },
        network: {
          ...base.network,
          webrtcCandidates: [
            parseIceCandidate('candidate:1 1 udp 1 198.51.100.99 5001 typ srflx raddr 0.0.0.0 rport 0')!,
          ],
        },
      }),
    );

    expect(byId(res.consistency, 'os_platform').status).toBe('warn');
    expect(byId(res.consistency, 'os_webgl').status).toBe('warn');
    expect(byId(res.consistency, 'mobile_input').status).toBe('warn');
    expect(byId(res.consistency, 'timezone_ip').status).toBe('warn');
    expect(byId(res.consistency, 'intl_language').status).toBe('info');
    expect(byId(res.consistency, 'webrtc_ip').status).toBe('warn');
    expect(byId(res.consistency, 'screen_sanity').status).toBe('warn');
    expect(byId(res.consistency, 'language_ip').status).toBe('info');
    expect(res.consistencyWarnCount).toBe(6);
  });

  it('skips WebRTC IP leak warning when HTTP IP is private (e.g. 172.18.0.1)', async () => {
    const base = makeSignals();
    const res = await analyzeFingerprint(
      makeSignals({
        network: {
          ipInfo: { ...base.network.ipInfo!, ip: '172.18.0.1' },
          webrtcAvailable: true,
          webrtcCandidates: [
            parseIceCandidate('candidate:1 1 udp 1 203.0.113.7 5001 typ srflx raddr 0.0.0.0 rport 0')!,
          ],
        },
      }),
    );
    expect(byId(res.consistency, 'webrtc_ip').status).toBe('info');
  });

  it('treats deprecated timezone alias Asia/Saigon as consistent with VN and includes canonical name', async () => {
    const base = makeSignals();
    const res = await analyzeFingerprint(
      makeSignals({
        locale: { ...base.locale, timeZone: 'Asia/Saigon', timezoneOffset: -420 },
      }),
    );
    const tz = byId(res.consistency, 'timezone_ip');
    expect(tz.status).toBe('pass');
    expect(tz.evidence).toContain('Asia/Saigon (= Asia/Ho_Chi_Minh)');
  });

  it('compares Intl locale against all navigator.languages and never warns on UI vs content difference', async () => {
    const base = makeSignals();

    // Intl=en-US with en present anywhere in navigator.languages -> pass
    const passMulti = await analyzeFingerprint(
      makeSignals({
        locale: {
          ...base.locale,
          language: 'vi-VN',
          languages: ['vi-VN', 'vi', 'fr-FR', 'fr', 'en-US', 'en'],
          intlLocale: 'en-US',
        },
      }),
    );
    expect(byId(passMulti.consistency, 'intl_language').status).toBe('pass');
    expect(passMulti.consistencyWarnCount).toBe(0);

    // Intl=en-US with languages [vi-VN, vi] -> info (not warn)
    const infoOnly = await analyzeFingerprint(
      makeSignals({
        locale: {
          ...base.locale,
          language: 'vi-VN',
          languages: ['vi-VN', 'vi'],
          intlLocale: 'en-US',
        },
      }),
    );
    expect(byId(infoOnly.consistency, 'intl_language').status).toBe('info');
    expect(infoOnly.consistencyWarnCount).toBe(0);

    // Intl=vi-VN with languages [vi-VN] -> pass
    const passSame = await analyzeFingerprint(
      makeSignals({
        locale: {
          ...base.locale,
          language: 'vi-VN',
          languages: ['vi-VN'],
          intlLocale: 'vi-VN',
        },
      }),
    );
    expect(byId(passSame.consistency, 'intl_language').status).toBe('pass');
    expect(passSame.consistencyWarnCount).toBe(0);
  });
});

describe('analyzeFingerprint: automation signals', () => {
  it('detects all 7 automation signals neutrally', async () => {
    const base = makeSignals();
    const res = await analyzeFingerprint(
      makeSignals({
        browser: {
          ...base.browser,
          userAgent: 'Mozilla/5.0 (X11; Linux x86_64) HeadlessChrome/131.0.0.0 Safari/537.36',
          uaChBrands: ['HeadlessChrome 131'],
        },
        locale: { ...base.locale, languages: [] },
        graphics: { ...base.graphics, webglRenderer: 'Google SwiftShader' },
        automation: {
          webdriver: true,
          hasWindowChrome: false,
          pluginsLength: 0,
          outerWidth: 0,
          outerHeight: 0,
        },
      }),
    );

    expect(res.automationSignals).toEqual([
      'webdriver',
      'headless_ua',
      'missing_window_chrome',
      'empty_plugins_desktop',
      'zero_outer_dims',
      'empty_languages',
      'software_webgl',
    ]);
  });
});
