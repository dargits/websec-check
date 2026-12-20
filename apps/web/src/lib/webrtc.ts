export type CandidateType = 'host' | 'srflx' | 'prflx' | 'relay';

export interface ParsedCandidate {
  type: CandidateType;
  address: string;
  protocol: string;
  isMdns: boolean;
  family: 4 | 6 | null;
}

export type HostKind = 'blocked' | 'exposed_local' | 'mdns_hidden' | 'none';
export type SrflxKind =
  'blocked' | 'private_http_ip' | 'leak' | 'match' | 'diff_family' | 'found_no_http' | 'none';

export interface WebRtcEvaluation {
  available: boolean;
  candidates: ParsedCandidate[];
  httpIpIsPrivate: boolean;
  hostStatus: 'ok' | 'warn' | 'none';
  hostKind: HostKind;
  exposedLocalIps: string[];
  hostMessage: string;
  srflxStatus: 'ok' | 'warn' | 'info' | 'none';
  srflxKind: SrflxKind;
  srflxIps: string[];
  srflxMessage: string;
  issues: ('local_ip' | 'srflx_leak')[];
}

const STUN_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

const IPV4_RE = /^(?:\d{1,3}\.){3}\d{1,3}$/;

export function ipFamilyOf(address: string): 4 | 6 | null {
  if (address.endsWith('.local')) return null;
  if (IPV4_RE.test(address)) return 4;
  if (address.includes(':')) return 6;
  return null;
}

/**
 * Returns true if `ip` is a private, loopback, link-local, CGNAT, ULA, or
 * unspecified address (i.e. NOT a routable public client IP).
 * Used on `/privacy` to avoid false WebRTC leak warnings if a proxy/local setup
 * reports an internal IP like `172.18.0.1` or `127.0.0.1`.
 */
export function isPrivateOrReservedIp(raw: string | null | undefined): boolean {
  if (!raw) return true;
  const ip = raw
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '');
  if (!ip) return true;

  if (IPV4_RE.test(ip)) {
    const parts = ip.split('.').map(Number);
    const [a = 0, b = 0] = parts;
    if (parts.some((n) => n < 0 || n > 255)) return true;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
    if (a === 169 && b === 254) return true; // link-local
    if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918
    if (a === 192 && b === 168) return true; // RFC1918
    if (a >= 224) return true; // multicast / reserved
    return false;
  }

  if (ip.includes(':')) {
    if (ip === '::' || ip === '::1') return true;
    if (ip.startsWith('::ffff:')) return isPrivateOrReservedIp(ip.slice(7));
    if (ip.startsWith('fc') || ip.startsWith('fd')) return true; // ULA fc00::/7
    if (/^fe[89ab]/.test(ip)) return true; // link-local fe80::/10
    if (ip.startsWith('ff')) return true; // multicast
    return false;
  }

  return true;
}

/**
 * Parse a single ICE candidate SDP line, e.g.:
 * `candidate:123 1 udp 2122260223 192.168.1.5 54321 typ host generation 0`
 */
export function parseIceCandidate(raw: string): ParsedCandidate | null {
  const cleaned = raw.trim().replace(/^a=/, '');
  if (!cleaned.startsWith('candidate:')) return null;
  const parts = cleaned.split(/\s+/);
  if (parts.length < 8 || parts[6] !== 'typ') return null;
  const protocol = (parts[2] ?? '').toLowerCase();
  const address = (parts[4] ?? '').trim().toLowerCase();
  const type = parts[7] as CandidateType;
  if (type !== 'host' && type !== 'srflx' && type !== 'prflx' && type !== 'relay') {
    return null;
  }
  if (!address) return null;
  const isMdns = address.endsWith('.local');
  return {
    type,
    address,
    protocol,
    isMdns,
    family: ipFamilyOf(address),
  };
}

/**
 * Evaluate collected ICE candidates against the HTTP IP observed by `/api/ip` (§7).
 * When the HTTP IP is private/reserved (e.g. Docker bridge or localhost), skips
 * comparing srflx against it so we never show a false VPN leak warning.
 */
export function evaluateWebRtc(
  candidates: ParsedCandidate[],
  httpIp: string | null,
  httpFamily: 4 | 6 | null,
  available: boolean,
): WebRtcEvaluation {
  const httpIpIsPrivate = isPrivateOrReservedIp(httpIp);

  if (!available || candidates.length === 0) {
    return {
      available,
      candidates,
      httpIpIsPrivate,
      hostStatus: 'ok',
      hostKind: 'blocked',
      exposedLocalIps: [],
      hostMessage: 'WebRTC đã bị chặn hoặc tắt — không có địa chỉ nào bị lộ qua WebRTC.',
      srflxStatus: 'ok',
      srflxKind: 'blocked',
      srflxIps: [],
      srflxMessage: 'WebRTC đã bị chặn hoặc tắt.',
      issues: [],
    };
  }

  const issues: ('local_ip' | 'srflx_leak')[] = [];

  // 1. Evaluate `host` candidates (local IP vs mDNS)
  const hostCandidates = candidates.filter((c) => c.type === 'host');
  const exposedLocal = hostCandidates.filter((c) => !c.isMdns && c.family !== null);
  const exposedLocalIps = [...new Set(exposedLocal.map((c) => c.address))];
  const mdnsOnly = hostCandidates.length > 0 && exposedLocal.length === 0;

  let hostStatus: WebRtcEvaluation['hostStatus'] = 'none';
  let hostKind: HostKind = 'none';
  let hostMessage = 'Không có candidate nội bộ (host).';

  if (exposedLocalIps.length > 0) {
    hostStatus = 'warn';
    hostKind = 'exposed_local';
    hostMessage = `Trình duyệt để lộ địa chỉ IP nội bộ: ${exposedLocalIps.join(', ')}.`;
    issues.push('local_ip');
  } else if (mdnsOnly) {
    hostStatus = 'ok';
    hostKind = 'mdns_hidden';
    hostMessage = 'Trình duyệt đã ẩn IP nội bộ bằng mDNS (.local).';
  }

  // 2. Evaluate `srflx` candidates (public IP via STUN vs HTTP IP)
  const srflxCandidates = candidates.filter((c) => c.type === 'srflx');
  const uniqueSrflx = [...new Set(srflxCandidates.map((c) => c.address))];
  const normalizedHttp = httpIp?.trim().toLowerCase() ?? null;

  let srflxStatus: WebRtcEvaluation['srflxStatus'] = 'none';
  let srflxKind: SrflxKind = 'none';
  let srflxIps: string[] = uniqueSrflx;
  let srflxMessage = 'Không phát hiện IP công khai từ máy chủ STUN (srflx).';

  if (httpIpIsPrivate) {
    srflxStatus = 'info';
    srflxKind = 'private_http_ip';
    srflxMessage = 'Không xác định được IP công khai qua HTTP nên chưa thể đối chiếu rò rỉ WebRTC.';
  } else if (srflxCandidates.length > 0 && normalizedHttp) {
    const sameFamilyDifferent = srflxCandidates.filter(
      (c) => c.address !== normalizedHttp && httpFamily !== null && c.family === httpFamily,
    );
    const diffFamilyOnly = srflxCandidates.filter(
      (c) =>
        c.address !== normalizedHttp && httpFamily !== null && c.family !== null && c.family !== httpFamily,
    );

    if (sameFamilyDifferent.length > 0) {
      srflxStatus = 'warn';
      srflxKind = 'leak';
      srflxIps = [...new Set(sameFamilyDifferent.map((c) => c.address))];
      srflxMessage = `WebRTC để lộ IP khác với IP website thấy (${srflxIps.join(', ')}) — VPN/proxy có thể đang bị rò rỉ.`;
      issues.push('srflx_leak');
    } else if (uniqueSrflx.includes(normalizedHttp)) {
      srflxStatus = 'ok';
      srflxKind = 'match';
      srflxIps = [normalizedHttp];
      srflxMessage = `IP từ WebRTC (${normalizedHttp}) trùng khớp với IP HTTP.`;
    } else if (diffFamilyOnly.length > 0) {
      srflxStatus = 'info';
      srflxKind = 'diff_family';
      srflxIps = [...new Set(diffFamilyOnly.map((c) => c.address))];
      srflxMessage = `WebRTC trả về IP thuộc họ giao thức khác (${srflxIps.join(', ')}) so với IP HTTP (IPv${httpFamily}). Điều này thường do mạng dual-stack IPv4/IPv6 và không hẳn là rò rỉ VPN.`;
    }
  } else if (uniqueSrflx.length > 0) {
    srflxStatus = 'info';
    srflxKind = 'found_no_http';
    srflxMessage = `Phát hiện IP qua STUN: ${uniqueSrflx.join(', ')}.`;
  }

  return {
    available,
    candidates,
    httpIpIsPrivate,
    hostStatus,
    hostKind,
    exposedLocalIps,
    hostMessage,
    srflxStatus,
    srflxKind,
    srflxIps,
    srflxMessage,
    issues,
  };
}

/**
 * Run a short-lived RTCPeerConnection entirely in the visitor's browser to
 * gather ICE candidates. Results are NEVER sent to the server (§7).
 */
export async function collectWebRtcCandidates(
  timeoutMs = 5_000,
): Promise<{ available: boolean; candidates: ParsedCandidate[] }> {
  if (typeof window === 'undefined' || typeof window.RTCPeerConnection !== 'function') {
    return { available: false, candidates: [] };
  }

  const seen = new Map<string, ParsedCandidate>();
  let pc: RTCPeerConnection | null = null;

  try {
    pc = new window.RTCPeerConnection({ iceServers: STUN_SERVERS });
    const conn = pc;
    conn.createDataChannel('websec-privacy-probe');

    const done = new Promise<void>((resolve) => {
      const timer = window.setTimeout(resolve, timeoutMs);
      const finish = () => {
        window.clearTimeout(timer);
        resolve();
      };
      conn.addEventListener('icegatheringstatechange', () => {
        if (conn.iceGatheringState === 'complete') finish();
      });
      conn.addEventListener('icecandidate', (event) => {
        if (!event.candidate) {
          finish();
          return;
        }
        const parsed = parseIceCandidate(event.candidate.candidate);
        if (parsed) {
          seen.set(`${parsed.type}:${parsed.address}:${parsed.protocol}`, parsed);
        }
      });
    });

    const offer = await conn.createOffer();
    await conn.setLocalDescription(offer);
    await done;

    return { available: true, candidates: [...seen.values()] };
  } catch {
    return { available: false, candidates: [] };
  } finally {
    try {
      pc?.close();
    } catch {
      // ignore
    }
  }
}
