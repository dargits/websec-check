<p align="center">
  <img src="apps/web/public/og/home-vi.png" alt="WebSec Check — Kiểm tra bảo mật website miễn phí" width="840" />
</p>

<p align="center">
  <a href="https://github.com/dargits/websec-check/actions/workflows/ci.yml"><img src="https://github.com/dargits/websec-check/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://github.com/dargits/websec-check/actions/workflows/codeql.yml"><img src="https://github.com/dargits/websec-check/actions/workflows/codeql.yml/badge.svg" alt="CodeQL" /></a>
  <a href="https://github.com/dargits/websec-check/actions/workflows/deploy.yml"><img src="https://github.com/dargits/websec-check/actions/workflows/deploy.yml/badge.svg" alt="Deploy" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-22c55e.svg" alt="License: MIT" /></a>
  <a href="https://websec.shyit.id.vn"><img src="https://img.shields.io/badge/Live_Demo-websec.shyit.id.vn-22d3ee.svg" alt="Live Demo" /></a>
</p>

<p align="center">
  <strong>Tiếng Việt</strong> | <a href="README.en.md">English</a>
</p>

# WebSec Check

> Công cụ mã nguồn mở kiểm tra cấu hình bảo mật website thụ động (**A–F**), kiểm tra quyền riêng tư trình duyệt (IP, rò rỉ WebRTC, múi giờ) và báo cáo dấu vân tay trình duyệt.

- **Sản phẩm trực tuyến:** https://websec.shyit.id.vn
- **Tác giả:** Bàn Hữu Sự ([@dargits](https://github.com/dargits))
- **Giấy phép:** [MIT](LICENSE) · **Tài liệu:** [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

---

## Điểm nhấn kỹ thuật

- **Phòng thủ SSRF 4 lớp:** Egress proxy nội bộ phân giải DNS đúng 1 lần rồi mở TCP trực tiếp tới IP công khai đã kiểm duyệt (chống DNS rebinding, redirect nội bộ và cloud metadata) — xem [§3 Phòng thủ SSRF](#3-phòng-thủ-ssrf-4-lớp).
- **Chromium OS sandbox luôn bật trên Ubuntu 26.04:** Giữ nguyên `chromiumSandbox: true` và `cap_drop: [ALL]` nhờ AppArmor profile riêng (`websec-chromium`) + seccomp profile thay vì tắt sandbox hay hạ sysctl toàn máy chủ — xem [Chromium sandbox trên Ubuntu 26.04](#chromium-sandbox-trên-ubuntu-2604-và-2404) & [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md#3-chromium-sandbox-on-ubuntu-2604--2404).
- **Triển khai AWS OIDC an toàn:** Không lưu AWS access key tĩnh; dùng OIDC với ID-based `sub` claim chống repojacking và tự động mở/đóng tạm SSH cổng 22 (`if: always()`) — xem [§6 Triển khai](#6-triển-khai-production) & [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md#4-github-actions-oidc--secrets).
- **Không lưu trữ dữ liệu người dùng:** Không cơ sở dữ liệu, không analytics, ẩn IP trong log Pino, tắt `access_log` trên `/api/ip`, không lưu giá trị cookie hay HTML trang được quét; báo cáo chỉ giữ trong RAM tối đa 24 giờ — xem [§7 Giới hạn & Hướng phát triển](#7-giới-hạn--hướng-phát-triển) & [`SECURITY.md`](SECURITY.md).
- **SEO song ngữ (VI / EN) prerender tĩnh:** Render trước HTML lúc build (`react-dom/server` + `hydrateRoot`) cho toàn bộ trang công khai, kèm `hreflang`, canonical, JSON-LD, `sitemap.xml`, ảnh OG 1200×630 và mã trạng thái HTTP 302/301/404 chuẩn — xem [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md#7-seo-post-deploy).
- **224 kiểm thử đơn vị/tích hợp (Vitest) + 22 kiểm thử E2E (Playwright):** Bao phủ toàn bộ danh sách bypass SSRF, chấm điểm A–F, WebRTC, dấu vân tay, SEO không cần JS và dogfooding tự quét đạt hạng **A (100/100)** — xem [§5 Phát triển cục bộ & Kiểm thử](#5-phát-triển-cục-bộ--kiểm-thử).

---

## 1. WebSec Check giải quyết vấn đề gì?

Nhiều website nhỏ hoạt động bình thường nhưng vô tình bỏ sót các cấu hình bảo mật quan trọng như CSP, HSTS, cờ `Secure`/`HttpOnly`/`SameSite` trên cookie, nội dung hỗn hợp (mixed content) hay để lộ phiên bản máy chủ (`Server`, `X-Powered-By`). Ở chiều ngược lại, nhiều người dùng VPN/proxy tin rằng IP của mình đã được ẩn nhưng WebRTC vẫn âm thầm để lộ IP thật.

**WebSec Check** cung cấp 3 công cụ miễn phí, không cần tài khoản, hỗ trợ cả **Tiếng Việt & English**:

| Trang                                      | Chức năng                                                                                                                                                                                                                                  | Nơi chạy                            |
| :----------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------- |
| **`/` Quét website**                       | Mở URL bằng trình duyệt thực (Playwright Chromium), đánh giá HTTPS, header bảo mật, cookie, mixed content, script bên thứ ba và lộ thông tin → chấm điểm **A–F** kèm hướng dẫn khắc phục cho Nginx / Apache / Express                      | Máy chủ                             |
| **`/privacy` Quyền riêng tư**              | Hiển thị IP công khai, quốc gia/ISP, kiểm tra **rò rỉ WebRTC** (IP nội bộ / mDNS / STUN `srflx` so với IP HTTP) và tính nhất quán múi giờ → kết luận ✅ An toàn / ⚠️ Rò rỉ kèm cách khắc phục                                              | Chủ yếu trên trình duyệt người dùng |
| **`/fingerprint` Dấu vân tay trình duyệt** | Báo cáo giáo dục quyền riêng tư hiển thị các tín hiệu trình duyệt không cần xin phép (Canvas 2D, WebGL, Audio, ~50 phông chữ, độ nhất quán, tín hiệu tự động hóa) và ước lượng độ dễ bị theo dõi — chạy 100% cục bộ, không gửi lên máy chủ | 100% trên trình duyệt người dùng    |

### Ảnh chụp màn hình

|                 Trang chủ (Dark, 1280px)                  |                  Kết quả quét `/r/:id`                  |                      Quyền riêng tư `/privacy`                      |                        Dấu vân tay `/fingerprint`                         |
| :-------------------------------------------------------: | :-----------------------------------------------------: | :-----------------------------------------------------------------: | :-----------------------------------------------------------------------: |
| ![Trang chủ WebSec Check](docs/images/home-dark-1280.png) | ![Trang kết quả quét](docs/images/result-dark-1280.png) | ![Trang kiểm tra quyền riêng tư](docs/images/privacy-dark-1280.png) | ![Báo cáo dấu vân tay trình duyệt](docs/images/fingerprint-dark-1280.png) |

Xem thêm phiên bản giao diện sáng (Light), tiếng Anh (EN) và di động (390px) trong thư mục [`docs/images/`](docs/images/).

---

## 2. Kiến trúc hệ thống

```mermaid
flowchart LR
    User["Trình duyệt người dùng"] -->|HTTPS 443| Nginx["Host Nginx + Let's Encrypt"]
    Nginx -->|HTTP 127.0.0.1:3001| API["Express 5 API + SPA (Docker, pwuser)"]
    API --> Queue["p-queue + LRU Cache (RAM only)"]
    Queue --> Browser["Playwright Chromium (1 BrowserContext / lượt quét)"]
    Browser --> Proxy["Egress Proxy (127.0.0.1, SSRF Guard)"]
    Proxy -->|TCP tới IP công khai đã kiểm duyệt| Target["Website mục tiêu"]
    API --> GeoIP["DB-IP Lite (.mmdb local)"]
```

---

## 3. Phòng thủ SSRF (4 lớp)

Vì máy chủ mở URL do người dùng bất kỳ nhập vào, chống **SSRF** là ưu tiên cao nhất:

1. **Lớp 1 — Chính sách URL & IP thuần (`apps/api/src/security/url-policy.ts`):** Phân tích bằng WHATWG `URL` (tự chuẩn hóa các dạng số như `2130706433`, `0x7f000001`, `0177.0.0.1`, `127.1`), chỉ cho phép `http:`/`https:`, chặn thông tin đăng nhập trong URL, chỉ cho phép cổng trong `ALLOWED_PORTS` (`80,443`), mở gói IPv4-mapped IPv6 (`::ffff:127.0.0.1`), chỉ chấp nhận dải `unicast` công khai (IPv6 thuộc `2000::/3`), chặn tên miền nội bộ (`localhost`, `*.local`, `*.internal`, tên 1 nhãn) và chặn cứng cloud metadata (`169.254.169.254`, `fd00:ec2::254`).
2. **Lớp 2 — Kiểm duyệt DNS (`apps/api/src/security/safe-dns.ts`):** Phân giải `dns.promises.lookup(..., { all: true })` và từ chối nếu **bất kỳ** địa chỉ nào không phải IP công khai.
3. **Lớp 3 — Egress Proxy (`apps/api/src/security/egress-proxy.ts`):** Điểm thực thi thật sự cho toàn bộ lưu lượng Chromium (kể cả redirect, iframe, ảnh, fetch/XHR, WebSocket) và yêu cầu kiểm tra HTTP→HTTPS. Proxy phân giải DNS **đúng 1 lần**, kiểm tra mọi địa chỉ rồi mở TCP trực tiếp tới **IP đã kiểm duyệt** (chống DNS rebinding). Giới hạn tối đa 150 kết nối và 15 MB cho mỗi lượt quét.
4. **Lớp 4 — Hạ tầng (`docs/DEPLOYMENT.md`):** EC2 tách riêng **không gắn IAM Role**, bật bắt buộc **IMDSv2** với **hop limit = 1**, container chạy non-root (`pwuser`), `read_only: true` (`/tmp` tmpfs 256 MB), `cap_drop: [ALL]`, bật tường minh Chromium OS sandbox (`chromiumSandbox: true`, biến `CHROMIUM_SANDBOX=false` chỉ dùng cho dev cục bộ và bị từ chối ở `NODE_ENV=production`) kết hợp AppArmor profile `websec-chromium` và Playwright seccomp profile.

### Chromium sandbox trên Ubuntu 26.04 (và 24.04+)

Ubuntu 26.04 (và 24.04+) bật mặc định `kernel.apparmor_restrict_unprivileged_userns=1`, chặn các tiến trình không đặc quyền tạo user namespace để chạy Chromium sandbox. Thay vì tắt sandbox (`--no-sandbox`) hay tắt sysctl toàn máy chủ, dự án dùng:

- **AppArmor (`deploy/apparmor/websec-chromium`):** dựa trên `docker-default` nhưng cấp riêng quyền `userns,` cho đúng container WebSec Check (cài đặt tự động qua `deploy/install-apparmor.sh` trong `deploy.yml`).
- **Seccomp (`deploy/seccomp-profile.json`) + `cap_drop: [ALL]`:** bổ sung quy tắc cho phép syscall `chroot` không điều kiện để sandbox namespace của Chromium hoạt động mà vẫn giữ `cap_drop: [ALL]` (an toàn vì nhân Linux vẫn yêu cầu `CAP_SYS_CHROOT` trong chính user namespace của tiến trình gọi — chỉ sandbox namespace của Chromium mới có).
- **Fail-fast `/healthz`:** API khởi động trước Chromium khi vừa bật và trả `browser: "ready" | "error"`, `sandbox: true | false`; pipeline triển khai chỉ coi là thành công khi `browser == "ready"` và `sandbox == true`.

---

## 4. Thang điểm (100 điểm)

| Nhóm               |  Điểm  | Tiêu chí                                                                                                                                                                               |
| :----------------- | :----: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **HTTPS**          | **25** | `https.enabled` (10), `https.redirect` (5), `hsts.present` ≥ 6 tháng (7; ngắn hơn nửa điểm), `hsts.subdomains` (3)                                                                     |
| **Header bảo mật** | **35** | `csp.present` (12; trừ 4 nếu `'unsafe-inline'` không nonce/hash hoặc `*`, trừ 2 nếu `'unsafe-eval'`), `clickjacking` (7), `nosniff` (5), `referrer` (4), `permissions` (4), `coop` (3) |
| **Cookie**         | **15** | `cookies.secure` (6), `cookies.httponly` cho cookie phiên/đăng nhập (5), `cookies.samesite` (4). Không có cookie → đủ điểm                                                             |
| **Nội dung**       | **15** | `mixed.content` (10), `third.party` script hosts: ≤3 → 5, 4–8 → 3, >8 → 0. Thiếu SRI & lỗi console là `info` (0 điểm)                                                                  |
| **Lộ thông tin**   | **10** | `server.version` (5), `powered.by` / `X-Generator` / `X-AspNet-Version` (5)                                                                                                            |

**Xếp hạng:** **A** ≥ 90 · **B** ≥ 80 · **C** ≥ 65 · **D** ≥ 50 · **F** < 50.

---

## 5. Phát triển cục bộ & Kiểm thử

Yêu cầu: **Node.js 26 LTS** (xem `.nvmrc`).

```bash
# Cài đặt phụ thuộc & trình duyệt Chromium cho Playwright
npm ci
npx playwright install chromium

# (Tùy chọn) Tải cơ sở dữ liệu DB-IP Lite cho /api/ip
node scripts/download-geoip.mjs

# Build shared types & chạy dev (2 terminal)
npm run build -w @websec/shared
npm run dev:api   # API tại http://127.0.0.1:3001
npm run dev:web   # Vite dev server tại http://127.0.0.1:5173
```

### Lệnh kiểm tra chất lượng

```bash
npm run lint          # ESLint (--max-warnings=0)
npm run format:check  # Prettier
npm run typecheck     # TypeScript strict trên toàn bộ workspace
npm test              # Vitest (224 tests: SSRF, scanner, scoring, API, WebRTC, fingerprint, SEO, dogfooding)
npm run build         # Build shared + web (prerender + sitemap) + api
npm run test:e2e      # Playwright E2E (22 tests với các fixture cục bộ: good, bad, redirect-to-internal)
```

---

## 6. Triển khai (Production)

Xem hướng dẫn chi tiết tại [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md). Quy trình CI/CD tự động qua GitHub Actions → GHCR → AWS OIDC → mở tạm cổng SSH 22 → `docker compose pull && up -d` → đóng cổng 22 (`if: always()`).

### Các GitHub Secrets bắt buộc (Environment `production`)

- `AWS_DEPLOY_ROLE_ARN` — ARN của IAM Role OIDC (xem `deploy/iam-trust-policy.json` & `deploy/iam-permission-policy.json`)
- `AWS_SG_ID` — ID của Security Group gắn với EC2
- `SERVER_HOST` — IP/tên miền máy chủ EC2
- `SERVER_USER` — Tên đăng nhập SSH (ví dụ `ubuntu`)
- `SSH_PRIVATE_KEY` — Khóa SSH riêng dùng để triển khai

---

## 7. Giới hạn & Hướng phát triển

**Không thuộc phạm vi (Non-goals):**

- Không kiểm thử lỗ hổng chủ động (không tiêm payload, không fuzzing, không quét cổng, không dò tìm thư mục, không thử đăng nhập).
- Không thu thập toàn bộ site (chỉ tải 1 trang duy nhất + 1 yêu cầu kiểm tra chuyển hướng HTTP→HTTPS).
- Không tài khoản, không cơ sở dữ liệu, không analytics, không lưu địa chỉ IP người dùng hay giá trị cookie.

**Hướng phát triển tương lai:**

- Kiểm tra rò rỉ DNS (DNS leak test) trên trang `/privacy`.
- So sánh lịch sử điểm giữa 2 lần quét trên cùng trình duyệt (client-side).

---

## 8. Ghi công dữ liệu

Dữ liệu định vị quốc gia và ASN cho tính năng `/privacy` sử dụng **DB-IP Lite** theo giấy phép [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): [IP Geolocation by DB-IP](https://db-ip.com).
