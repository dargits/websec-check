import { Router } from 'express';
import type { IpInfo } from '@websec/shared';
import { normalizeClientIp, type GeoIpService } from '../geoip.js';
import type { RateLimiters } from '../rate-limit.js';

export interface IpRouterDeps {
  geoip: GeoIpService;
  limiters: RateLimiters;
}

export function ipRouter(deps: IpRouterDeps): Router {
  const router = Router();

  router.get('/api/ip', deps.limiters.getIp, (req, res) => {
    const { ip, family } = normalizeClientIp(req.ip);
    const { country, asn } = deps.geoip.lookup(ip);
    const acceptLanguage = String(req.headers['accept-language'] ?? '').slice(0, 200);

    const body: IpInfo = {
      ip,
      family,
      country,
      asn,
      acceptLanguage,
    };
    res.setHeader('Cache-Control', 'no-store');
    res.json(body);
  });

  return router;
}
