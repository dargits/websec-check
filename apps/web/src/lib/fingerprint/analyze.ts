import { checkTimezoneConsistency, formatTimezoneDisplay } from '../consistency';
import { evaluateWebRtc } from '../webrtc';
import { canonicalJson, sha256Hex } from './hash';
import type {
  AutomationSignalId,
  CollectedSignals,
  ConsistencyCheck,
  FingerprintAnalysis,
  TrackabilityLevel,
  TrackabilityRule,
} from './types';

type OsKind = 'windows' | 'macos' | 'ios' | 'android' | 'linux' | 'chromeos' | 'unknown';

function detectUaOs(ua: string): OsKind {
  if (/iphone|ipad|ipod/i.test(ua)) return 'ios';
  if (/android/i.test(ua)) return 'android';
  if (/cros/i.test(ua)) return 'chromeos';
  if (/windows/i.test(ua)) return 'windows';
  if (/mac os x|macintosh/i.test(ua)) return 'macos';
  if (/linux|x11/i.test(ua)) return 'linux';
  return 'unknown';
}

function detectPlatformOs(platform: string): OsKind {
  if (/win/i.test(platform)) return 'windows';
  if (/iphone|ipad|ipod/i.test(platform)) return 'ios';
  if (/mac/i.test(platform)) return 'macos';
  if (/android/i.test(platform)) return 'android';
  if (/linux/i.test(platform)) return 'linux';
  if (/cros/i.test(platform)) return 'chromeos';
  return 'unknown';
}

function isGenericWebGlRenderer(renderer: string | null): boolean {
  if (!renderer) return true;
  const r = renderer.trim().toLowerCase();
  if (!r || r === 'webgl' || r === 'mozilla' || r === 'webkit webgl') return true;
  return false;
}

/**
 * Compute a stable 16-hex-char fingerprint ID from the SHA-256 of canonical
 * stable signals. Excludes volatile fields (IP, WebRTC, outer window dims).
 */
export async function computeFingerprintId(signals: CollectedSignals): Promise<string> {
  const stable = {
    ua: signals.browser.userAgent,
    platform: signals.browser.platform,
    vendor: signals.browser.vendor,
    uaChPlatform: signals.browser.uaChPlatform,
    language: signals.locale.language,
    languages: signals.locale.languages,
    timeZone: signals.locale.timeZone,
    intlLocale: signals.locale.intlLocale,
    screen: {
      w: signals.screen.width,
      h: signals.screen.height,
      cd: signals.screen.colorDepth,
      dpr: signals.screen.devicePixelRatio,
    },
    hardware: signals.hardware,
    canvas: signals.graphics.canvasHash,
    webglVendor: signals.graphics.webglVendor,
    webglRenderer: signals.graphics.webglRenderer,
    webglParams: signals.graphics.webglParamsHash,
    audio: signals.audio.hash,
    fonts: [...signals.fonts.detected].sort(),
  };
  const digest = await sha256Hex(canonicalJson(stable));
  return digest.slice(0, 16);
}

/**
 * Pure heuristic analysis of collected browser signals:
 *  A. Trackability estimate (High / Medium / Low) + transparent rule breakdown
 *  B. 8 cross-signal consistency checks
 *  C. Neutral automation signals
 */
export async function analyzeFingerprint(signals: CollectedSignals): Promise<FingerprintAnalysis> {
  const fingerprintId = await computeFingerprintId(signals);

  // --- A. Trackability heuristic ---
  const webglHidden =
    !signals.graphics.webglSupported || isGenericWebGlRenderer(signals.graphics.webglRenderer);
  const canvasExposed =
    signals.graphics.canvasSupported &&
    Boolean(signals.graphics.canvasHash) &&
    !signals.graphics.canvasRandomized;
  const webglExposed = !webglHidden;
  const audioExposed = signals.audio.supported && Boolean(signals.audio.hash) && !signals.audio.randomized;
  const fontsMany = signals.fonts.supported && signals.fonts.detected.length >= 10;
  const hardwareExposed =
    signals.hardware.deviceMemory !== null || signals.hardware.hardwareConcurrency !== null;
  const uaChHighEntropy = Boolean(
    signals.browser.uaChHighEntropy?.platformVersion || signals.browser.uaChHighEntropy?.architecture,
  );

  const canvasAudioRandomized = signals.graphics.canvasRandomized || signals.audio.randomized;
  const fontsMinimal = signals.fonts.supported && signals.fonts.detected.length <= 5;
  const rfpRounded =
    signals.locale.timeZone === 'UTC' &&
    signals.locale.language.toLowerCase() === 'en-us' &&
    signals.screen.devicePixelRatio === 1 &&
    signals.screen.width % 100 === 0 &&
    signals.screen.height % 100 === 0;

  const rules: TrackabilityRule[] = [
    { id: 'canvas_exposed', kind: 'exposed', active: canvasExposed },
    { id: 'webgl_exposed', kind: 'exposed', active: webglExposed },
    { id: 'audio_exposed', kind: 'exposed', active: audioExposed },
    { id: 'fonts_many', kind: 'exposed', active: fontsMany },
    { id: 'hardware_exposed', kind: 'exposed', active: hardwareExposed },
    { id: 'uach_high_entropy', kind: 'exposed', active: uaChHighEntropy },
    { id: 'canvas_audio_randomized', kind: 'protection', active: canvasAudioRandomized },
    { id: 'webgl_hidden', kind: 'protection', active: webglHidden },
    { id: 'fonts_minimal', kind: 'protection', active: fontsMinimal },
    { id: 'rfp_rounded', kind: 'protection', active: rfpRounded },
  ];

  const exposedCount = rules.filter((r) => r.kind === 'exposed' && r.active).length;
  const protectionCount = rules.filter((r) => r.kind === 'protection' && r.active).length;
  const netScore = exposedCount - protectionCount * 1.5;

  let level: TrackabilityLevel = 'medium';
  if (netScore >= 4) level = 'high';
  else if (netScore < 2) level = 'low';

  const meterPercent = Math.max(12, Math.min(100, Math.round(((netScore + 3) / 9) * 100)));

  // --- B. Consistency checks ---
  const consistency: ConsistencyCheck[] = [];
  const uaOs = detectUaOs(signals.browser.userAgent);
  const navPlatformOs = detectPlatformOs(signals.browser.platform);
  const uaChOs = signals.browser.uaChPlatform ? detectPlatformOs(signals.browser.uaChPlatform) : 'unknown';

  // 1. UA OS vs UA-CH platform vs navigator.platform
  if (uaOs === 'unknown') {
    consistency.push({ id: 'os_platform', status: 'unsupported' });
  } else {
    const platMismatch =
      navPlatformOs !== 'unknown' &&
      navPlatformOs !== uaOs &&
      // Android browsers commonly report Linux armv8l in navigator.platform
      !(uaOs === 'android' && navPlatformOs === 'linux');
    const uaChMismatch = uaChOs !== 'unknown' && uaChOs !== uaOs;
    consistency.push({
      id: 'os_platform',
      status: platMismatch || uaChMismatch ? 'warn' : 'pass',
      evidence: `UA=${uaOs}, platform=${signals.browser.platform || '—'}${signals.browser.uaChPlatform ? `, UA-CH=${signals.browser.uaChPlatform}` : ''}`,
    });
  }

  // 2. UA OS vs WebGL renderer hints
  const renderer = signals.graphics.webglRenderer;
  if (!renderer || uaOs === 'unknown') {
    consistency.push({ id: 'os_webgl', status: 'unsupported' });
  } else {
    const isAppleGpu = /apple\s*gpu|apple\s*m\d/i.test(renderer);
    const isDirect3d = /direct3d|d3d11|d3d9/i.test(renderer);
    const mismatch = (isAppleGpu && uaOs !== 'macos' && uaOs !== 'ios') || (isDirect3d && uaOs !== 'windows');
    consistency.push({
      id: 'os_webgl',
      status: mismatch ? 'warn' : 'pass',
      evidence: renderer,
    });
  }

  // 3. UA mobile vs touch / pointer / screen size
  const uaMobile =
    /mobile|android|iphone|ipad|ipod/i.test(signals.browser.userAgent) || signals.browser.uaChMobile === true;
  if (uaMobile) {
    const looksLikeDesktop =
      signals.hardware.maxTouchPoints === 0 &&
      signals.screen.pointer === 'fine' &&
      signals.screen.width >= 1280;
    consistency.push({
      id: 'mobile_input',
      status: looksLikeDesktop ? 'warn' : 'pass',
      evidence: `mobile=true, touch=${signals.hardware.maxTouchPoints}, pointer=${signals.screen.pointer}, width=${signals.screen.width}`,
    });
  } else {
    consistency.push({
      id: 'mobile_input',
      status: 'pass',
      evidence: `mobile=false, touch=${signals.hardware.maxTouchPoints}, pointer=${signals.screen.pointer}`,
    });
  }

  // 4. Browser timezone vs IP country
  const ipCountryCode = signals.network.ipInfo?.country?.code ?? null;
  const ipCountryName = signals.network.ipInfo?.country?.name ?? null;
  const tzCheck = checkTimezoneConsistency(signals.locale.timeZone, ipCountryCode, ipCountryName, {
    browserOffsetMinutes: -signals.locale.timezoneOffset,
  });
  const tzDisplay = formatTimezoneDisplay(tzCheck.browserTimezone, tzCheck.canonicalTimezone);
  consistency.push({
    id: 'timezone_ip',
    status: tzCheck.status === 'ok' ? 'pass' : tzCheck.status === 'warn' ? 'warn' : 'info',
    evidence: `${tzDisplay}${ipCountryCode ? ` vs ${ipCountryCode}` : ''}`,
  });

  // 5. navigator.languages vs IP country (info only)
  consistency.push({
    id: 'language_ip',
    status: ipCountryCode ? 'info' : 'unsupported',
    evidence: `${signals.locale.languages.join(', ') || '—'}${ipCountryCode ? ` · IP=${ipCountryCode}` : ''}`,
  });

  // 6. Intl locale vs navigator.languages (UI language can legitimately differ from content languages)
  const baseLang = (l: string) => l.toLowerCase().split(/[-_]/)[0] ?? '';
  const preferredLangs =
    signals.locale.languages.length > 0
      ? signals.locale.languages
      : signals.locale.language
        ? [signals.locale.language]
        : [];
  if (preferredLangs.length === 0 || !signals.locale.intlLocale) {
    consistency.push({ id: 'intl_language', status: 'unsupported' });
  } else {
    const intlBase = baseLang(signals.locale.intlLocale);
    const match = preferredLangs.some((lang) => baseLang(lang) === intlBase);
    consistency.push({
      id: 'intl_language',
      status: match ? 'pass' : 'info',
      evidence: `Intl=${signals.locale.intlLocale}, navigator.languages=[${preferredLangs.join(', ')}]`,
    });
  }

  // 7. WebRTC public IP vs HTTP IP (skip when HTTP IP is private)
  const rtcEval = evaluateWebRtc(
    signals.network.webrtcCandidates,
    signals.network.ipInfo?.ip ?? null,
    signals.network.ipInfo?.family ?? null,
    signals.network.webrtcAvailable,
  );
  consistency.push({
    id: 'webrtc_ip',
    status:
      rtcEval.srflxKind === 'private_http_ip'
        ? 'info'
        : rtcEval.srflxStatus === 'warn'
          ? 'warn'
          : rtcEval.srflxStatus === 'ok'
            ? 'pass'
            : 'info',
    evidence: rtcEval.srflxIps.length > 0 ? rtcEval.srflxIps.join(', ') : undefined,
  });

  // 8. Screen sanity
  const screenSane =
    signals.screen.width > 0 &&
    signals.screen.height > 0 &&
    signals.screen.availWidth <= signals.screen.width &&
    signals.screen.availHeight <= signals.screen.height &&
    signals.screen.devicePixelRatio > 0 &&
    signals.screen.devicePixelRatio <= 6;
  consistency.push({
    id: 'screen_sanity',
    status: screenSane ? 'pass' : 'warn',
    evidence: `${signals.screen.availWidth}×${signals.screen.availHeight} ≤ ${signals.screen.width}×${signals.screen.height}, DPR=${signals.screen.devicePixelRatio}`,
  });

  const consistencyWarnCount = consistency.filter((c) => c.status === 'warn').length;

  // --- C. Automation signals (neutral factual indicators) ---
  const automationSignals: AutomationSignalId[] = [];
  if (signals.automation.webdriver) {
    automationSignals.push('webdriver');
  }
  const hasHeadless =
    /HeadlessChrome/i.test(signals.browser.userAgent) ||
    signals.browser.uaChBrands.some((b) => /HeadlessChrome/i.test(b));
  if (hasHeadless) {
    automationSignals.push('headless_ua');
  }
  const isChromeUa =
    /Chrome\/\d+/i.test(signals.browser.userAgent) && !/CriOS|FxiOS|EdgiOS/i.test(signals.browser.userAgent);
  if (isChromeUa && !signals.automation.hasWindowChrome) {
    automationSignals.push('missing_window_chrome');
  }
  if (isChromeUa && !uaMobile && signals.automation.pluginsLength === 0) {
    automationSignals.push('empty_plugins_desktop');
  }
  if (signals.automation.outerWidth === 0 || signals.automation.outerHeight === 0) {
    automationSignals.push('zero_outer_dims');
  }
  if (signals.locale.languages.length === 0) {
    automationSignals.push('empty_languages');
  }
  if (renderer && /SwiftShader|llvmpipe|Software Rasterizer|Microsoft Basic Render/i.test(renderer)) {
    automationSignals.push('software_webgl');
  }

  return {
    fingerprintId,
    trackability: {
      level,
      meterPercent,
      exposedCount,
      protectionCount,
      rules,
    },
    consistency,
    consistencyWarnCount,
    automationSignals,
  };
}
