import http from 'node:http';
import net from 'node:net';
import { afterEach, beforeAll, afterAll, describe, expect, it, vi } from 'vitest';
import { EgressProxy, parseAuthority, type EgressProxyOptions } from '../src/security/egress-proxy.js';
import type { Resolver } from '../src/security/safe-dns.js';
import type { PolicyOptions } from '../src/security/url-policy.js';

/** Send a raw CONNECT and return the status code + the socket (left open on 200). */
function rawConnect(proxyPort: number, authority: string): Promise<{ status: number; socket: net.Socket }> {
  return new Promise((resolve, reject) => {
    const socket = net.connect(proxyPort, '127.0.0.1', () => {
      socket.write(`CONNECT ${authority} HTTP/1.1\r\nHost: ${authority}\r\n\r\n`);
    });
    let buf = '';
    const onData = (chunk: Buffer) => {
      buf += chunk.toString('latin1');
      const end = buf.indexOf('\r\n\r\n');
      if (end === -1) return;
      socket.off('data', onData);
      const status = Number(/^HTTP\/1\.1 (\d{3})/.exec(buf)?.[1] ?? 0);
      resolve({ status, socket });
    };
    socket.on('data', onData);
    socket.on('error', reject);
    // Connection reset/closed without a status line.
    socket.on('close', () => resolve({ status: 0, socket }));
  });
}

/** Plain HTTP request through the proxy using absolute-URI form. */
function proxiedGet(
  proxyPort: number,
  url: string,
): Promise<{ status: number; body: string; headers: http.IncomingHttpHeaders }> {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const req = http.request(
      { host: '127.0.0.1', port: proxyPort, method: 'GET', path: url, headers: { host: u.host } },
      (res) => {
        let body = '';
        res.on('data', (c: Buffer) => (body += c.toString()));
        res.on('end', () => resolve({ status: res.statusCode ?? 0, body, headers: res.headers }));
      },
    );
    req.on('error', reject);
    req.end();
  });
}

let echoServer: net.Server;
let echoPort: number;
let echoConnections = 0;
let httpServer: http.Server;
let httpPort: number;
const seenHosts: string[] = [];

beforeAll(async () => {
  echoServer = net.createServer((s) => {
    echoConnections += 1;
    s.on('data', (d) => s.write(d));
    s.on('error', () => s.destroy());
  });
  await new Promise<void>((r) => echoServer.listen(0, '127.0.0.1', r));
  echoPort = (echoServer.address() as net.AddressInfo).port;

  httpServer = http.createServer((req, res) => {
    seenHosts.push(req.headers.host ?? '');
    if (req.url === '/redirect-internal') {
      res.writeHead(302, { location: 'http://169.254.169.254/latest/meta-data/' });
      res.end();
      return;
    }
    if (req.url === '/big') {
      res.writeHead(200, { 'content-type': 'application/octet-stream' });
      res.end(Buffer.alloc(64 * 1024));
      return;
    }
    res.writeHead(200, { 'content-type': 'text/plain', 'set-cookie': ['a=1', 'b=2'] });
    res.end(`hello ${req.url}`);
  });
  await new Promise<void>((r) => httpServer.listen(0, '127.0.0.1', r));
  httpPort = (httpServer.address() as net.AddressInfo).port;
});

afterAll(async () => {
  await new Promise<void>((r) => echoServer.close(() => r()));
  await new Promise<void>((r) => httpServer.close(() => r()));
});

const proxies: EgressProxy[] = [];
afterEach(async () => {
  await Promise.all(proxies.splice(0).map((p) => p.close()));
});

async function startProxy(opts: Partial<EgressProxyOptions> & { policy: PolicyOptions }) {
  const proxy = new EgressProxy(opts);
  proxies.push(proxy);
  const port = await proxy.listen(0);
  return { proxy, port };
}

const strictPolicy: PolicyOptions = { allowedPorts: [80, 443], blockedHosts: [], allowLoopback: false };

describe('egress proxy: production policy', () => {
  it('CONNECT 127.0.0.1:443 → 403', async () => {
    const { proxy, port } = await startProxy({ policy: strictPolicy });
    const { status, socket } = await rawConnect(port, '127.0.0.1:443');
    socket.destroy();
    expect(status).toBe(403);
    expect(proxy.stats.blocked).toBe(1);
  });

  it('CONNECT to a host resolving to 10.0.0.5 → 403', async () => {
    const resolver: Resolver = async () => [{ address: '10.0.0.5', family: 4 }];
    const { proxy, port } = await startProxy({ policy: strictPolicy, resolver });
    const { status, socket } = await rawConnect(port, 'evil.example:443');
    socket.destroy();
    expect(status).toBe(403);
    expect(proxy.stats.blockedHosts).toEqual(['evil.example']);
  });

  it.each(['169.254.169.254:80', '[::1]:443', '[fd00:ec2::254]:80', 'localhost:443', 'intranet:443'])(
    'CONNECT %s → 403',
    async (authority) => {
      const { port } = await startProxy({ policy: strictPolicy });
      const { status, socket } = await rawConnect(port, authority);
      socket.destroy();
      expect(status).toBe(403);
    },
  );

  it('CONNECT to a disallowed port → 403', async () => {
    const resolver: Resolver = async () => [{ address: '93.184.215.14', family: 4 }];
    const { port } = await startProxy({ policy: strictPolicy, resolver });
    const { status, socket } = await rawConnect(port, 'public.example:22');
    socket.destroy();
    expect(status).toBe(403);
  });

  it('plain HTTP to a private/metadata target → 403', async () => {
    const { port } = await startProxy({ policy: strictPolicy });
    expect((await proxiedGet(port, 'http://169.254.169.254/latest/meta-data/')).status).toBe(403);
    expect((await proxiedGet(port, 'http://10.0.0.1/')).status).toBe(403);
  });

  it('DNS failure → 502 (not counted as policy block)', async () => {
    const resolver: Resolver = async () => {
      throw new Error('ENOTFOUND');
    };
    const { proxy, port } = await startProxy({ policy: strictPolicy, resolver });
    const { status, socket } = await rawConnect(port, 'nx.example:443');
    socket.destroy();
    expect(status).toBe(502);
    expect(proxy.stats.blocked).toBe(0);
  });

  it('refuses origin-form requests (direct use of the proxy)', async () => {
    const { port } = await startProxy({ policy: strictPolicy });
    const res = await new Promise<number>((resolve, reject) => {
      http
        .get({ host: '127.0.0.1', port, path: '/' }, (r) => {
          r.resume();
          resolve(r.statusCode ?? 0);
        })
        .on('error', reject);
    });
    expect(res).toBe(400);
  });
});

describe('egress proxy: allowed targets (local test servers via injected resolver)', () => {
  // Test servers live on 127.0.0.1, so loopback is allowed here (test-only flag)
  // and the test server ports are added to the port allowlist.
  const policyFor = (ports: number[]): PolicyOptions => ({
    allowedPorts: ports,
    blockedHosts: [],
    allowLoopback: true,
  });
  const localResolver: Resolver = async (host) => {
    if (host === 'allowed.example') return [{ address: '127.0.0.1', family: 4 }];
    if (host === 'private.example') return [{ address: '10.0.0.5', family: 4 }];
    throw new Error('ENOTFOUND');
  };

  it('allowed host → tunnel established and data flows', async () => {
    const { proxy, port } = await startProxy({ policy: policyFor([echoPort]), resolver: localResolver });
    const before = echoConnections;
    const { status, socket } = await rawConnect(port, `allowed.example:${echoPort}`);
    expect(status).toBe(200);
    const echoed = await new Promise<string>((resolve) => {
      socket.once('data', (d) => resolve(d.toString()));
      socket.write('ping');
    });
    socket.destroy();
    expect(echoed).toBe('ping');
    expect(echoConnections).toBe(before + 1);
    expect(proxy.stats.connections).toBe(1);
    expect(proxy.stats.bytes).toBeGreaterThan(0);
  });

  it('private host is still rejected with the test flag on', async () => {
    const { port } = await startProxy({ policy: policyFor([echoPort]), resolver: localResolver });
    const { status, socket } = await rawConnect(port, `private.example:${echoPort}`);
    socket.destroy();
    expect(status).toBe(403);
  });

  it('DNS rebinding: resolves once and connects to the validated IP', async () => {
    let calls = 0;
    // First answer is "safe", any later answer would be internal.
    const rebinding: Resolver = async () => {
      calls += 1;
      return [{ address: calls === 1 ? '127.0.0.1' : '10.0.0.5', family: 4 }];
    };
    const { port } = await startProxy({ policy: policyFor([echoPort]), resolver: rebinding });
    const { status, socket } = await rawConnect(port, `rebind.example:${echoPort}`);
    socket.destroy();
    expect(status).toBe(200);
    expect(calls).toBe(1);
  });

  it('plain HTTP is forwarded with the original Host header, redirects are not followed', async () => {
    const { proxy, port } = await startProxy({ policy: policyFor([httpPort, 80]), resolver: localResolver });
    const ok = await proxiedGet(port, `http://allowed.example:${httpPort}/hi?x=1`);
    expect(ok.status).toBe(200);
    expect(ok.body).toBe('hello /hi?x=1');
    expect(ok.headers['set-cookie']).toEqual(['a=1', 'b=2']);
    expect(seenHosts.at(-1)).toBe(`allowed.example:${httpPort}`);

    const redirect = await proxiedGet(port, `http://allowed.example:${httpPort}/redirect-internal`);
    expect(redirect.status).toBe(302);
    // The client following the redirect goes through the proxy again → blocked.
    const followed = await proxiedGet(port, String(redirect.headers.location));
    expect(followed.status).toBe(403);
    expect(proxy.stats.blocked).toBe(1);
  });
});

describe('egress proxy: per-scan limits', () => {
  const policy: PolicyOptions = { allowedPorts: [], blockedHosts: [], allowLoopback: true };
  const resolver: Resolver = async () => [{ address: '127.0.0.1', family: 4 }];

  it('trips the connection limit', async () => {
    const onLimitExceeded = vi.fn();
    const { proxy, port } = await startProxy({
      policy: { ...policy, allowedPorts: [echoPort] },
      resolver,
      maxConnections: 2,
      onLimitExceeded,
    });
    const a = await rawConnect(port, `a.example:${echoPort}`);
    const b = await rawConnect(port, `b.example:${echoPort}`);
    const c = await rawConnect(port, `c.example:${echoPort}`);
    [a, b, c].forEach((r) => r.socket.destroy());
    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
    expect(c.status).toBe(403);
    expect(onLimitExceeded).toHaveBeenCalledWith('connections');
    expect(proxy.stats.limitExceeded).toBe('connections');
  });

  it('trips the byte limit', async () => {
    const onLimitExceeded = vi.fn();
    const { proxy, port } = await startProxy({
      policy: { ...policy, allowedPorts: [httpPort] },
      resolver,
      maxBytes: 10 * 1024,
      onLimitExceeded,
    });
    await proxiedGet(port, `http://big.example:${httpPort}/big`).catch(() => undefined);
    expect(onLimitExceeded).toHaveBeenCalledWith('bytes');
    expect(proxy.stats.limitExceeded).toBe('bytes');
    const after = await rawConnect(port, `x.example:${httpPort}`);
    after.socket.destroy();
    expect(after.status).toBe(403);
  });
});

describe('egress proxy: resolver injection guard', () => {
  it('refuses an injected resolver outside NODE_ENV=test', () => {
    const original = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      expect(() => new EgressProxy({ policy: strictPolicy, resolver: async () => [] })).toThrow();
    } finally {
      process.env.NODE_ENV = original;
    }
  });
});

describe('parseAuthority', () => {
  it.each([
    ['example.com:443', { host: 'example.com', port: 443 }],
    ['[::1]:443', { host: '::1', port: 443 }],
    ['Example.COM.:80', { host: 'example.com', port: 80 }],
  ])('%s', (input, expected) => {
    expect(parseAuthority(input)).toEqual(expected);
  });
  it.each(['example.com', 'example.com:0', 'example.com:99999', 'a:b:c', ''])('rejects %s', (input) => {
    expect(parseAuthority(input)).toBeNull();
  });
});
