import { describe, expect, it } from 'vitest';
import { checkTimezoneConsistency, countryFlag } from './consistency.js';
import { evaluateWebRtc, isPrivateOrReservedIp, parseIceCandidate } from './webrtc.js';

describe('parseIceCandidate', () => {
  it('parses host IPv4, IPv6, mDNS, srflx and relay candidates', () => {
    const v4 = parseIceCandidate('candidate:1 1 udp 2122260223 192.168.1.42 54321 typ host generation 0');
    expect(v4).toEqual({
      type: 'host',
      address: '192.168.1.42',
      protocol: 'udp',
      isMdns: false,
      family: 4,
    });

    const mdns = parseIceCandidate(
      'candidate:2 1 udp 2122260223 8a4f1b2c-1234-4567-89ab-abcdef012345.local 50000 typ host',
    );
    expect(mdns?.isMdns).toBe(true);
    expect(mdns?.family).toBeNull();

    const srflx6 = parseIceCandidate(
      'candidate:3 1 udp 1686052607 2001:db8::1 51000 typ srflx raddr :: rport 0',
    );
    expect(srflx6).toEqual({
      type: 'srflx',
      address: '2001:db8::1',
      protocol: 'udp',
      isMdns: false,
      family: 6,
    });

    const relay = parseIceCandidate(
      'a=candidate:4 1 tcp 33562623 203.0.113.5 443 typ relay raddr 0.0.0.0 rport 0',
    );
    expect(relay?.type).toBe('relay');
    expect(relay?.protocol).toBe('tcp');
  });

  it('returns null for empty or invalid lines', () => {
    expect(parseIceCandidate('')).toBeNull();
    expect(parseIceCandidate('not-a-candidate')).toBeNull();
  });
});

describe('evaluateWebRtc', () => {
  it('classifies no-WebRTC / empty candidates as OK', () => {
    const res = evaluateWebRtc([], '203.0.113.10', 4, false);
    expect(res.issues).toHaveLength(0);
    expect(res.hostStatus).toBe('ok');
    expect(res.srflxStatus).toBe('ok');
  });

  it('classifies mDNS host + matching srflx as OK', () => {
    const candidates = [
      parseIceCandidate('candidate:1 1 udp 1 abc.local 5000 typ host')!,
      parseIceCandidate('candidate:2 1 udp 1 203.0.113.10 5001 typ srflx raddr 0.0.0.0 rport 0')!,
    ];
    const res = evaluateWebRtc(candidates, '203.0.113.10', 4, true);
    expect(res.hostStatus).toBe('ok');
    expect(res.srflxStatus).toBe('ok');
    expect(res.issues).toHaveLength(0);
  });

  it('flags exposed private host IP as warning', () => {
    const candidates = [parseIceCandidate('candidate:1 1 udp 1 192.168.1.15 5000 typ host')!];
    const res = evaluateWebRtc(candidates, '203.0.113.10', 4, true);
    expect(res.hostStatus).toBe('warn');
    expect(res.issues).toHaveLength(1);
  });

  it('flags srflx mismatch of the same IP family as VPN/proxy leak', () => {
    const candidates = [
      parseIceCandidate('candidate:1 1 udp 1 198.51.100.77 5001 typ srflx raddr 0.0.0.0 rport 0')!,
    ];
    const res = evaluateWebRtc(candidates, '203.0.113.10', 4, true);
    expect(res.srflxStatus).toBe('warn');
    expect(res.srflxMessage).toContain('rò rỉ');
    expect(res.issues).toHaveLength(1);
  });

  it('marks srflx of a different IP family as info only (not necessarily a leak)', () => {
    const candidates = [
      parseIceCandidate('candidate:1 1 udp 1 2606:4700::1 5001 typ srflx raddr :: rport 0')!,
    ];
    const res = evaluateWebRtc(candidates, '203.0.113.10', 4, true);
    expect(res.srflxStatus).toBe('info');
    expect(res.issues).toHaveLength(0);
  });

  it('does not flag a false leak when HTTP IP is private/reserved (e.g. 172.18.0.1)', () => {
    expect(isPrivateOrReservedIp('172.18.0.1')).toBe(true);
    expect(isPrivateOrReservedIp('127.0.0.1')).toBe(true);
    expect(isPrivateOrReservedIp('fe80::1')).toBe(true);
    expect(isPrivateOrReservedIp('203.0.113.7')).toBe(false);
    expect(isPrivateOrReservedIp('2606:4700::1')).toBe(false);

    const candidates = [
      parseIceCandidate('candidate:1 1 udp 1 203.0.113.7 5001 typ srflx raddr 0.0.0.0 rport 0')!,
    ];
    const res = evaluateWebRtc(candidates, '172.18.0.1', 4, true);
    expect(res.httpIpIsPrivate).toBe(true);
    expect(res.srflxStatus).toBe('info');
    expect(res.srflxKind).toBe('private_http_ip');
    expect(res.issues).toHaveLength(0);
  });
});

describe('consistency helpers', () => {
  it('checks timezone consistency against country code', () => {
    const ok = checkTimezoneConsistency('Asia/Ho_Chi_Minh', 'VN', 'Vietnam');
    expect(ok.status).toBe('ok');

    const mismatch = checkTimezoneConsistency('Asia/Ho_Chi_Minh', 'US', 'United States');
    expect(mismatch.status).toBe('warn');

    const unknown = checkTimezoneConsistency('Asia/Ho_Chi_Minh', null, null);
    expect(unknown.status).toBe('info');
  });

  it('formats country flag emojis', () => {
    expect(countryFlag('VN')).toBe('🇻🇳');
    expect(countryFlag('')).toBe('');
  });
});
