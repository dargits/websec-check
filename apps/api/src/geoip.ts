import fs from 'node:fs';
import path from 'node:path';
import ipaddr from 'ipaddr.js';
import maxmind, { type AsnResponse, type CountryResponse, type Reader } from 'maxmind';
import type { Logger } from 'pino';

export interface GeoLookupResult {
  country: { code: string; name: string } | null;
  asn: { number: number; org: string } | null;
}

export interface GeoIpService {
  lookup(ip: string): GeoLookupResult;
}

export function normalizeClientIp(raw: string | undefined): { ip: string; family: 4 | 6 } {
  const cleaned = (raw ?? '').trim().replace(/^\[|\]$/g, '');
  if (!cleaned) return { ip: '127.0.0.1', family: 4 };
  try {
    let addr = ipaddr.parse(cleaned);
    if (addr.kind() === 'ipv6' && (addr as ipaddr.IPv6).isIPv4MappedAddress()) {
      addr = (addr as ipaddr.IPv6).toIPv4Address();
    }
    return {
      ip: addr.toString(),
      family: addr.kind() === 'ipv6' ? 6 : 4,
    };
  } catch {
    return { ip: cleaned, family: cleaned.includes(':') ? 6 : 4 };
  }
}

export async function createGeoIpService(
  geoipDir: string | undefined,
  logger: Logger,
): Promise<GeoIpService> {
  const candidates = geoipDir
    ? [path.resolve(geoipDir)]
    : [path.resolve(process.cwd(), 'data/geoip'), path.resolve(process.cwd(), '../../data/geoip')];

  const dir = candidates.find((d) => fs.existsSync(d));
  let countryReader: Reader<CountryResponse> | null = null;
  let asnReader: Reader<AsnResponse> | null = null;

  if (dir) {
    const countryPath = path.join(dir, 'dbip-country-lite.mmdb');
    const asnPath = path.join(dir, 'dbip-asn-lite.mmdb');
    if (fs.existsSync(countryPath)) {
      try {
        countryReader = await maxmind.open<CountryResponse>(countryPath);
        logger.info('loaded DB-IP country database');
      } catch (err) {
        logger.warn({ err }, 'failed to open DB-IP country database');
      }
    }
    if (fs.existsSync(asnPath)) {
      try {
        asnReader = await maxmind.open<AsnResponse>(asnPath);
        logger.info('loaded DB-IP ASN database');
      } catch (err) {
        logger.warn({ err }, 'failed to open DB-IP ASN database');
      }
    }
  } else {
    logger.info('GeoIP directory not found; /api/ip will return null country/asn');
  }

  return {
    lookup(ip: string): GeoLookupResult {
      let country: GeoLookupResult['country'] = null;
      let asn: GeoLookupResult['asn'] = null;
      if (countryReader) {
        try {
          const c = countryReader.get(ip);
          const code = c?.country?.iso_code;
          const name = c?.country?.names?.en;
          if (code && name) country = { code, name };
        } catch {
          // invalid IP for reader
        }
      }
      if (asnReader) {
        try {
          const a = asnReader.get(ip);
          if (a?.autonomous_system_number && a.autonomous_system_organization) {
            asn = { number: a.autonomous_system_number, org: a.autonomous_system_organization };
          }
        } catch {
          // ignore
        }
      }
      return { country, asn };
    },
  };
}
