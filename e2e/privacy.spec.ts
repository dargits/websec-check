import { expect, test } from '@playwright/test';

test.describe('Privacy & About pages E2E', () => {
  test('/privacy renders IP card, WebRTC section, verdict, privacy note and DB-IP attribution', async ({
    page,
  }) => {
    // Mock RTCPeerConnection so E2E is deterministic regardless of network/STUN availability
    await page.addInitScript(() => {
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
              value: { candidate: 'candidate:1 1 udp 2122260223 fake-mdns.local 50000 typ host' },
            });
            this.dispatchEvent(ev);
            this.iceGatheringState = 'complete';
            this.dispatchEvent(new Event('icegatheringstatechange'));
          }, 20);
        }
        close() {}
      }
      // @ts-expect-error test mock
      window.RTCPeerConnection = FakeRTCPeerConnection;
    });

    await page.goto('/privacy');

    await expect(page.getByTestId('ip-card')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('ip-value')).toContainText('127.0.0.1');
    await expect(page.getByTestId('webrtc-card')).toContainText('mDNS');
    await expect(page.getByTestId('privacy-verdict')).toContainText('Không phát hiện rò rỉ');
    await expect(page.getByRole('link', { name: 'IP Geolocation by DB-IP' })).toBeVisible();
  });

  test('/about renders scoring table and non-goals', async ({ page }) => {
    await page.goto('/about');
    await expect(page.getByRole('heading', { name: 'Giới thiệu WebSec Check' })).toBeVisible();
    await expect(page.getByText('HTTPS (25 điểm)')).toBeVisible();
    await expect(page.getByText('Chỉ kiểm tra thụ động')).toBeVisible();
  });
});
