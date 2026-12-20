import type { FindingFix } from '@websec/shared';

export interface FindingCopy {
  why: string;
  fix?: FindingFix;
}

/**
 * Vietnamese plain-language explanations and copy-paste remediation snippets
 * for every finding id (§5.3).
 */
export const FINDING_COPY: Record<string, FindingCopy> = {
  'https.enabled': {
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
    why: 'Thuộc tính includeSubDomains mở rộng bảo vệ HSTS cho mọi tên miền phụ (subdomain). Nếu thiếu, kẻ tấn công có thể lợi dụng một subdomain chạy HTTP để chèn cookie độc hại vào tên miền chính.',
    fix: {
      nginx: `add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;`,
      apache: `Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"`,
      express: `app.use(helmet.hsts({ maxAge: 31536000, includeSubDomains: true }));`,
      note: 'Đảm bảo tất cả các subdomain đang dùng đều đã hỗ trợ HTTPS trước khi bật includeSubDomains.',
    },
  },
  'csp.present': {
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
    why: 'Header X-Content-Type-Options: nosniff ngăn trình duyệt tự đoán kiểu MIME (MIME sniffing). Thiếu header này có thể khiến tệp tải lên (ví dụ ảnh hoặc văn bản) bị trình duyệt hiểu nhầm và chạy như mã JavaScript.',
    fix: {
      nginx: `add_header X-Content-Type-Options "nosniff" always;`,
      apache: `Header always set X-Content-Type-Options "nosniff"`,
      express: `import helmet from 'helmet';
app.use(helmet.noSniff());`,
    },
  },
  referrer: {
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
    why: 'Thuộc tính Secure đảm bảo cookie chỉ được gửi qua kết nối HTTPS đã mã hóa. Nếu thiếu, cookie có thể bị gửi nhầm qua kết nối HTTP không mã hóa và bị kẻ tấn công trên cùng mạng Wi-Fi đánh cắp.',
    fix: {
      nginx: `proxy_cookie_flags ~ secure;`,
      apache: `Header edit Set-Cookie ^(.*)$ $1;Secure`,
      express: `res.cookie('session', value, { secure: true, httpOnly: true, sameSite: 'lax' });`,
    },
  },
  'cookies.httponly': {
    why: 'Thuộc tính HttpOnly ngăn mã JavaScript (document.cookie) đọc cookie phiên đăng nhập. Nhờ vậy, ngay cả khi trang bị lỗi XSS, kẻ tấn công cũng khó đánh cắp trực tiếp token phiên của người dùng.',
    fix: {
      nginx: `proxy_cookie_flags ~ httponly;`,
      apache: `Header edit Set-Cookie ^(.*)$ $1;HttpOnly`,
      express: `res.cookie('session', value, { httpOnly: true, secure: true, sameSite: 'lax' });`,
    },
  },
  'cookies.samesite': {
    why: 'Thuộc tính SameSite (Lax hoặc Strict) hạn chế trình duyệt gửi cookie kèm theo các yêu cầu từ trang web khác, là biện pháp hiệu quả chống tấn công giả mạo yêu cầu xuyên trang (CSRF).',
    fix: {
      nginx: `proxy_cookie_flags ~ samesite=lax;`,
      apache: `Header edit Set-Cookie ^(.*)$ $1;SameSite=Lax`,
      express: `res.cookie('session', value, { sameSite: 'lax', secure: true, httpOnly: true });`,
    },
  },
  'mixed.content': {
    why: 'Nội dung hỗn hợp (mixed content) xảy ra khi trang HTTPS tải tài nguyên (ảnh, script, CSS...) qua HTTP không mã hóa. Kẻ tấn công trên đường truyền có thể sửa đổi các tài nguyên này hoặc theo dõi người dùng.',
    fix: {
      nginx: `add_header Content-Security-Policy "upgrade-insecure-requests" always;`,
      apache: `Header always set Content-Security-Policy "upgrade-insecure-requests"`,
      note: 'Đổi toàn bộ đường dẫn tài nguyên http:// trong mã nguồn sang https:// và thêm chỉ thị upgrade-insecure-requests vào CSP.',
    },
  },
  'third.party': {
    why: 'Mỗi script tải từ tên miền bên thứ ba đều có toàn quyền chạy trong trang của bạn. Quá nhiều nguồn script bên thứ ba làm tăng bề mặt tấn công chuỗi cung ứng (supply-chain) và ảnh hưởng đến quyền riêng tư.',
    fix: {
      note: 'Rà soát và gỡ bỏ các script bên thứ ba không cần thiết, tự host các thư viện tĩnh nếu có thể, và giới hạn bằng Content-Security-Policy.',
    },
  },
  'third.party.sri': {
    why: 'Subresource Integrity (SRI) dùng thuộc tính integrity="sha384-..." để trình duyệt kiểm tra mã băm của script bên thứ ba trước khi chạy, ngăn mã độc nếu CDN bị xâm nhập.',
    fix: {
      note: 'Thêm thuộc tính integrity và crossorigin="anonymous" cho các thẻ <script src="https://cdn..."> từ bên thứ ba (chỉ áp dụng cho file phiên bản cố định).',
    },
  },
  'server.version': {
    why: 'Header Server có kèm số phiên bản phần mềm (ví dụ nginx/1.18.0, Apache/2.4.1) giúp kẻ tấn công nhanh chóng tra cứu các lỗ hổng đã biết của đúng phiên bản đó.',
    fix: {
      nginx: `server_tokens off;`,
      apache: `ServerTokens Prod
ServerSignature Off`,
      note: 'Ẩn phiên bản không thay thế việc cập nhật phần mềm, nhưng giúp giảm thông tin lộ ra cho các công cụ quét tự động.',
    },
  },
  'powered.by': {
    why: 'Các header như X-Powered-By, X-AspNet-Version hoặc X-Generator tiết lộ framework và phiên bản phía máy chủ đang sử dụng, hỗ trợ kẻ tấn công nhắm mục tiêu chính xác hơn.',
    fix: {
      nginx: `proxy_hide_header X-Powered-By;`,
      apache: `Header unset X-Powered-By`,
      express: `app.disable('x-powered-by'); // hoặc dùng helmet()`,
      note: 'Với PHP, đặt expose_php = Off trong php.ini.',
    },
  },
  'console.errors': {
    why: 'Lỗi trong console trình duyệt không trực tiếp là lỗ hổng bảo mật, nhưng đôi khi cho thấy tài nguyên bị chặn bởi CSP, lỗi cấu hình CORS hoặc lỗi thực thi trên trang.',
  },
};
