import type { IpInfo } from '@websec/shared';
import type { ParsedCandidate } from '../webrtc';

export type SignalGroup =
  | 'browser'
  | 'locale'
  | 'screen'
  | 'hardware'
  | 'graphics'
  | 'audio'
  | 'fonts'
  | 'privacy'
  | 'network'
  | 'automation';

export type SignalDistinctiveness = 'high' | 'medium' | 'low';

export interface SignalResult<T = unknown> {
  id: string;
  group: SignalGroup;
  distinctiveness: SignalDistinctiveness;
  value: T;
  supported: boolean;
  error?: string;
}

export interface BrowserSignals {
  userAgent: string;
  platform: string;
  vendor: string;
  uaChSupported: boolean;
  uaChBrands: string[];
  uaChMobile: boolean | null;
  uaChPlatform: string | null;
  uaChHighEntropy: {
    platform?: string;
    platformVersion?: string;
    architecture?: string;
    model?: string;
    fullVersionList?: string[];
  } | null;
}

export interface LocaleSignals {
  language: string;
  languages: string[];
  timeZone: string;
  intlLocale: string;
  timezoneOffset: number;
}

export interface ScreenSignals {
  width: number;
  height: number;
  availWidth: number;
  availHeight: number;
  colorDepth: number;
  devicePixelRatio: number;
  prefersColorScheme: 'dark' | 'light' | 'no-preference';
  prefersReducedMotion: boolean;
  pointer: 'coarse' | 'fine' | 'none';
  hover: 'hover' | 'none';
}

export interface HardwareSignals {
  hardwareConcurrency: number | null;
  deviceMemory: number | null;
  maxTouchPoints: number;
}

export interface GraphicsSignals {
  canvasSupported: boolean;
  canvasHash: string | null;
  canvasRandomized: boolean;
  webglSupported: boolean;
  webglVendor: string | null;
  webglRenderer: string | null;
  webglParamsHash: string | null;
  webglExtensionsCount: number;
}

export interface AudioSignals {
  supported: boolean;
  hash: string | null;
  randomized: boolean;
}

export interface FontsSignals {
  supported: boolean;
  detected: string[];
  testedCount: number;
}

export interface PrivacySettingsSignals {
  cookieEnabled: boolean;
  doNotTrack: string | null;
  globalPrivacyControl: boolean | null;
  pdfViewerEnabled: boolean | null;
}

export interface NetworkSignals {
  ipInfo: IpInfo | null;
  webrtcAvailable: boolean;
  webrtcCandidates: ParsedCandidate[];
}

export interface AutomationRawSignals {
  webdriver: boolean;
  hasWindowChrome: boolean;
  pluginsLength: number;
  outerWidth: number;
  outerHeight: number;
}

export interface CollectedSignals {
  browser: BrowserSignals;
  locale: LocaleSignals;
  screen: ScreenSignals;
  hardware: HardwareSignals;
  graphics: GraphicsSignals;
  audio: AudioSignals;
  fonts: FontsSignals;
  privacy: PrivacySettingsSignals;
  network: NetworkSignals;
  automation: AutomationRawSignals;
  /** Flat list of individual signals for the grouped "All parameters" table & JSON export. */
  items: SignalResult[];
}

export type TrackabilityLevel = 'high' | 'medium' | 'low';

export type TrackabilityRuleId =
  | 'canvas_exposed'
  | 'webgl_exposed'
  | 'audio_exposed'
  | 'fonts_many'
  | 'hardware_exposed'
  | 'uach_high_entropy'
  | 'canvas_audio_randomized'
  | 'webgl_hidden'
  | 'fonts_minimal'
  | 'rfp_rounded';

export interface TrackabilityRule {
  id: TrackabilityRuleId;
  kind: 'exposed' | 'protection';
  active: boolean;
}

export type ConsistencyStatus = 'pass' | 'warn' | 'info' | 'unsupported';

export type ConsistencyCheckId =
  | 'os_platform'
  | 'os_webgl'
  | 'mobile_input'
  | 'timezone_ip'
  | 'language_ip'
  | 'intl_language'
  | 'webrtc_ip'
  | 'screen_sanity';

export interface ConsistencyCheck {
  id: ConsistencyCheckId;
  status: ConsistencyStatus;
  evidence?: string;
}

export type AutomationSignalId =
  | 'webdriver'
  | 'headless_ua'
  | 'missing_window_chrome'
  | 'empty_plugins_desktop'
  | 'zero_outer_dims'
  | 'empty_languages'
  | 'software_webgl';

export interface FingerprintAnalysis {
  /** First 16 hex chars of SHA-256 over canonical stable signals. */
  fingerprintId: string;
  trackability: {
    level: TrackabilityLevel;
    /** 0–100 visual meter percentage */
    meterPercent: number;
    exposedCount: number;
    protectionCount: number;
    rules: TrackabilityRule[];
  };
  consistency: ConsistencyCheck[];
  consistencyWarnCount: number;
  automationSignals: AutomationSignalId[];
}
