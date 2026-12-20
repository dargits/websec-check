import type { Finding, FindingFix, FindingStatus } from '@websec/shared';

export interface LocalizedFindingEntry {
  titles: Partial<Record<FindingStatus, string>> & { default: string };
  why: string;
  fix?: FindingFix;
}

export type FindingsDict = Record<string, LocalizedFindingEntry>;

export const findingsVi: FindingsDict = {
  'https.enabled': {
    titles: {
      pass: 'Website sử dụng HTTPS với chứng chỉ hợp lệ',
      fail: 'Website chưa sử dụng HTTPS hoặc chứng chỉ TLS không hợp lệ',
      default: 'Kiểm tra HTTPS và chứng chỉ TLS',
    },
    why: 'HTTPS mã hóa toàn bộ dữ liệu giữa trình duyệt và máy chủ, ngăn chặn nghe lén và chỉnh sửa nội dung trên đường truyền. Nếu không có HTTPS hoặc chứng chỉ TLS không hợp lệ, người dùng sẽ thấy cảnh báo nguy hiểm và thông tin nhạy cảm có thể bị đánh cắp.',
    fix: {
      nginx: `# Cài chứng chỉ miễn phí bằng Certbot (Let's Encrypt)
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d example.com`,
      apache: `# Cài chứng chỉ miễn phí bằng Certbot (Let's Encrypt)
sudo apt install certbot python3-certbot-apache
sudo certbot --apache -d example.com`,
      note: 'Sử dụng Let’s Encrypt hoặc chứng chỉ từ nhà cung cấp uy tín, bật gia hạn tự động và kiểm tra chuỗi chứng chỉ trung gian.',
    },
  },
  'https.redirect': {
    titles: {
      pass: 'Tự động chuyển hướng HTTP sang HTTPS',
      fail: 'Chưa tự động chuyển hướng HTTP sang HTTPS',
      default: 'Chuyển hướng HTTP sang HTTPS',
    },
    why: 'Khi người dùng gõ tên miền mà không nhập "https://", trình duyệt thường thử HTTP trước. Chuyển hướng tự động từ HTTP (cổng 80) sang HTTPS bằng mã 301 giúp tránh kết nối không mã hóa ở lần truy cập đầu tiên.',
    fix: {
      nginx: `server {
    listen 80;
    server_name example.com;
    return 301 https://$host$request_uri;
}`,
      apache: `<VirtualHost *:80>
    ServerName example.com
    Redirect permanent / https://example.com/
</VirtualHost>`,
      express: `app.use((req, res, next) => {
  if (!req.secure && req.get('x-forwarded-proto') !== 'https') {
    return res.redirect(301, \`https://\${req.headers.host}\${req.originalUrl}\`);
  }
  next();
});`,
    },
  },
  'hsts.present': {
    titles: {
      pass: 'Đã bật HSTS với thời hạn đủ dài (≥ 6 tháng)',
      warn: 'Đã bật HSTS nhưng max-age ngắn hơn 6 tháng',
      fail: 'Thiếu header Strict-Transport-Security (HSTS)',
      default: 'Strict-Transport-Security (HSTS)',
    },
    why: 'Header Strict-Transport-Security (HSTS) yêu cầu trình duyệt luôn dùng HTTPS cho tên miền này trong một khoảng thời gian dài (tối thiểu 6 tháng = 15552000 giây), chống tấn công hạ cấp kết nối (SSL stripping).',
    fix: {
      nginx: `add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;`,
      apache: `Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"`,
      express: `import helmet from 'helmet';
app.use(helmet.hsts({ maxAge: 31536000, includeSubDomains: true }));`,
      note: 'Chỉ bật HSTS khi website đã hoạt động ổn định trên HTTPS.',
    },
  },
  'hsts.subdomains': {
    titles: {
      pass: 'HSTS áp dụng cho cả tên miền phụ (includeSubDomains)',
      warn: 'HSTS chưa bật includeSubDomains',
      default: 'HSTS includeSubDomains',
    },
    why: 'Thuộc tính includeSubDomains mở rộng bảo vệ HSTS cho mọi tên miền phụ (subdomain). Nếu thiếu, kẻ tấn công có thể lợi dụng một subdomain chạy HTTP để chèn cookie độc hại vào tên miền chính.',
    fix: {
      nginx: `add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;`,
      apache: `Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"`,
      express: `app.use(helmet.hsts({ maxAge: 31536000, includeSubDomains: true }));`,
      note: 'Đảm bảo tất cả các subdomain đang dùng đều đã hỗ trợ HTTPS trước khi bật includeSubDomains.',
    },
  },
  'csp.present': {
    titles: {
      pass: 'Đã cấu hình Content-Security-Policy (CSP) chặt chẽ',
      warn: 'Có Content-Security-Policy nhưng còn lỏng lẻo',
      fail: 'Thiếu header Content-Security-Policy (CSP)',
      default: 'Content-Security-Policy (CSP)',
    },
    why: "Content-Security-Policy (CSP) giới hạn nguồn tải script, style, ảnh và tài nguyên khác, là lớp phòng thủ mạnh nhất chống tấn công XSS (chèn mã độc JavaScript). Tránh dùng 'unsafe-inline', 'unsafe-eval' hoặc dấu '*' trong script-src.",
    fix: {
      nginx: `add_header Content-Security-Policy "default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'" always;`,
      apache: `Header always set Content-Security-Policy "default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"`,
      express: `import helmet from 'helmet';
app.use(helmet.contentSecurityPolicy({
  directives: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'"],
    objectSrc: ["'none'"],
    baseUri: ["'none'"],
    frameAncestors: ["'none'"],
  },
}));`,
      note: "Nếu cần script nội tuyến, hãy dùng nonce hoặc hash (sha256-...) thay vì 'unsafe-inline'. Có thể thử trước bằng Content-Security-Policy-Report-Only.",
    },
  },
  clickjacking: {
    titles: {
      pass: 'Đã có bảo vệ chống clickjacking',
      fail: 'Thiếu bảo vệ chống clickjacking (X-Frame-Options hoặc CSP frame-ancestors)',
      default: 'Chống Clickjacking',
    },
    why: 'Thiếu bảo vệ chống clickjacking cho phép trang web độc hại nhúng trang của bạn vào một <iframe> ẩn và lừa người dùng bấm nhầm vào các nút nhạy cảm. Hãy dùng CSP frame-ancestors hoặc X-Frame-Options.',
    fix: {
      nginx: `add_header X-Frame-Options "DENY" always;
add_header Content-Security-Policy "frame-ancestors 'none'" always;`,
      apache: `Header always set X-Frame-Options "DENY"
Header always set Content-Security-Policy "frame-ancestors 'none'"`,
      express: `import helmet from 'helmet';
app.use(helmet.frameguard({ action: 'deny' }));`,
      note: "Dùng SAMEORIGIN / frame-ancestors 'self' nếu chính website của bạn cần nhúng trang của mình vào iframe.",
    },
  },
  nosniff: {
    titles: {
      pass: 'Đã bật X-Content-Type-Options: nosniff',
      fail: 'Thiếu header X-Content-Type-Options: nosniff',
      default: 'X-Content-Type-Options: nosniff',
    },
    why: 'Header X-Content-Type-Options: nosniff ngăn trình duyệt tự đoán kiểu MIME (MIME sniffing). Thiếu header này có thể khiến tệp tải lên (ví dụ ảnh hoặc văn bản) bị trình duyệt hiểu nhầm và chạy như mã JavaScript.',
    fix: {
      nginx: `add_header X-Content-Type-Options "nosniff" always;`,
      apache: `Header always set X-Content-Type-Options "nosniff"`,
      express: `import helmet from 'helmet';
app.use(helmet.noSniff());`,
    },
  },
  referrer: {
    titles: {
      pass: 'Đã cấu hình Referrer-Policy an toàn',
      fail: 'Thiếu hoặc cấu hình Referrer-Policy chưa an toàn',
      default: 'Referrer-Policy',
    },
    why: 'Referrer-Policy kiểm soát thông tin URL nguồn được gửi đi khi người dùng bấm sang trang khác. Nếu không cấu hình hoặc đặt unsafe-url, các tham số nhạy cảm trong URL (như token đặt lại mật khẩu) có thể bị rò rỉ sang bên thứ ba.',
    fix: {
      nginx: `add_header Referrer-Policy "strict-origin-when-cross-origin" always;`,
      apache: `Header always set Referrer-Policy "strict-origin-when-cross-origin"`,
      express: `import helmet from 'helmet';
app.use(helmet.referrerPolicy({ policy: 'strict-origin-when-cross-origin' }));`,
      note: 'Có thể đặt "no-referrer" nếu muốn mức riêng tư cao nhất.',
    },
  },
  permissions: {
    titles: {
      pass: 'Đã cấu hình Permissions-Policy',
      warn: 'Thiếu header Permissions-Policy',
      default: 'Permissions-Policy',
    },
    why: 'Permissions-Policy (trước đây là Feature-Policy) tắt các tính năng trình duyệt mà trang không cần dùng như camera, micro, định vị. Điều này giảm thiệt hại nếu trang vô tình bị chèn script từ bên thứ ba.',
    fix: {
      nginx: `add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;`,
      apache: `Header always set Permissions-Policy "camera=(), microphone=(), geolocation=()"`,
      express: `app.use((_req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});`,
    },
  },
  coop: {
    titles: {
      pass: 'Đã cấu hình Cross-Origin-Opener-Policy (COOP)',
      warn: 'Thiếu hoặc chưa bật chặt Cross-Origin-Opener-Policy (COOP)',
      default: 'Cross-Origin-Opener-Policy (COOP)',
    },
    why: 'Cross-Origin-Opener-Policy (COOP) cô lập ngữ cảnh duyệt web của trang khỏi các cửa sổ mở từ nguồn khác, giúp ngăn chặn các cuộc tấn công xuyên nguồn như XS-Leaks và Spectre.',
    fix: {
      nginx: `add_header Cross-Origin-Opener-Policy "same-origin" always;`,
      apache: `Header always set Cross-Origin-Opener-Policy "same-origin"`,
      express: `import helmet from 'helmet';
app.use(helmet.crossOriginOpenerPolicy({ policy: 'same-origin' }));`,
      note: 'Dùng "same-origin-allow-popups" nếu trang cần mở popup đăng nhập OAuth của bên thứ ba.',
    },
  },
  'cookies.secure': {
    titles: {
      pass: 'Cookie đáp ứng thuộc tính Secure',
      warn: 'Một số cookie thiếu thuộc tính Secure',
      fail: 'Cookie thiếu thuộc tính Secure',
      default: 'Cookie Secure',
    },
    why: 'Thuộc tính Secure đảm bảo cookie chỉ được gửi qua kết nối HTTPS đã mã hóa. Nếu thiếu, cookie có thể bị gửi nhầm qua kết nối HTTP không mã hóa và bị kẻ tấn công trên cùng mạng Wi-Fi đánh cắp.',
    fix: {
      nginx: `proxy_cookie_flags ~ secure;`,
      apache: `Header edit Set-Cookie ^(.*)$ $1;Secure`,
      express: `res.cookie('session', value, { secure: true, httpOnly: true, sameSite: 'lax' });`,
    },
  },
  'cookies.httponly': {
    titles: {
      pass: 'Cookie phiên đáp ứng thuộc tính HttpOnly',
      info: 'Không phát hiện cookie phiên/đăng nhập thiếu HttpOnly',
      warn: 'Một số cookie phiên thiếu thuộc tính HttpOnly',
      fail: 'Cookie phiên thiếu thuộc tính HttpOnly',
      default: 'Cookie HttpOnly',
    },
    why: 'Thuộc tính HttpOnly ngăn mã JavaScript (document.cookie) đọc cookie phiên đăng nhập. Nhờ vậy, ngay cả khi trang bị lỗi XSS, kẻ tấn công cũng khó đánh cắp trực tiếp token phiên của người dùng.',
    fix: {
      nginx: `proxy_cookie_flags ~ httponly;`,
      apache: `Header edit Set-Cookie ^(.*)$ $1;HttpOnly`,
      express: `res.cookie('session', value, { httpOnly: true, secure: true, sameSite: 'lax' });`,
    },
  },
  'cookies.samesite': {
    titles: {
      pass: 'Cookie có thuộc tính SameSite hợp lệ',
      warn: 'Một số cookie thiếu hoặc cấu hình sai SameSite',
      fail: 'Cookie thiếu hoặc cấu hình sai SameSite',
      default: 'Cookie SameSite',
    },
    why: 'Thuộc tính SameSite (Lax hoặc Strict) hạn chế trình duyệt gửi cookie kèm theo các yêu cầu từ trang web khác, là biện pháp hiệu quả chống tấn công giả mạo yêu cầu xuyên trang (CSRF).',
    fix: {
      nginx: `proxy_cookie_flags ~ samesite=lax;`,
      apache: `Header edit Set-Cookie ^(.*)$ $1;SameSite=Lax`,
      express: `res.cookie('session', value, { sameSite: 'lax', secure: true, httpOnly: true });`,
    },
  },
  'mixed.content': {
    titles: {
      pass: 'Không phát hiện nội dung hỗn hợp (mixed content)',
      info: 'Không áp dụng kiểm tra nội dung hỗn hợp (trang chưa dùng HTTPS)',
      fail: 'Phát hiện tài nguyên HTTP trên trang HTTPS (mixed content)',
      default: 'Nội dung hỗn hợp (Mixed content)',
    },
    why: 'Nội dung hỗn hợp (mixed content) xảy ra khi trang HTTPS tải tài nguyên (ảnh, script, CSS...) qua HTTP không mã hóa. Kẻ tấn công trên đường truyền có thể sửa đổi các tài nguyên này hoặc theo dõi người dùng.',
    fix: {
      nginx: `add_header Content-Security-Policy "upgrade-insecure-requests" always;`,
      apache: `Header always set Content-Security-Policy "upgrade-insecure-requests"`,
      note: 'Đổi toàn bộ đường dẫn tài nguyên http:// trong mã nguồn sang https:// và thêm chỉ thị upgrade-insecure-requests vào CSP.',
    },
  },
  'third.party': {
    titles: {
      pass: 'Số lượng tên miền script bên thứ ba trong ngưỡng an toàn (≤ 3)',
      warn: 'Tải script từ khá nhiều tên miền bên thứ ba (4–8 tên miền)',
      fail: 'Tải script từ quá nhiều tên miền bên thứ ba (> 8 tên miền)',
      default: 'Script bên thứ ba',
    },
    why: 'Mỗi script tải từ tên miền bên thứ ba đều có toàn quyền chạy trong trang của bạn. Quá nhiều nguồn script bên thứ ba làm tăng bề mặt tấn công chuỗi cung ứng (supply-chain) và ảnh hưởng đến quyền riêng tư.',
    fix: {
      note: 'Rà soát và gỡ bỏ các script bên thứ ba không cần thiết, tự host các thư viện tĩnh nếu có thể, và giới hạn bằng Content-Security-Policy.',
    },
  },
  'third.party.sri': {
    titles: {
      info: 'Có script bên thứ ba chưa gắn thuộc tính integrity (SRI)',
      default: 'Subresource Integrity (SRI)',
    },
    why: 'Subresource Integrity (SRI) dùng thuộc tính integrity="sha384-..." để trình duyệt kiểm tra mã băm của script bên thứ ba trước khi chạy, ngăn mã độc nếu CDN bị xâm nhập.',
    fix: {
      note: 'Thêm thuộc tính integrity và crossorigin="anonymous" cho các thẻ <script src="https://cdn..."> từ bên thứ ba (chỉ áp dụng cho file phiên bản cố định).',
    },
  },
  'server.version': {
    titles: {
      pass: 'Header Server không để lộ số phiên bản',
      warn: 'Header Server để lộ số phiên bản phần mềm',
      default: 'Phiên bản trong header Server',
    },
    why: 'Header Server có kèm số phiên bản phần mềm (ví dụ nginx/1.18.0, Apache/2.4.1) giúp kẻ tấn công nhanh chóng tra cứu các lỗ hổng đã biết của đúng phiên bản đó.',
    fix: {
      nginx: `server_tokens off;`,
      apache: `ServerTokens Prod
ServerSignature Off`,
      note: 'Ẩn phiên bản không thay thế việc cập nhật phần mềm, nhưng giúp giảm thông tin lộ ra cho các công cụ quét tự động.',
    },
  },
  'powered.by': {
    titles: {
      pass: 'Không để lộ header X-Powered-By hoặc tương tự',
      warn: 'Header phản hồi tiết lộ công nghệ phía máy chủ (X-Powered-By / X-Generator)',
      default: 'Header X-Powered-By',
    },
    why: 'Các header như X-Powered-By, X-AspNet-Version hoặc X-Generator tiết lộ framework và phiên bản phía máy chủ đang sử dụng, hỗ trợ kẻ tấn công nhắm mục tiêu chính xác hơn.',
    fix: {
      nginx: `proxy_hide_header X-Powered-By;`,
      apache: `Header unset X-Powered-By`,
      express: `app.disable('x-powered-by'); // hoặc dùng helmet()`,
      note: 'Với PHP, đặt expose_php = Off trong php.ini.',
    },
  },
  'console.errors': {
    titles: {
      info: 'Phát hiện lỗi trong console trình duyệt',
      default: 'Lỗi console trình duyệt',
    },
    why: 'Lỗi trong console trình duyệt không trực tiếp là lỗ hổng bảo mật, nhưng đôi khi cho thấy tài nguyên bị chặn bởi CSP, lỗi cấu hình CORS hoặc lỗi thực thi trên trang.',
  },
};

export const findingsEn: FindingsDict = {
  'https.enabled': {
    titles: {
      pass: 'Site uses HTTPS with a valid certificate',
      fail: 'Site does not use HTTPS or has an invalid TLS certificate',
      default: 'HTTPS & TLS Certificate',
    },
    why: 'HTTPS encrypts all traffic between browser and server, preventing eavesdropping and tampering in transit. Without HTTPS or with an invalid certificate, browsers warn visitors and sensitive data is exposed.',
    fix: {
      nginx: `# Issue a free TLS certificate with Certbot (Let's Encrypt)
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d example.com`,
      apache: `# Issue a free TLS certificate with Certbot (Let's Encrypt)
sudo apt install certbot python3-certbot-apache
sudo certbot --apache -d example.com`,
      note: 'Use Let’s Encrypt or a trusted CA, enable automatic renewal, and verify your full intermediate certificate chain.',
    },
  },
  'https.redirect': {
    titles: {
      pass: 'Plain HTTP automatically redirects to HTTPS',
      fail: 'Plain HTTP does not redirect to HTTPS',
      default: 'HTTP to HTTPS Redirect',
    },
    why: 'When visitors type a domain without "https://", browsers may try HTTP first. Redirecting port 80 to HTTPS with a 301 status prevents an unencrypted first request.',
    fix: {
      nginx: `server {
    listen 80;
    server_name example.com;
    return 301 https://$host$request_uri;
}`,
      apache: `<VirtualHost *:80>
    ServerName example.com
    Redirect permanent / https://example.com/
</VirtualHost>`,
      express: `app.use((req, res, next) => {
  if (!req.secure && req.get('x-forwarded-proto') !== 'https') {
    return res.redirect(301, \`https://\${req.headers.host}\${req.originalUrl}\`);
  }
  next();
});`,
    },
  },
  'hsts.present': {
    titles: {
      pass: 'HSTS enabled with a strong max-age (≥ 6 months)',
      warn: 'HSTS is present, but max-age is shorter than 6 months',
      fail: 'Missing Strict-Transport-Security (HSTS) header',
      default: 'Strict-Transport-Security (HSTS)',
    },
    why: 'Strict-Transport-Security instructs browsers to always connect via HTTPS for at least 6 months (15552000 seconds), defending against SSL-stripping downgrade attacks.',
    fix: {
      nginx: `add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;`,
      apache: `Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"`,
      express: `import helmet from 'helmet';
app.use(helmet.hsts({ maxAge: 31536000, includeSubDomains: true }));`,
      note: 'Enable HSTS only after confirming your site works reliably over HTTPS.',
    },
  },
  'hsts.subdomains': {
    titles: {
      pass: 'HSTS includes subdomains (includeSubDomains)',
      warn: 'HSTS is missing includeSubDomains',
      default: 'HSTS includeSubDomains',
    },
    why: 'The includeSubDomains directive extends HSTS protection to every subdomain. Without it, an attacker can exploit an HTTP subdomain to inject malicious cookies into the apex domain.',
    fix: {
      nginx: `add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;`,
      apache: `Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"`,
      express: `app.use(helmet.hsts({ maxAge: 31536000, includeSubDomains: true }));`,
      note: 'Make sure every active subdomain supports HTTPS before enabling includeSubDomains.',
    },
  },
  'csp.present': {
    titles: {
      pass: 'Strict Content-Security-Policy (CSP) configured',
      warn: 'Content-Security-Policy is present but permissive',
      fail: 'Missing Content-Security-Policy (CSP) header',
      default: 'Content-Security-Policy (CSP)',
    },
    why: "Content-Security-Policy restricts where scripts, styles, and assets can load from, providing the strongest browser-level defense against XSS. Avoid 'unsafe-inline', 'unsafe-eval', and '*' in script-src.",
    fix: {
      nginx: `add_header Content-Security-Policy "default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'" always;`,
      apache: `Header always set Content-Security-Policy "default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"`,
      express: `import helmet from 'helmet';
app.use(helmet.contentSecurityPolicy({
  directives: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'"],
    objectSrc: ["'none'"],
    baseUri: ["'none'"],
    frameAncestors: ["'none'"],
  },
}));`,
      note: "If inline scripts are required, use a per-request nonce or hash (sha256-...) instead of 'unsafe-inline'. You can test safely with Content-Security-Policy-Report-Only first.",
    },
  },
  clickjacking: {
    titles: {
      pass: 'Clickjacking protection is configured',
      fail: 'Missing clickjacking protection (X-Frame-Options or CSP frame-ancestors)',
      default: 'Clickjacking Protection',
    },
    why: 'Without clickjacking protection, a malicious site can embed your pages in an invisible <iframe> and trick users into clicking sensitive actions. Set CSP frame-ancestors or X-Frame-Options.',
    fix: {
      nginx: `add_header X-Frame-Options "DENY" always;
add_header Content-Security-Policy "frame-ancestors 'none'" always;`,
      apache: `Header always set X-Frame-Options "DENY"
Header always set Content-Security-Policy "frame-ancestors 'none'"`,
      express: `import helmet from 'helmet';
app.use(helmet.frameguard({ action: 'deny' }));`,
      note: "Use SAMEORIGIN / frame-ancestors 'self' if your own site embeds its pages in iframes.",
    },
  },
  nosniff: {
    titles: {
      pass: 'X-Content-Type-Options: nosniff is enabled',
      fail: 'Missing X-Content-Type-Options: nosniff header',
      default: 'X-Content-Type-Options: nosniff',
    },
    why: 'X-Content-Type-Options: nosniff stops browsers from guessing (MIME-sniffing) content types. Without it, an uploaded image or text file could be misinterpreted and executed as JavaScript.',
    fix: {
      nginx: `add_header X-Content-Type-Options "nosniff" always;`,
      apache: `Header always set X-Content-Type-Options "nosniff"`,
      express: `import helmet from 'helmet';
app.use(helmet.noSniff());`,
    },
  },
  referrer: {
    titles: {
      pass: 'Safe Referrer-Policy is configured',
      fail: 'Missing or unsafe Referrer-Policy header',
      default: 'Referrer-Policy',
    },
    why: 'Referrer-Policy controls how much of the current URL is sent when navigating away. Without it (or with unsafe-url), sensitive URL parameters like password-reset tokens can leak to third parties.',
    fix: {
      nginx: `add_header Referrer-Policy "strict-origin-when-cross-origin" always;`,
      apache: `Header always set Referrer-Policy "strict-origin-when-cross-origin"`,
      express: `import helmet from 'helmet';
app.use(helmet.referrerPolicy({ policy: 'strict-origin-when-cross-origin' }));`,
      note: 'Use "no-referrer" if you prefer maximum privacy.',
    },
  },
  permissions: {
    titles: {
      pass: 'Permissions-Policy is configured',
      warn: 'Missing Permissions-Policy header',
      default: 'Permissions-Policy',
    },
    why: 'Permissions-Policy disables browser APIs your site does not need—such as camera, microphone, and geolocation—reducing impact if an untrusted third-party script ever runs on the page.',
    fix: {
      nginx: `add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;`,
      apache: `Header always set Permissions-Policy "camera=(), microphone=(), geolocation=()"`,
      express: `app.use((_req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});`,
    },
  },
  coop: {
    titles: {
      pass: 'Cross-Origin-Opener-Policy (COOP) is configured',
      warn: 'Missing or permissive Cross-Origin-Opener-Policy (COOP)',
      default: 'Cross-Origin-Opener-Policy (COOP)',
    },
    why: 'Cross-Origin-Opener-Policy isolates your browsing context from cross-origin popups, helping mitigate XS-Leaks and speculative side-channel attacks.',
    fix: {
      nginx: `add_header Cross-Origin-Opener-Policy "same-origin" always;`,
      apache: `Header always set Cross-Origin-Opener-Policy "same-origin"`,
      express: `import helmet from 'helmet';
app.use(helmet.crossOriginOpenerPolicy({ policy: 'same-origin' }));`,
      note: 'Use "same-origin-allow-popups" if your site opens third-party OAuth login popups.',
    },
  },
  'cookies.secure': {
    titles: {
      pass: 'Cookies meet the Secure attribute requirement',
      warn: 'Some cookies are missing the Secure attribute',
      fail: 'Cookies are missing the Secure attribute',
      default: 'Cookie Secure Flag',
    },
    why: 'The Secure flag ensures cookies are only transmitted over encrypted HTTPS connections. Without it, cookies can be leaked over plain HTTP on shared networks.',
    fix: {
      nginx: `proxy_cookie_flags ~ secure;`,
      apache: `Header edit Set-Cookie ^(.*)$ $1;Secure`,
      express: `res.cookie('session', value, { secure: true, httpOnly: true, sameSite: 'lax' });`,
    },
  },
  'cookies.httponly': {
    titles: {
      pass: 'Session cookies have the HttpOnly attribute',
      info: 'No session/auth cookies missing HttpOnly',
      warn: 'Some session cookies are missing HttpOnly',
      fail: 'Session cookies are missing the HttpOnly attribute',
      default: 'Cookie HttpOnly Flag',
    },
    why: 'HttpOnly blocks JavaScript (document.cookie) from reading session cookies. Even if an XSS flaw occurs, attackers cannot directly exfiltrate session tokens.',
    fix: {
      nginx: `proxy_cookie_flags ~ httponly;`,
      apache: `Header edit Set-Cookie ^(.*)$ $1;HttpOnly`,
      express: `res.cookie('session', value, { httpOnly: true, secure: true, sameSite: 'lax' });`,
    },
  },
  'cookies.samesite': {
    titles: {
      pass: 'Cookies have valid SameSite attributes',
      warn: 'Some cookies have missing or invalid SameSite attributes',
      fail: 'Cookies have missing or invalid SameSite attributes',
      default: 'Cookie SameSite Attribute',
    },
    why: 'SameSite (Lax or Strict) restricts browsers from sending cookies on cross-site requests, providing strong defense against Cross-Site Request Forgery (CSRF).',
    fix: {
      nginx: `proxy_cookie_flags ~ samesite=lax;`,
      apache: `Header edit Set-Cookie ^(.*)$ $1;SameSite=Lax`,
      express: `res.cookie('session', value, { sameSite: 'lax', secure: true, httpOnly: true });`,
    },
  },
  'mixed.content': {
    titles: {
      pass: 'No mixed content detected',
      info: 'Mixed content check not applicable (page is not HTTPS)',
      fail: 'HTTP subresources loaded on an HTTPS page (mixed content)',
      default: 'Mixed Content',
    },
    why: 'Mixed content occurs when an HTTPS page loads images, scripts, or stylesheets over unencrypted HTTP. Network attackers can tamper with those assets or track visitors.',
    fix: {
      nginx: `add_header Content-Security-Policy "upgrade-insecure-requests" always;`,
      apache: `Header always set Content-Security-Policy "upgrade-insecure-requests"`,
      note: 'Update all http:// asset URLs in your markup to https:// and add upgrade-insecure-requests to your CSP.',
    },
  },
  'third.party': {
    titles: {
      pass: 'Third-party script hosts within safe threshold (≤ 3)',
      warn: 'Moderate number of third-party script hosts (4–8 hosts)',
      fail: 'Too many third-party script hosts (> 8 hosts)',
      default: 'Third-Party Scripts',
    },
    why: 'Every third-party script runs with full privileges inside your page. Loading scripts from many external origins expands your supply-chain attack surface and reduces visitor privacy.',
    fix: {
      note: 'Audit and remove unnecessary third-party scripts, self-host static libraries where practical, and restrict script origins with Content-Security-Policy.',
    },
  },
  'third.party.sri': {
    titles: {
      info: 'Third-party scripts without integrity (SRI) attribute',
      default: 'Subresource Integrity (SRI)',
    },
    why: 'Subresource Integrity (SRI) uses integrity="sha384-..." so browsers verify the cryptographic hash of external scripts before executing them, mitigating compromised CDNs.',
    fix: {
      note: 'Add integrity and crossorigin="anonymous" attributes to version-pinned third-party <script src="https://cdn..."> tags.',
    },
  },
  'server.version': {
    titles: {
      pass: 'Server header does not disclose a software version',
      warn: 'Server header exposes a software version number',
      default: 'Server Version Disclosure',
    },
    why: 'Exposing exact server versions (like nginx/1.18.0 or Apache/2.4.1) lets automated scanners immediately match known vulnerabilities for that release.',
    fix: {
      nginx: `server_tokens off;`,
      apache: `ServerTokens Prod
ServerSignature Off`,
      note: 'Hiding versions does not replace timely patching, but it reduces easy reconnaissance.',
    },
  },
  'powered.by': {
    titles: {
      pass: 'No X-Powered-By or framework disclosure headers',
      warn: 'Response headers disclose backend technology (X-Powered-By / X-Generator)',
      default: 'X-Powered-By Disclosure',
    },
    why: 'Headers such as X-Powered-By, X-AspNet-Version, or X-Generator reveal your backend framework and version, helping attackers tailor exploits.',
    fix: {
      nginx: `proxy_hide_header X-Powered-By;`,
      apache: `Header unset X-Powered-By`,
      express: `app.disable('x-powered-by'); // or use helmet()`,
      note: 'For PHP, set expose_php = Off in php.ini.',
    },
  },
  'console.errors': {
    titles: {
      info: 'Browser console errors detected',
      default: 'Browser Console Errors',
    },
    why: 'Console errors are not directly a vulnerability, but they often indicate resources blocked by CSP, CORS misconfigurations, or runtime exceptions.',
  },
};

export function localizeFindingItem(
  finding: Finding,
  locale: 'vi' | 'en',
): { title: string; why: string; fix?: FindingFix } {
  const dict = locale === 'vi' ? findingsVi : findingsEn;
  const entry = dict[finding.id];
  if (!entry) {
    return { title: finding.title, why: finding.why, fix: finding.fix };
  }
  const title = locale === 'vi' ? finding.title : (entry.titles[finding.status] ?? entry.titles.default);
  return {
    title,
    why: entry.why,
    fix: finding.fix ? (entry.fix ?? finding.fix) : undefined,
  };
}
