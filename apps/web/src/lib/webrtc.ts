export type CandidateType = 'host' | 'srflx' | 'prflx' | 'relay';

export interface ParsedCandidate {
  type: CandidateType;
  address: string;
  protocol: string;
  isMdns: boolean;
  family: 4 | 6 | null;
}

export interface WebRtcEvaluation {
  available: boolean;
  candidates: ParsedCandidate[];
  hostStatus: 'ok' | 'warn' | 'none';
  hostMessage: string;
  srflxStatus: 'ok' | 'warn' | 'info' | 'none';
  srflxMessage: string;
  issues: string[];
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
 * Parse a single ICE candidate SDP line, e.g.:
 * `candidate:123 1 udp 2122260223 192.168.1.5 54321 typ host generation 0`
 */
export function parseIceCandidate(raw: string): ParsedCandidate | null {
  const cleaned = raw.trim().replace(/^a=/, '');
  if (!cleaned.startsWith('candidate:')) return null;
  const parts = cleaned.split(/\s+/);
  // 0: foundation, 1: component, 2: protocol, 3: priority, 4: address, 5: port, 6: "typ", 7: type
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
 */
export function evaluateWebRtc(
  candidates: ParsedCandidate[],
  httpIp: string | null,
  httpFamily: 4 | 6 | null,
  available: boolean,
): WebRtcEvaluation {
  if (!available || candidates.length === 0) {
    return {
      available,
      candidates,
      hostStatus: 'ok',
      hostMessage: 'WebRTC đã bị chặn hoặc tắt — không có địa chỉ nào bị lộ qua WebRTC.',
      srflxStatus: 'ok',
      srflxMessage: 'WebRTC đã bị chặn hoặc tắt.',
      issues: [],
    };
  }

  const issues: string[] = [];

  // 1. Evaluate `host` candidates (local IP vs mDNS)
  const hostCandidates = candidates.filter((c) => c.type === 'host');
  const exposedLocal = hostCandidates.filter((c) => !c.isMdns && c.family !== null);
  const mdnsOnly = hostCandidates.length > 0 && exposedLocal.length === 0;

  let hostStatus: WebRtcEvaluation['hostStatus'] = 'none';
  let hostMessage = 'Không có candidate nội bộ (host).';

  if (exposedLocal.length > 0) {
    hostStatus = 'warn';
    const uniqueIps = [...new Set(exposedLocal.map((c) => c.address))];
    hostMessage = `Trình duyệt để lộ địa chỉ IP nội bộ: ${uniqueIps.join(', ')}.`;
    issues.push('WebRTC để lộ địa chỉ IP mạng nội bộ (LAN).');
  } else if (mdnsOnly) {
    hostStatus = 'ok';
    hostMessage = 'Trình duyệt đã ẩn IP nội bộ bằng mDNS (.local).';
  }

  // 2. Evaluate `srflx` candidates (public IP via STUN vs HTTP IP)
  const srflxCandidates = candidates.filter((c) => c.type === 'srflx');
  const normalizedHttp = httpIp?.trim().toLowerCase() ?? null;

  let srflxStatus: WebRtcEvaluation['srflxStatus'] = 'none';
  let srflxMessage = 'Không phát hiện IP công khai từ máy chủ STUN (srflx).';

  if (srflxCandidates.length > 0 && normalizedHttp) {
    const uniqueSrflx = [...new Set(srflxCandidates.map((c) => c.address))];
    const sameFamilyDifferent = srflxCandidates.filter(
      (c) => c.address !== normalizedHttp && httpFamily !== null && c.family === httpFamily,
    );
    const diffFamilyOnly = srflxCandidates.filter(
      (c) =>
        c.address !== normalizedHttp && httpFamily !== null && c.family !== null && c.family !== httpFamily,
    );

    if (sameFamilyDifferent.length > 0) {
      srflxStatus = 'warn';
      const leaked = [...new Set(sameFamilyDifferent.map((c) => c.address))];
      srflxMessage = `WebRTC để lộ IP khác với IP website thấy (${leaked.join(', ')}) — VPN/proxy có thể đang bị rò rỉ.`;
      issues.push('WebRTC để lộ IP công khai khác với IP HTTP (nguy cơ rò rỉ VPN/proxy).');
    } else if (uniqueSrflx.includes(normalizedHttp)) {
      srflxStatus = 'ok';
      srflxMessage = `IP từ WebRTC (${normalizedHttp}) trùng khớp với IP HTTP.`;
    } else if (diffFamilyOnly.length > 0) {
      srflxStatus = 'info';
      const others = [...new Set(diffFamilyOnly.map((c) => c.address))];
      srflxMessage = `WebRTC trả về IP thuộc họ giao thức khác (${others.join(', ')}) so với IP HTTP (IPv${httpFamily}). Điều này thường do mạng dual-stack IPv4/IPv6 và không hẳn là rò rỉ VPN.`;
    }
  } else if (srflxCandidates.length > 0) {
    srflxStatus = 'info';
    srflxMessage = `Phát hiện IP qua STUN: ${[...new Set(srflxCandidates.map((c) => c.address))].join(', ')}.`;
  }

  return {
    available,
    candidates,
    hostStatus,
    hostMessage,
    srflxStatus,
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
