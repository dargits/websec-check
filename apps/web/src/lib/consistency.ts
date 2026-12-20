import { getTimezonesForCountry } from 'countries-and-timezones';

export interface TimezoneCheckResult {
  browserTimezone: string;
  countryTimezones: string[];
  status: 'ok' | 'warn' | 'info';
  message: string;
}

/** Convert a 2-letter ISO country code (e.g. "VN") into a flag emoji. */
export function countryFlag(code: string | null | undefined): string {
  if (!code || !/^[A-Za-z]{2}$/.test(code)) return '';
  const upper = code.toUpperCase();
  return String.fromCodePoint(0x1f1e6 + upper.charCodeAt(0) - 65, 0x1f1e6 + upper.charCodeAt(1) - 65);
}

/**
 * Compare the browser's timezone against the timezones of the IP's country (§7).
 */
export function checkTimezoneConsistency(
  browserTimezone: string,
  countryCode: string | null,
  countryName: string | null,
): TimezoneCheckResult {
  if (!countryCode) {
    return {
      browserTimezone,
      countryTimezones: [],
      status: 'info',
      message: 'Không có dữ liệu quốc gia từ IP để đối chiếu múi giờ.',
    };
  }

  const zones = getTimezonesForCountry(countryCode.toUpperCase()) ?? [];
  const names: string[] = zones.map((z) => z.name);
  if (names.length === 0) {
    return {
      browserTimezone,
      countryTimezones: [],
      status: 'info',
      message: `Chưa có danh sách múi giờ cho quốc gia ${countryName ?? countryCode}.`,
    };
  }

  const matched = names.includes(browserTimezone);
  if (matched) {
    return {
      browserTimezone,
      countryTimezones: names,
      status: 'ok',
      message: `Múi giờ trình duyệt (${browserTimezone}) khớp với quốc gia của IP (${countryName ?? countryCode}).`,
    };
  }

  return {
    browserTimezone,
    countryTimezones: names,
    status: 'warn',
    message: `Múi giờ trình duyệt (${browserTimezone}) không khớp với quốc gia của IP (${countryName ?? countryCode}). Nếu bạn đang dùng VPN, website có thể nhận ra sự chênh lệch này.`,
  };
}
