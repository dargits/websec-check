#!/usr/bin/env node
/**
 * Downloads the latest DB-IP Lite Country & ASN .mmdb databases (CC BY 4.0)
 * into `data/geoip/`. Used at Docker build time and optionally for local dev.
 * Never commit the downloaded .mmdb files.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createGunzip } from 'node:zlib';

const outDir = path.resolve(process.argv[2] ?? 'data/geoip');
fs.mkdirSync(outDir, { recursive: true });

function monthCandidates() {
  const now = new Date();
  const list = [];
  for (let offset = 0; offset < 3; offset++) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    list.push(`${y}-${m}`);
  }
  return list;
}

async function downloadDb(kind) {
  const dest = path.join(outDir, `dbip-${kind}-lite.mmdb`);
  for (const ym of monthCandidates()) {
    const url = `https://download.db-ip.com/free/dbip-${kind}-lite-${ym}.mmdb.gz`;
    console.log(`Fetching ${url}...`);
    const res = await fetch(url);
    if (res.ok && res.body) {
      await pipeline(res.body, createGunzip(), fs.createWriteStream(dest));
      console.log(`Saved ${dest}`);
      return;
    }
  }
  throw new Error(`Could not download DB-IP Lite ${kind} database`);
}

await downloadDb('country');
await downloadDb('asn');
