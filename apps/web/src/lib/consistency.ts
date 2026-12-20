import {
  getCountriesForTimezone,
  getTimezone,
  getTimezonesForCountry,
  type Timezone,
} from 'countries-and-timezones';

export type TimezoneCheckKind = 'no_country' | 'no_list' | 'match' | 'offset_match' | 'mismatch';

export interface TimezoneCheckOptions {
  /**
   * Browser's current UTC offset in minutes EAST of UTC (e.g. +420 for UTC+7, -180 for UTC-3).
   * Note: `Date.prototype.getTimezoneOffset()` uses the opposite sign, so pass `-date.getTimezoneOffset()`.
   */
  browserOffsetMinutes?: number;
  /** Reference instant for DST-aware offset comparison (defaults to `new Date()`). */
  now?: Date;
}

export interface TimezoneCheckResult {
  browserTimezone: string;
  canonicalTimezone: string;
  countryTimezones: string[];
  status: 'ok' | 'warn' | 'info';
  kind: TimezoneCheckKind;
  countryLabel: string;
  message: string;
}

/** Convert a 2-letter ISO country code (e.g. "VN") into a flag emoji. */
export function countryFlag(code: string | null | undefined): string {
  if (!code || !/^[A-Za-z]{2}$/.test(code)) return '';
  const upper = code.toUpperCase();
  return String.fromCodePoint(0x1f1e6 + upper.charCodeAt(0) - 65, 0x1f1e6 + upper.charCodeAt(1) - 65);
}

/** Format a timezone for UI display, appending `(= canonical)` when the browser returned a legacy alias. */
export function formatTimezoneDisplay(browserTimezone: string, canonicalTimezone: string): string {
  return canonicalTimezone && canonicalTimezone !== browserTimezone
    ? `${browserTimezone} (= ${canonicalTimezone})`
    : browserTimezone;
}

/**
 * Compute the current UTC offset (in minutes east of UTC) for an IANA timezone at `now`.
 * Returns `null` if the runtime's `Intl` cannot format the timezone.
 */
function getCurrentOffsetMinutesForZone(zoneName: string, now: Date): number | null {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: zoneName,
      timeZoneName: 'shortOffset',
    }).formatToParts(now);
    const label = parts.find((p) => p.type === 'timeZoneName')?.value;
    if (!label) return null;
    if (label === 'GMT' || label === 'UTC') return 0;
    const match = /^(?:GMT|UTC)([+-])(\d{1,2})(?::(\d{2}))?$/.exec(label);
    if (!match) return null;
    const sign = match[1] === '-' ? -1 : 1;
    const hours = Number.parseInt(match[2] ?? '0', 10);
    const mins = Number.parseInt(match[3] ?? '0', 10);
    return sign * (hours * 60 + mins);
  } catch {
    return null;
  }
}

function collectCountryCurrentOffsets(zones: readonly Timezone[], now: Date): Set<number> {
  const offsets = new Set<number>();
  for (const z of zones) {
    const live = getCurrentOffsetMinutesForZone(z.name, now);
    if (live !== null) {
      offsets.add(live);
    } else {
      offsets.add(z.utcOffset);
      offsets.add(z.dstOffset);
    }
  }
  return offsets;
}

/**
 * Compare the browser's timezone against the timezones of the IP's country (§7).
 * Handles deprecated IANA aliases (e.g. Asia/Saigon → Asia/Ho_Chi_Minh) and falls
 * back to comparing the current UTC offset when a timezone ID is unknown.
 */
export function checkTimezoneConsistency(
  browserTimezone: string,
  countryCode: string | null,
  countryName: string | null,
  options?: TimezoneCheckOptions,
): TimezoneCheckResult {
  const tzInfo = getTimezone(browserTimezone);
  const canonicalTimezone = tzInfo?.aliasOf ?? browserTimezone;
  const displayTz = formatTimezoneDisplay(browserTimezone, canonicalTimezone);
  const countryLabel = countryName ?? countryCode ?? '';

  if (!countryCode) {
    return {
      browserTimezone,
      canonicalTimezone,
      countryTimezones: [],
      status: 'info',
      kind: 'no_country',
      countryLabel,
      message: 'Không có dữ liệu quốc gia từ IP để đối chiếu múi giờ.',
    };
  }

  const upperCountry = countryCode.toUpperCase();
  const zones = getTimezonesForCountry(upperCountry) ?? [];
  const names: string[] = zones.map((z) => z.name);
  if (names.length === 0) {
    return {
      browserTimezone,
      canonicalTimezone,
      countryTimezones: [],
      status: 'info',
      kind: 'no_list',
      countryLabel,
      message: `Chưa có danh sách múi giờ cho quốc gia ${countryLabel}.`,
    };
  }

  if (tzInfo !== null) {
    const countriesForRaw = getCountriesForTimezone(browserTimezone);
    const countriesForCanonical =
      canonicalTimezone !== browserTimezone ? getCountriesForTimezone(canonicalTimezone) : [];
    const matched =
      names.includes(browserTimezone) ||
      names.includes(canonicalTimezone) ||
      countriesForRaw.some((c) => c.id === upperCountry) ||
      countriesForCanonical.some((c) => c.id === upperCountry);

    if (matched) {
      return {
        browserTimezone,
        canonicalTimezone,
        countryTimezones: names,
        status: 'ok',
        kind: 'match',
        countryLabel,
        message: `Múi giờ trình duyệt (${displayTz}) khớp với quốc gia của IP (${countryLabel}).`,
      };
    }

    return {
      browserTimezone,
      canonicalTimezone,
      countryTimezones: names,
      status: 'warn',
      kind: 'mismatch',
      countryLabel,
      message: `Múi giờ trình duyệt (${displayTz}) không khớp với quốc gia của IP (${countryLabel}). Nếu bạn đang dùng VPN, website có thể nhận ra sự chênh lệch này.`,
    };
  }

  // Unknown timezone ID: fall back to comparing the current UTC offset.
  const now = options?.now ?? new Date();
  const rawOffset = options?.browserOffsetMinutes ?? -now.getTimezoneOffset();
  const browserOffset = rawOffset === 0 ? 0 : rawOffset;
  const countryOffsets = collectCountryCurrentOffsets(zones, now);

  if (countryOffsets.has(browserOffset)) {
    return {
      browserTimezone,
      canonicalTimezone,
      countryTimezones: names,
      status: 'ok',
      kind: 'offset_match',
      countryLabel,
      message: `Múi giờ trình duyệt (${displayTz}) không nằm trong danh sách chuẩn nhưng cùng độ lệch UTC hiện tại với quốc gia của IP (${countryLabel}).`,
    };
  }

  return {
    browserTimezone,
    canonicalTimezone,
    countryTimezones: names,
    status: 'warn',
    kind: 'mismatch',
    countryLabel,
    message: `Múi giờ trình duyệt (${displayTz}) không khớp với quốc gia của IP (${countryLabel}). Nếu bạn đang dùng VPN, website có thể nhận ra sự chênh lệch này.`,
  };
}
