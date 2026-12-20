#!/usr/bin/env node
/* global window */
/**
 * Captures dark & light screenshots at 390px and 1280px for:
 *   - `/` (Home)
 *   - `/r/:id` (Result page using the `bad` fixture so findings & fixes show)
 *   - `/privacy` (Privacy check page)
 * Saves PNGs into `docs/images/`.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const OUT_DIR = path.resolve('docs/images');
fs.mkdirSync(OUT_DIR, { recursive: true });

async function waitForUrl(url, timeoutMs = 20_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

const fixtures = spawn('node', ['e2e/fixtures/servers.mjs'], { stdio: 'ignore' });
const api = spawn('node', ['apps/api/dist/server.js'], {
  stdio: 'ignore',
  env: {
    ...process.env,
    NODE_ENV: 'test',
    PORT: '3109',
    HOST: '127.0.0.1',
    LOG_LEVEL: 'error',
    EGRESS_PROXY_PORT: '0',
    ALLOWED_PORTS: '80,443,4101,4102,4103,4104',
    SSRF_TEST_ALLOW_LOOPBACK: 'true',
    TEST_IGNORE_HTTPS_ERRORS: 'true',
    TEST_HTTP_REDIRECT_PORT: '4102',
    RESULT_CACHE_TTL_MINUTES: '0',
  },
});

const baseUrl = 'http://127.0.0.1:3109';
let browser;

try {
  await Promise.all([waitForUrl('http://127.0.0.1:4103'), waitForUrl(`${baseUrl}/healthz`)]);

  // Trigger a scan of the `bad` fixture via API so we have a rich /r/:id page
  const createRes = await fetch(`${baseUrl}/api/scans`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ url: 'http://127.0.0.1:4103/' }),
  });
  const { id } = await createRes.json();
  for (let i = 0; i < 60; i++) {
    const poll = await (await fetch(`${baseUrl}/api/scans/${id}`)).json();
    if (poll.status === 'done') break;
    await new Promise((r) => setTimeout(r, 300));
  }

  browser = await chromium.launch({ headless: true, chromiumSandbox: true });
  const pagesToCapture = [
    { name: 'home', path: '/' },
    { name: 'result', path: `/r/${id}` },
    { name: 'privacy', path: '/privacy' },
    { name: 'fingerprint', path: '/fingerprint' },
  ];
  const viewports = [
    { label: '1280', width: 1280, height: 800 },
    { label: '390', width: 390, height: 844 },
  ];
  const themes = ['dark', 'light'];

  for (const theme of themes) {
    for (const vp of viewports) {
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        locale: 'vi-VN',
        colorScheme: theme,
      });
      await ctx.addInitScript((t) => {
        try {
          window.localStorage.setItem('websec-theme', t);
        } catch {
          // ignore
        }
        class FakeRTCPeerConnection extends EventTarget {
          iceGatheringState = 'new';
          createDataChannel() {
            return {};
          }
          async createOffer() {
            return { type: 'offer', sdp: '' };
          }
          async setLocalDescription() {
            setTimeout(() => {
              const ev = new Event('icecandidate');
              Object.defineProperty(ev, 'candidate', {
                value: { candidate: 'candidate:1 1 udp 2122260223 a1b2c3d4-mdns.local 50000 typ host' },
              });
              this.dispatchEvent(ev);
              this.iceGatheringState = 'complete';
              this.dispatchEvent(new Event('icegatheringstatechange'));
            }, 30);
          }
          close() {}
        }
        window.localStorage.setItem('websec-lang', 'vi');
        window.RTCPeerConnection = FakeRTCPeerConnection;
      }, theme);

      const page = await ctx.newPage();
      for (const target of pagesToCapture) {
        await page.goto(`${baseUrl}${target.path}`, { waitUntil: 'networkidle' });
        if (target.name === 'result') {
          await page.getByTestId('grade-badge').waitFor({ state: 'visible', timeout: 15_000 });
        }
        if (target.name === 'privacy') {
          await page.getByTestId('privacy-verdict').waitFor({ state: 'visible', timeout: 15_000 });
        }
        if (target.name === 'fingerprint') {
          await page.getByTestId('fp-verdict').waitFor({ state: 'visible', timeout: 15_000 });
        }
        await page.waitForTimeout(550);
        const file = path.join(OUT_DIR, `${target.name}-${theme}-${vp.label}.png`);
        await page.screenshot({ path: file, fullPage: false });
        console.log(`Captured ${path.relative(process.cwd(), file)}`);
      }
      if (vp.label === '1280') {
        await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
        await page.getByRole('button', { name: 'EN', exact: true }).click();
        await page.waitForTimeout(450);
        const enFile = path.join(OUT_DIR, `home-en-${theme}-1280.png`);
        await page.screenshot({ path: enFile, fullPage: false });
        console.log(`Captured ${path.relative(process.cwd(), enFile)}`);

        await page.goto(`${baseUrl}/fingerprint`, { waitUntil: 'networkidle' });
        await page.getByTestId('fp-verdict').waitFor({ state: 'visible', timeout: 15_000 });
        await page.getByRole('button', { name: 'EN', exact: true }).click();
        await page.waitForTimeout(450);
        const fpEnFile = path.join(OUT_DIR, `fingerprint-en-${theme}-1280.png`);
        await page.screenshot({ path: fpEnFile, fullPage: false });
        console.log(`Captured ${path.relative(process.cwd(), fpEnFile)}`);
      }
      await ctx.close();
    }
  }
} finally {
  if (browser) await browser.close().catch(() => undefined);
  api.kill();
  fixtures.kill();
}
