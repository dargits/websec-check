import { getIpInfo } from '../api';
import { collectWebRtcCandidates } from '../webrtc';
import { canonicalJson, sha256Hex, withTimeout } from './hash';
import type {
  AudioSignals,
  AutomationRawSignals,
  BrowserSignals,
  CollectedSignals,
  FontsSignals,
  GraphicsSignals,
  HardwareSignals,
  LocaleSignals,
  NetworkSignals,
  PrivacySettingsSignals,
  ScreenSignals,
  SignalResult,
} from './types';

interface NavigatorUADataBrand {
  brand: string;
  version: string;
}

interface NavigatorUAData {
  brands?: NavigatorUADataBrand[];
  mobile?: boolean;
  platform?: string;
  getHighEntropyValues?: (hints: string[]) => Promise<{
    platform?: string;
    platformVersion?: string;
    architecture?: string;
    model?: string;
    fullVersionList?: NavigatorUADataBrand[];
  }>;
}

interface ExtendedNavigator extends Navigator {
  userAgentData?: NavigatorUAData;
  deviceMemory?: number;
  globalPrivacyControl?: boolean;
}

const FONT_CANDIDATES = [
  // Windows
  'Segoe UI',
  'Arial',
  'Times New Roman',
  'Tahoma',
  'Verdana',
  'Calibri',
  'Cambria',
  'Consolas',
  'Georgia',
  'Trebuchet MS',
  'Courier New',
  'Comic Sans MS',
  'Impact',
  'Palatino Linotype',
  'Lucida Console',
  'Lucida Sans Unicode',
  'Segoe UI Emoji',
  'Microsoft Sans Serif',
  // macOS / iOS
  'SF Pro Text',
  'Helvetica Neue',
  'Helvetica',
  'Menlo',
  'Monaco',
  'Avenir',
  'Futura',
  'Gill Sans',
  'Optima',
  'Baskerville',
  'Didot',
  'American Typewriter',
  'Apple Color Emoji',
  'PingFang SC',
  // Linux / Android
  'Roboto',
  'Noto Sans',
  'Noto Serif',
  'Ubuntu',
  'DejaVu Sans',
  'Liberation Sans',
  'Cantarell',
  'Fira Sans',
  'Droid Sans',
  'FreeSans',
  // Web / developer / Vietnamese-capable
  'Inter',
  'JetBrains Mono',
  'Source Sans Pro',
  'Open Sans',
  'Lato',
  'Montserrat',
  'Merriweather',
  'Be Vietnam Pro',
  'Lexend',
  'IBM Plex Sans',
] as const;

async function collectBrowser(): Promise<BrowserSignals> {
  const nav = navigator as ExtendedNavigator;
  const uaData = nav.userAgentData;
  const brands = (uaData?.brands ?? []).map((b) => `${b.brand} ${b.version}`.trim());

  let highEntropy: BrowserSignals['uaChHighEntropy'] = null;
  if (uaData?.getHighEntropyValues) {
    highEntropy = await withTimeout(
      async () => {
        const res = await uaData.getHighEntropyValues!([
          'platform',
          'platformVersion',
          'architecture',
          'model',
          'fullVersionList',
        ]);
        return {
          platform: res.platform,
          platformVersion: res.platformVersion,
          architecture: res.architecture,
          model: res.model,
          fullVersionList: (res.fullVersionList ?? []).map((b) => `${b.brand} ${b.version}`.trim()),
        };
      },
      1200,
      null,
    );
  }

  return {
    userAgent: navigator.userAgent || '',
    platform: navigator.platform || '',
    vendor: navigator.vendor || '',
    uaChSupported: Boolean(uaData),
    uaChBrands: brands,
    uaChMobile: typeof uaData?.mobile === 'boolean' ? uaData.mobile : null,
    uaChPlatform: uaData?.platform ?? null,
    uaChHighEntropy: highEntropy,
  };
}

function collectLocale(): LocaleSignals {
  const resolved = Intl.DateTimeFormat().resolvedOptions();
  const languages =
    navigator.languages && navigator.languages.length > 0
      ? [...navigator.languages]
      : navigator.language
        ? [navigator.language]
        : [];
  return {
    language: navigator.language || '',
    languages,
    timeZone: resolved.timeZone || '',
    intlLocale: resolved.locale || '',
    timezoneOffset: new Date().getTimezoneOffset(),
  };
}

function collectScreen(): ScreenSignals {
  const mq = (q: string) => {
    try {
      return typeof window.matchMedia === 'function' && window.matchMedia(q).matches;
    } catch {
      return false;
    }
  };
  const prefersColorScheme: ScreenSignals['prefersColorScheme'] = mq('(prefers-color-scheme: dark)')
    ? 'dark'
    : mq('(prefers-color-scheme: light)')
      ? 'light'
      : 'no-preference';
  const pointer: ScreenSignals['pointer'] = mq('(pointer: coarse)')
    ? 'coarse'
    : mq('(pointer: fine)')
      ? 'fine'
      : 'none';
  return {
    width: screen.width,
    height: screen.height,
    availWidth: screen.availWidth,
    availHeight: screen.availHeight,
    colorDepth: screen.colorDepth,
    devicePixelRatio: window.devicePixelRatio || 1,
    prefersColorScheme,
    prefersReducedMotion: mq('(prefers-reduced-motion: reduce)'),
    pointer,
    hover: mq('(hover: hover)') ? 'hover' : 'none',
  };
}

function collectHardware(): HardwareSignals {
  const nav = navigator as ExtendedNavigator;
  return {
    hardwareConcurrency:
      typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : null,
    deviceMemory: typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null,
    maxTouchPoints: typeof navigator.maxTouchPoints === 'number' ? navigator.maxTouchPoints : 0,
  };
}

function renderCanvasDataUrl(): string | null {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 280;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#0b1020';
    ctx.fillRect(0, 0, 280, 64);

    const grad = ctx.createLinearGradient(0, 0, 280, 0);
    grad.addColorStop(0, '#22d3ee');
    grad.addColorStop(1, '#6366f1');
    ctx.fillStyle = grad;
    ctx.fillRect(8, 8, 264, 18);

    ctx.textBaseline = 'alphabetic';
    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('WebSec Kiểm tra 🔒 0123', 10, 44);

    ctx.strokeStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(248, 42, 12, 0, Math.PI * 1.5);
    ctx.stroke();

    return canvas.toDataURL();
  } catch {
    return null;
  }
}

async function collectGraphics(): Promise<GraphicsSignals> {
  // Run Canvas 2D twice to detect per-read randomization (e.g. Brave / Firefox RFP)
  const c1 = renderCanvasDataUrl();
  const c2 = renderCanvasDataUrl();
  const canvasSupported = c1 !== null;
  const h1 = c1 ? (await sha256Hex(c1)).slice(0, 16) : null;
  const h2 = c2 ? (await sha256Hex(c2)).slice(0, 16) : null;
  const canvasRandomized = Boolean(h1 && h2 && h1 !== h2);

  // WebGL
  let webglSupported = false;
  let webglVendor: string | null = null;
  let webglRenderer: string | null = null;
  let webglParamsHash: string | null = null;
  let webglExtensionsCount = 0;

  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl') as WebGLRenderingContext | null) ??
      (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);
    if (gl) {
      webglSupported = true;
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        const v = gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL);
        const r = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL);
        webglVendor = typeof v === 'string' && v.trim() ? v.trim() : null;
        webglRenderer = typeof r === 'string' && r.trim() ? r.trim() : null;
      }
      if (!webglVendor) {
        const v = gl.getParameter(gl.VENDOR);
        webglVendor = typeof v === 'string' && v.trim() ? v.trim() : null;
      }
      if (!webglRenderer) {
        const r = gl.getParameter(gl.RENDERER);
        webglRenderer = typeof r === 'string' && r.trim() ? r.trim() : null;
      }

      const exts = (gl.getSupportedExtensions() ?? []).slice().sort();
      webglExtensionsCount = exts.length;
      const params = {
        version: gl.getParameter(gl.VERSION),
        shading: gl.getParameter(gl.SHADING_LANGUAGE_VERSION),
        maxTex: gl.getParameter(gl.MAX_TEXTURE_SIZE),
        maxCube: gl.getParameter(gl.MAX_CUBE_MAP_TEXTURE_SIZE),
        maxRender: gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),
        maxVertAttribs: gl.getParameter(gl.MAX_VERTEX_ATTRIBS),
        maxTexUnits: gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS),
        exts,
      };
      webglParamsHash = (await sha256Hex(canonicalJson(params))).slice(0, 16);
    }
  } catch {
    // WebGL unavailable or blocked
  }

  return {
    canvasSupported,
    canvasHash: h1,
    canvasRandomized,
    webglSupported,
    webglVendor,
    webglRenderer,
    webglParamsHash,
    webglExtensionsCount,
  };
}

async function renderAudioHash(): Promise<string | null> {
  const Ctor =
    window.OfflineAudioContext ??
    (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext })
      .webkitOfflineAudioContext;
  if (!Ctor) return null;

  return withTimeout(
    async () => {
      const ctx = new Ctor(1, 5000, 44100);
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(10000, ctx.currentTime);

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-50, ctx.currentTime);
      comp.knee.setValueAtTime(40, ctx.currentTime);
      comp.ratio.setValueAtTime(12, ctx.currentTime);
      comp.attack.setValueAtTime(0, ctx.currentTime);
      comp.release.setValueAtTime(0.25, ctx.currentTime);

      osc.connect(comp);
      comp.connect(ctx.destination);
      osc.start(0);

      const buffer = await ctx.startRendering();
      const channel = buffer.getChannelData(0);
      let sample = '';
      for (let i = 4500; i < Math.min(5000, channel.length); i += 5) {
        sample += (channel[i] ?? 0).toFixed(6) + ',';
      }
      return (await sha256Hex(sample)).slice(0, 16);
    },
    1200,
    null,
  );
}

async function collectAudio(): Promise<AudioSignals> {
  const h1 = await renderAudioHash();
  if (!h1) return { supported: false, hash: null, randomized: false };
  const h2 = await renderAudioHash();
  return {
    supported: true,
    hash: h1,
    randomized: Boolean(h2 && h1 !== h2),
  };
}

function collectFonts(): FontsSignals {
  try {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return { supported: false, detected: [], testedCount: 0 };

    const sampleText = 'mmmmmmmmmmlliWWĐđƠơƯư0123456789';
    const baseFamilies = ['monospace', 'sans-serif', 'serif'] as const;
    const baseWidths = baseFamilies.map((family) => {
      ctx.font = `72px ${family}`;
      return ctx.measureText(sampleText).width;
    });

    const detected: string[] = [];
    for (const font of FONT_CANDIDATES) {
      let matched = false;
      for (let i = 0; i < baseFamilies.length; i++) {
        ctx.font = `72px "${font}", ${baseFamilies[i]}`;
        if (Math.abs(ctx.measureText(sampleText).width - baseWidths[i]!) > 0.1) {
          matched = true;
          break;
        }
      }
      if (matched) detected.push(font);
    }

    return { supported: true, detected, testedCount: FONT_CANDIDATES.length };
  } catch {
    return { supported: false, detected: [], testedCount: 0 };
  }
}

function collectPrivacySettings(): PrivacySettingsSignals {
  const nav = navigator as ExtendedNavigator;
  return {
    cookieEnabled: Boolean(navigator.cookieEnabled),
    doNotTrack: navigator.doNotTrack ?? null,
    globalPrivacyControl: typeof nav.globalPrivacyControl === 'boolean' ? nav.globalPrivacyControl : null,
    pdfViewerEnabled: typeof nav.pdfViewerEnabled === 'boolean' ? nav.pdfViewerEnabled : null,
  };
}

async function collectNetwork(): Promise<NetworkSignals> {
  const [ipInfo, rtc] = await Promise.all([
    withTimeout(() => getIpInfo(), 1500, null),
    withTimeout(() => collectWebRtcCandidates(1200), 1500, { available: false, candidates: [] }),
  ]);
  return {
    ipInfo,
    webrtcAvailable: rtc.available,
    webrtcCandidates: rtc.candidates,
  };
}

function collectAutomationRaw(): AutomationRawSignals {
  const win = window as unknown as { chrome?: unknown };
  return {
    webdriver: Boolean(navigator.webdriver),
    hasWindowChrome: typeof win.chrome !== 'undefined',
    pluginsLength: navigator.plugins ? navigator.plugins.length : 0,
    outerWidth: window.outerWidth,
    outerHeight: window.outerHeight,
  };
}

function buildItems(s: Omit<CollectedSignals, 'items'>): SignalResult[] {
  return [
    {
      id: 'browser.userAgent',
      group: 'browser',
      distinctiveness: 'medium',
      value: s.browser.userAgent,
      supported: Boolean(s.browser.userAgent),
    },
    {
      id: 'browser.platform',
      group: 'browser',
      distinctiveness: 'low',
      value: s.browser.platform,
      supported: Boolean(s.browser.platform),
    },
    {
      id: 'browser.vendor',
      group: 'browser',
      distinctiveness: 'low',
      value: s.browser.vendor,
      supported: Boolean(s.browser.vendor),
    },
    {
      id: 'browser.uaChBrands',
      group: 'browser',
      distinctiveness: 'medium',
      value: s.browser.uaChBrands.join(', ') || null,
      supported: s.browser.uaChSupported,
    },
    {
      id: 'browser.uaChPlatform',
      group: 'browser',
      distinctiveness: 'medium',
      value: s.browser.uaChPlatform,
      supported: s.browser.uaChSupported,
    },
    {
      id: 'browser.uaChHighEntropy',
      group: 'browser',
      distinctiveness: 'high',
      value: s.browser.uaChHighEntropy,
      supported: Boolean(s.browser.uaChHighEntropy),
    },

    {
      id: 'locale.language',
      group: 'locale',
      distinctiveness: 'low',
      value: s.locale.language,
      supported: Boolean(s.locale.language),
    },
    {
      id: 'locale.languages',
      group: 'locale',
      distinctiveness: 'medium',
      value: s.locale.languages.join(', '),
      supported: s.locale.languages.length > 0,
    },
    {
      id: 'locale.timeZone',
      group: 'locale',
      distinctiveness: 'medium',
      value: s.locale.timeZone,
      supported: Boolean(s.locale.timeZone),
    },
    {
      id: 'locale.intlLocale',
      group: 'locale',
      distinctiveness: 'low',
      value: s.locale.intlLocale,
      supported: Boolean(s.locale.intlLocale),
    },
    {
      id: 'locale.timezoneOffset',
      group: 'locale',
      distinctiveness: 'low',
      value: s.locale.timezoneOffset,
      supported: true,
    },

    {
      id: 'screen.resolution',
      group: 'screen',
      distinctiveness: 'medium',
      value: `${s.screen.width}×${s.screen.height}`,
      supported: true,
    },
    {
      id: 'screen.available',
      group: 'screen',
      distinctiveness: 'medium',
      value: `${s.screen.availWidth}×${s.screen.availHeight}`,
      supported: true,
    },
    {
      id: 'screen.colorDepth',
      group: 'screen',
      distinctiveness: 'low',
      value: `${s.screen.colorDepth}-bit`,
      supported: true,
    },
    {
      id: 'screen.dpr',
      group: 'screen',
      distinctiveness: 'low',
      value: s.screen.devicePixelRatio,
      supported: true,
    },
    {
      id: 'screen.preferences',
      group: 'screen',
      distinctiveness: 'low',
      value: `theme=${s.screen.prefersColorScheme}, pointer=${s.screen.pointer}, hover=${s.screen.hover}`,
      supported: true,
    },

    {
      id: 'hardware.cores',
      group: 'hardware',
      distinctiveness: 'medium',
      value: s.hardware.hardwareConcurrency,
      supported: s.hardware.hardwareConcurrency !== null,
    },
    {
      id: 'hardware.memory',
      group: 'hardware',
      distinctiveness: 'medium',
      value: s.hardware.deviceMemory !== null ? `${s.hardware.deviceMemory} GB` : null,
      supported: s.hardware.deviceMemory !== null,
    },
    {
      id: 'hardware.touchPoints',
      group: 'hardware',
      distinctiveness: 'low',
      value: s.hardware.maxTouchPoints,
      supported: true,
    },

    {
      id: 'graphics.canvas',
      group: 'graphics',
      distinctiveness: 'high',
      value: s.graphics.canvasHash
        ? `${s.graphics.canvasHash}${s.graphics.canvasRandomized ? ' (randomized)' : ''}`
        : null,
      supported: s.graphics.canvasSupported,
    },
    {
      id: 'graphics.webglVendor',
      group: 'graphics',
      distinctiveness: 'high',
      value: s.graphics.webglVendor,
      supported: Boolean(s.graphics.webglVendor),
    },
    {
      id: 'graphics.webglRenderer',
      group: 'graphics',
      distinctiveness: 'high',
      value: s.graphics.webglRenderer,
      supported: Boolean(s.graphics.webglRenderer),
    },
    {
      id: 'graphics.webglParams',
      group: 'graphics',
      distinctiveness: 'high',
      value: s.graphics.webglParamsHash
        ? `${s.graphics.webglParamsHash} (${s.graphics.webglExtensionsCount} ext)`
        : null,
      supported: s.graphics.webglSupported,
    },

    {
      id: 'audio.hash',
      group: 'audio',
      distinctiveness: 'high',
      value: s.audio.hash ? `${s.audio.hash}${s.audio.randomized ? ' (randomized)' : ''}` : null,
      supported: s.audio.supported,
    },

    {
      id: 'fonts.detected',
      group: 'fonts',
      distinctiveness: 'high',
      value:
        s.fonts.detected.length > 0
          ? `${s.fonts.detected.length}/${s.fonts.testedCount}: ${s.fonts.detected.join(', ')}`
          : `0/${s.fonts.testedCount}`,
      supported: s.fonts.supported,
    },

    {
      id: 'privacy.cookies',
      group: 'privacy',
      distinctiveness: 'low',
      value: s.privacy.cookieEnabled,
      supported: true,
    },
    {
      id: 'privacy.dnt',
      group: 'privacy',
      distinctiveness: 'low',
      value: s.privacy.doNotTrack,
      supported: s.privacy.doNotTrack !== null,
    },
    {
      id: 'privacy.gpc',
      group: 'privacy',
      distinctiveness: 'low',
      value: s.privacy.globalPrivacyControl,
      supported: s.privacy.globalPrivacyControl !== null,
    },
    {
      id: 'privacy.pdfViewer',
      group: 'privacy',
      distinctiveness: 'low',
      value: s.privacy.pdfViewerEnabled,
      supported: s.privacy.pdfViewerEnabled !== null,
    },

    {
      id: 'network.ip',
      group: 'network',
      distinctiveness: 'high',
      value: s.network.ipInfo
        ? `${s.network.ipInfo.ip}${s.network.ipInfo.country ? ` (${s.network.ipInfo.country.code})` : ''}`
        : null,
      supported: Boolean(s.network.ipInfo),
    },
    {
      id: 'network.webrtc',
      group: 'network',
      distinctiveness: 'medium',
      value: s.network.webrtcCandidates.map((c) => `${c.type}:${c.address}`).join(', ') || null,
      supported: s.network.webrtcAvailable,
    },

    {
      id: 'automation.webdriver',
      group: 'automation',
      distinctiveness: 'medium',
      value: s.automation.webdriver,
      supported: true,
    },
    {
      id: 'automation.plugins',
      group: 'automation',
      distinctiveness: 'low',
      value: s.automation.pluginsLength,
      supported: true,
    },
  ];
}

function afterFirstPaint(): Promise<void> {
  return new Promise((resolve) => {
    const win = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    };
    if (typeof win.requestIdleCallback === 'function') {
      win.requestIdleCallback(() => resolve(), { timeout: 150 });
    } else {
      window.setTimeout(resolve, 16);
    }
  });
}

/**
 * Run all fingerprint collectors in parallel after first paint, reporting
 * progressive completion to `onProgress(completed, total)`.
 */
export async function collectAllSignals(
  onProgress?: (completed: number, total: number) => void,
): Promise<CollectedSignals> {
  await afterFirstPaint();

  const total = 10;
  let completed = 0;
  const track = <T>(p: Promise<T>): Promise<T> =>
    p.finally(() => {
      completed += 1;
      onProgress?.(completed, total);
    });

  const [browser, locale, screenSig, hardware, graphics, audio, fonts, privacy, network, automation] =
    await Promise.all([
      track(collectBrowser()),
      track(Promise.resolve().then(collectLocale)),
      track(Promise.resolve().then(collectScreen)),
      track(Promise.resolve().then(collectHardware)),
      track(collectGraphics()),
      track(collectAudio()),
      track(Promise.resolve().then(collectFonts)),
      track(Promise.resolve().then(collectPrivacySettings)),
      track(collectNetwork()),
      track(Promise.resolve().then(collectAutomationRaw)),
    ]);

  const partial = {
    browser,
    locale,
    screen: screenSig,
    hardware,
    graphics,
    audio,
    fonts,
    privacy,
    network,
    automation,
  };

  return { ...partial, items: buildItems(partial) };
}
