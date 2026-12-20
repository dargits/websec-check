import crypto from 'node:crypto';

function encodeLen(len: number): Buffer {
  if (len < 0x80) return Buffer.from([len]);
  const bytes: number[] = [];
  let n = len;
  while (n > 0) {
    bytes.unshift(n & 0xff);
    n >>= 8;
  }
  return Buffer.from([0x80 | bytes.length, ...bytes]);
}

function der(tag: number, ...parts: Buffer[]): Buffer {
  const body = Buffer.concat(parts);
  return Buffer.concat([Buffer.from([tag]), encodeLen(body.length), body]);
}

function derInt(buf: Buffer): Buffer {
  let b = Buffer.from(buf);
  while (b.length > 1 && b[0] === 0 && ((b[1] ?? 0) & 0x80) === 0) b = b.subarray(1);
  if ((b[0] ?? 0) & 0x80) b = Buffer.concat([Buffer.from([0]), b]);
  return der(0x02, b);
}

function derOid(oidStr: string): Buffer {
  const parts = oidStr.split('.').map(Number);
  const out = [(parts[0] ?? 0) * 40 + (parts[1] ?? 0)];
  for (let i = 2; i < parts.length; i++) {
    let v = parts[i] ?? 0;
    const tmp = [v & 0x7f];
    v >>= 7;
    while (v > 0) {
      tmp.unshift((v & 0x7f) | 0x80);
      v >>= 7;
    }
    out.push(...tmp);
  }
  return der(0x06, Buffer.from(out));
}

function derUtcTime(date: Date): Buffer {
  const pad = (n: number) => String(n).padStart(2, '0');
  const s =
    pad(date.getUTCFullYear() % 100) +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    'Z';
  return der(0x17, Buffer.from(s, 'ascii'));
}

function derName(cn: string): Buffer {
  const attr = der(0x30, derOid('2.5.4.3'), der(0x0c, Buffer.from(cn, 'utf8')));
  return der(0x30, der(0x31, attr));
}

export function generateSelfSignedCert(cn = '127.0.0.1'): { key: string; cert: string } {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const spki = publicKey.export({ type: 'spki', format: 'der' });
  const key = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();

  const sha256WithRsa = der(0x30, derOid('1.2.840.113549.1.1.11'), Buffer.from([0x05, 0x00]));
  const serial = derInt(crypto.randomBytes(8));
  const now = new Date();
  const validity = der(
    0x30,
    derUtcTime(new Date(now.getTime() - 60_000)),
    derUtcTime(new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)),
  );
  const name = derName(cn);
  const sanValue = der(
    0x30,
    der(0x82, Buffer.from('localhost', 'ascii')),
    der(0x87, Buffer.from([127, 0, 0, 1])),
  );
  const extensions = der(0xa3, der(0x30, der(0x30, derOid('2.5.29.17'), der(0x04, sanValue))));

  const tbs = der(
    0x30,
    der(0xa0, derInt(Buffer.from([2]))),
    serial,
    sha256WithRsa,
    name,
    validity,
    name,
    spki,
    extensions,
  );
  const sig = crypto.createSign('RSA-SHA256').update(tbs).sign(privateKey);
  const certDer = der(0x30, tbs, sha256WithRsa, der(0x03, Buffer.from([0]), sig));
  const b64 = certDer.toString('base64').replace(/(.{64})/g, '$1\n');
  return { key, cert: `-----BEGIN CERTIFICATE-----\n${b64}\n-----END CERTIFICATE-----\n` };
}
