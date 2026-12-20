/**
 * Layer 3 of the SSRF defense (§6) — the real enforcement point.
 *
 * A tiny HTTP proxy bound to 127.0.0.1 that Chromium and the Playwright request
 * context must use. For every connection it:
 *   1. checks the port policy,
 *   2. resolves DNS exactly once and validates EVERY address,
 *   3. opens the TCP socket to the *validated IP*, never to the hostname,
 * which defeats DNS rebinding and covers redirects, iframes, subresources,
 * fetch/XHR and WebSockets (Chromium tunnels wss/ws through CONNECT).
 *
 * Supports `CONNECT host:port` and absolute-URI plain-HTTP requests. Anything
 * else is refused. Rejected connections get a bare 403 with no details.
 */
import http from 'node:http';
import net from 'node:net';
import type { Duplex } from 'node:stream';
import { checkPort, normalizeHostname, type PolicyOptions } from './url-policy.js';
import { pickResolver, resolveAndValidate, type ResolvedAddress, type Resolver } from './safe-dns.js';

export type LimitKind = 'connections' | 'bytes';

export interface EgressProxyOptions {
  policy: PolicyOptions;
  /** Test-only (NODE_ENV=test). */
  resolver?: Resolver;
  /** Max proxied connections/requests. Default: unlimited. Per-scan proxies use 150. */
  maxConnections?: number;
  /** Max bytes transferred in both directions. Default: unlimited. Per-scan proxies use 15 MB. */
  maxBytes?: number;
  /** TCP connect timeout per address. */
  connectTimeoutMs?: number;
  /** Idle timeout for tunnels/requests. */
  idleTimeoutMs?: number;
  onLimitExceeded?: (kind: LimitKind) => void;
}

export interface EgressStats {
  connections: number;
  blocked: number;
  bytes: number;
  limitExceeded: LimitKind | null;
  /** Hostnames of blocked targets (internal diagnostics/tests only; never exposed via the API). */
  blockedHosts: string[];
}

export const SCAN_MAX_CONNECTIONS = 150;
export const SCAN_MAX_BYTES = 15 * 1024 * 1024;

const HOP_BY_HOP = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'proxy-connection',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
]);

const FORBIDDEN_RESPONSE = 'HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\nConnection: close\r\n\r\n';
const BAD_GATEWAY_RESPONSE = 'HTTP/1.1 502 Bad Gateway\r\nContent-Length: 0\r\nConnection: close\r\n\r\n';
const BAD_REQUEST_RESPONSE = 'HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\nConnection: close\r\n\r\n';

/** Parse a CONNECT authority (`host:port`, `[v6]:port`). */
export function parseAuthority(authority: string): { host: string; port: number } | null {
  const m = /^(\[[0-9a-fA-F:.]+\]|[^:[\]/\s]+):(\d{1,5})$/.exec(authority);
  if (!m || !m[1] || !m[2]) return null;
  const port = Number(m[2]);
  if (port < 1 || port > 65535) return null;
  return { host: normalizeHostname(m[1]), port };
}

export class EgressProxy {
  readonly stats: EgressStats = {
    connections: 0,
    blocked: 0,
    bytes: 0,
    limitExceeded: null,
    blockedHosts: [],
  };
  private readonly server: http.Server;
  private readonly resolver: Resolver;
  private readonly sockets = new Set<Duplex>();
  private readonly opts: Required<Omit<EgressProxyOptions, 'resolver' | 'onLimitExceeded'>> &
    Pick<EgressProxyOptions, 'onLimitExceeded'>;

  constructor(options: EgressProxyOptions) {
    this.resolver = pickResolver(options.resolver);
    this.opts = {
      policy: options.policy,
      maxConnections: options.maxConnections ?? Number.POSITIVE_INFINITY,
      maxBytes: options.maxBytes ?? Number.POSITIVE_INFINITY,
      connectTimeoutMs: options.connectTimeoutMs ?? 8_000,
      idleTimeoutMs: options.idleTimeoutMs ?? 20_000,
      onLimitExceeded: options.onLimitExceeded,
    };
    this.server = http.createServer();
    this.server.on('connection', (s: net.Socket) => this.track(s));
    this.server.on('connect', (req: http.IncomingMessage, socket: Duplex, head: Buffer) => {
      void this.handleConnect(req, socket, head);
    });
    this.server.on('request', (req: http.IncomingMessage, res: http.ServerResponse) => {
      void this.handleHttp(req, res);
    });
    // Plain-HTTP upgrade requests are not supported (Chromium uses CONNECT for ws://).
    this.server.on('upgrade', (_req: http.IncomingMessage, socket: Duplex) => {
      socket.end(FORBIDDEN_RESPONSE);
    });
    this.server.on('clientError', (_err, socket: Duplex) => {
      if (socket.writable) socket.end(BAD_REQUEST_RESPONSE);
      else socket.destroy();
    });
  }

  /** Listen on 127.0.0.1. Returns the bound port (use 0 for an ephemeral port). */
  listen(port = 0): Promise<number> {
    return new Promise((resolve, reject) => {
      this.server.once('error', reject);
      this.server.listen(port, '127.0.0.1', () => {
        this.server.off('error', reject);
        const addr = this.server.address();
        resolve(typeof addr === 'object' && addr ? addr.port : port);
      });
    });
  }

  get port(): number {
    const addr = this.server.address();
    return typeof addr === 'object' && addr ? addr.port : 0;
  }

  /** Stop listening and destroy every open socket. */
  close(): Promise<void> {
    for (const s of this.sockets) s.destroy();
    this.sockets.clear();
    return new Promise((resolve) => {
      if (!this.server.listening) {
        resolve();
        return;
      }
      this.server.close(() => resolve());
    });
  }

  // ---------------------------------------------------------------------------

  private track(s: Duplex): void {
    this.sockets.add(s);
    s.once('close', () => this.sockets.delete(s));
  }

  private recordBlocked(host: string): void {
    this.stats.blocked += 1;
    if (this.stats.blockedHosts.length < 50) this.stats.blockedHosts.push(host);
  }

  /** Mark the limit as exceeded and kill every open socket (except the one being answered). */
  private tripLimit(kind: LimitKind, except?: Duplex): void {
    if (this.stats.limitExceeded) return;
    this.stats.limitExceeded = kind;
    for (const s of this.sockets) if (s !== except) s.destroy();
    this.opts.onLimitExceeded?.(kind);
  }

  private addBytes(n: number): void {
    this.stats.bytes += n;
    if (this.stats.bytes > this.opts.maxBytes) this.tripLimit('bytes');
  }

  /** Count a new connection; returns false if limits are already exceeded. */
  private admit(clientSocket: Duplex): boolean {
    if (this.stats.limitExceeded) return false;
    this.stats.connections += 1;
    if (this.stats.connections > this.opts.maxConnections) {
      this.tripLimit('connections', clientSocket);
      return false;
    }
    return true;
  }

  /** Port policy + DNS validation. Returns validated addresses or null (already counted as blocked). */
  private async authorize(
    host: string,
    port: number,
  ): Promise<{ addresses: ResolvedAddress[] } | { blocked: true } | { dnsFailed: true }> {
    if (!checkPort(port, this.opts.policy).ok) {
      this.recordBlocked(host);
      return { blocked: true };
    }
    const verdict = await resolveAndValidate(host, this.opts.policy, this.resolver);
    if (!verdict.ok) {
      if ('dnsFailed' in verdict && verdict.dnsFailed) return { dnsFailed: true };
      this.recordBlocked(host);
      return { blocked: true };
    }
    return { addresses: verdict.addresses };
  }

  /** Connect to the first reachable validated IP. */
  private connectToValidated(addresses: ResolvedAddress[], port: number): Promise<net.Socket> {
    const tryOne = (i: number): Promise<net.Socket> =>
      new Promise<net.Socket>((resolve, reject) => {
        const target = addresses[i];
        if (!target) {
          reject(new Error('no reachable address'));
          return;
        }
        // Connect to the IP literal: no second DNS lookup can happen here.
        const sock = net.connect({ host: target.address, port, family: target.family });
        const timer = setTimeout(
          () => sock.destroy(new Error('connect timeout')),
          this.opts.connectTimeoutMs,
        );
        sock.once('connect', () => {
          clearTimeout(timer);
          resolve(sock);
        });
        sock.once('error', (err) => {
          clearTimeout(timer);
          reject(err);
        });
      }).catch((err: unknown) => {
        if (i + 1 < addresses.length) return tryOne(i + 1);
        throw err;
      });
    return tryOne(0);
  }

  private async handleConnect(req: http.IncomingMessage, client: Duplex, head: Buffer): Promise<void> {
    client.on('error', () => client.destroy());
    const target = parseAuthority(req.url ?? '');
    if (!target) {
      client.end(BAD_REQUEST_RESPONSE);
      return;
    }
    if (!this.admit(client)) {
      this.recordBlocked(target.host);
      client.end(FORBIDDEN_RESPONSE);
      return;
    }
    const auth = await this.authorize(target.host, target.port);
    if ('blocked' in auth) {
      client.end(FORBIDDEN_RESPONSE);
      return;
    }
    if ('dnsFailed' in auth) {
      client.end(BAD_GATEWAY_RESPONSE);
      return;
    }
    let upstream: net.Socket;
    try {
      upstream = await this.connectToValidated(auth.addresses, target.port);
    } catch {
      if (!client.destroyed) client.end(BAD_GATEWAY_RESPONSE);
      return;
    }
    if (client.destroyed || this.stats.limitExceeded) {
      upstream.destroy();
      return;
    }
    this.track(upstream);
    upstream.setTimeout(this.opts.idleTimeoutMs, () => upstream.destroy());
    upstream.on('error', () => client.destroy());
    client.on('close', () => upstream.destroy());
    upstream.on('close', () => client.destroy());

    upstream.on('data', (chunk: Buffer) => this.addBytes(chunk.length));
    client.on('data', (chunk: Buffer) => this.addBytes(chunk.length));

    client.write('HTTP/1.1 200 Connection Established\r\n\r\n');
    if (head.length > 0) {
      this.addBytes(head.length);
      upstream.write(head);
    }
    upstream.pipe(client);
    client.pipe(upstream);
  }

  private async handleHttp(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
    const deny = (status: number) => {
      if (!res.headersSent) res.writeHead(status, { 'content-length': '0', connection: 'close' });
      res.end();
    };
    let url: URL;
    try {
      url = new URL(req.url ?? '');
    } catch {
      deny(400); // origin-form request: someone talking to the proxy directly
      return;
    }
    if (url.protocol !== 'http:' || url.username || url.password) {
      deny(400);
      return;
    }
    const host = normalizeHostname(url.hostname);
    const port = url.port === '' ? 80 : Number(url.port);
    if (!this.admit(req.socket)) {
      this.recordBlocked(host);
      deny(403);
      return;
    }
    const auth = await this.authorize(host, port);
    if ('blocked' in auth) {
      deny(403);
      return;
    }
    if ('dnsFailed' in auth) {
      deny(502);
      return;
    }

    let socket: net.Socket;
    try {
      socket = await this.connectToValidated(auth.addresses, port);
    } catch {
      deny(502);
      return;
    }
    this.track(socket);

    const headers: http.OutgoingHttpHeaders = {};
    for (const [k, v] of Object.entries(req.headers)) {
      if (!HOP_BY_HOP.has(k) && v !== undefined) headers[k] = v;
    }
    headers.host = url.host;
    headers.connection = 'close';

    const upstreamReq = http.request({
      // The socket is already connected to the validated IP; createConnection
      // guarantees no other connection (and no DNS lookup) is made.
      createConnection: () => socket,
      method: req.method,
      path: `${url.pathname}${url.search}`,
      headers,
      setHost: false,
    });
    upstreamReq.setTimeout(this.opts.idleTimeoutMs, () => upstreamReq.destroy());
    upstreamReq.on('error', () => deny(502));
    upstreamReq.on('response', (upRes) => {
      const outHeaders: http.OutgoingHttpHeaders = {};
      for (const [k, v] of Object.entries(upRes.headers)) {
        if (!HOP_BY_HOP.has(k) && v !== undefined) outHeaders[k] = v;
      }
      res.writeHead(upRes.statusCode ?? 502, upRes.statusMessage, outHeaders);
      upRes.on('data', (chunk: Buffer) => this.addBytes(chunk.length));
      upRes.pipe(res);
    });
    req.on('data', (chunk: Buffer) => this.addBytes(chunk.length));
    req.pipe(upstreamReq);
  }
}
