import type { RequestHandler } from 'express';
import helmet from 'helmet';
import type { Config } from './config.js';

/**
 * Security headers for the app's own responses. The app must score "A" on its
 * own scanner (§8), so this mirrors the scanner's rules.
 */
export function securityHeaders(config: Pick<Config, 'NODE_ENV'>): RequestHandler[] {
  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    'script-src': ["'self'"],
    'style-src': ["'self'"],
    'img-src': ["'self'", 'data:'],
    'font-src': ["'self'"],
    'connect-src': ["'self'"],
    'object-src': ["'none'"],
    'base-uri': ["'none'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'none'"],
    'script-src-attr': ["'none'"],
  };
  if (config.NODE_ENV === 'production') {
    // Only in production: on plain-http localhost it would break dev.
    directives['upgrade-insecure-requests'] = [];
  }

  const permissionsPolicy: RequestHandler = (_req, res, next) => {
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=(), usb=(), display-capture=()',
    );
    next();
  };

  return [
    helmet({
      contentSecurityPolicy: { useDefaults: false, directives },
      strictTransportSecurity: { maxAge: 63_072_000, includeSubDomains: true, preload: false },
      frameguard: { action: 'deny' },
      referrerPolicy: { policy: 'no-referrer' },
      crossOriginOpenerPolicy: { policy: 'same-origin' },
      crossOriginResourcePolicy: { policy: 'same-origin' },
      // xPoweredBy middleware stays enabled (removes X-Powered-By).
    }),
    permissionsPolicy,
  ];
}
