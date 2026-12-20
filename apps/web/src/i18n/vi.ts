export const vi = {
  // Navigation & Footer
  'nav.skip': 'Bỏ qua đến nội dung chính',
  'nav.mainAria': 'Điều hướng chính',
  'nav.mobileAria': 'Điều hướng di động',
  'nav.scan': 'Quét website',
  'nav.privacy': 'Kiểm tra trình duyệt',
  'nav.fingerprint': 'Dấu vân tay trình duyệt',
  'nav.about': 'Phương pháp',
  'nav.scanNow': 'Quét ngay',
  'nav.githubAria': 'Mã nguồn trên GitHub',
  'nav.themeToLight': 'Chuyển sang giao diện sáng',
  'nav.themeToDark': 'Chuyển sang giao diện tối',
  'nav.langAria': 'Chuyển đổi ngôn ngữ',
  'nav.menuOpen': 'Mở menu điều hướng',
  'nav.menuClose': 'Đóng menu điều hướng',

  'footer.desc':
    'Công cụ mã nguồn mở kiểm tra cấu hình bảo mật website thụ động (A–F) và quyền riêng tư trình duyệt — nhanh, minh bạch, dành cho cả người không chuyên.',
  'footer.privacyPill': 'Không lưu IP, không lưu nội dung trang',
  'footer.toolsHeading': 'Công cụ',
  'footer.docsHeading': 'Tài liệu & Mã nguồn',
  'footer.methodology': 'Phương pháp chấm điểm',
  'footer.security': 'Chính sách bảo mật (SECURITY)',
  'footer.github': 'GitHub Repository',
  'footer.copyright': '© 2026 Bàn Hữu Sự · Giấy phép MIT',
  'footer.geoip': 'Định vị IP:',

  // Common / Badges / Toasts
  'common.copy': 'Sao chép',
  'common.copied': 'Đã sao chép',
  'common.copiedToast': 'Đã sao chép vào bộ nhớ tạm',
  'common.copiedLinkToast': 'Đã sao chép liên kết chia sẻ',
  'common.copiedIpToast': 'Đã sao chép địa chỉ IP',
  'common.downloadedJsonToast': 'Đã tải tệp JSON kết quả',
  'common.cachedRescanToast': 'Kết quả vừa được quét gần đây (đang dùng bản đệm)',
  'common.rescanFailedToast': 'Không thể quét lại lúc này.',
  'common.unknown': 'Không xác định',
  'common.backHome': 'Về trang chủ',
  'common.scanAnother': 'Quét website khác',
  'common.backToTop': 'Lên đầu trang',

  'seo.home.title': 'WebSec Check — Kiểm tra bảo mật website & quyền riêng tư',
  'seo.home.desc':
    'Kiểm tra thụ động HTTPS, header bảo mật, cookie và nội dung hỗn hợp bằng trình duyệt thực — nhận điểm A–F kèm hướng dẫn khắc phục.',
  'seo.privacy.title': 'Kiểm tra quyền riêng tư trình duyệt — WebSec Check',
  'seo.privacy.desc':
    'Kiểm tra địa chỉ IP công khai, nhà mạng, rò rỉ WebRTC (VPN/proxy) và tính nhất quán múi giờ ngay trên trình duyệt.',
  'seo.fingerprint.title': 'Báo cáo dấu vân tay trình duyệt — WebSec Check',
  'seo.fingerprint.desc':
    'Xem mọi website có thể đọc gì về trình duyệt của bạn (Canvas, WebGL, Audio, phông chữ, độ nhất quán) — chạy 100% cục bộ.',
  'seo.about.title': 'Phương pháp chấm điểm & Bảo mật — WebSec Check',
  'seo.about.desc':
    'Tìm hiểu thang điểm 100, kiến trúc chống SSRF 4 lớp, Chromium sandbox và cam kết không lưu dữ liệu của WebSec Check.',
  'seo.result.title': 'Kết quả quét bảo mật — WebSec Check',
  'seo.result.desc': 'Báo cáo chi tiết điểm bảo mật A–F và hướng dẫn cấu hình cho Nginx, Apache, Express.',
  'seo.notFound.title': 'Không tìm thấy trang — WebSec Check',
  'seo.notFound.desc': 'Đường dẫn bạn truy cập không tồn tại hoặc kết quả quét đã hết hạn.',

  'grade.A': 'Rất tốt',
  'grade.B': 'Khá tốt',
  'grade.C': 'Trung bình',
  'grade.D': 'Yếu',
  'grade.F': 'Cần khắc phục gấp',
  'grade.aria': 'Xếp hạng {grade}, {score} trên 100 điểm',

  'group.https': 'HTTPS',
  'group.headers': 'Header bảo mật',
  'group.cookies': 'Cookie',
  'group.content': 'Nội dung',
  'group.disclosure': 'Lộ thông tin',
  'group.scoreAria': 'Điểm nhóm {label}',

  'status.pass': 'Đạt',
  'status.warn': 'Cảnh báo',
  'status.fail': 'Lỗi',
  'status.info': 'Thông tin',

  'severity.high': 'Cao',
  'severity.medium': 'Trung bình',
  'severity.low': 'Thấp',
  'severity.info': 'Thông tin',

  // URL hints & API error codes
  'url.empty': 'Vui lòng nhập địa chỉ website cần kiểm tra.',
  'url.tooLong': 'Địa chỉ URL quá dài (tối đa 2048 ký tự).',
  'url.schemeOnly': 'Chỉ hỗ trợ địa chỉ http:// hoặc https://.',
  'url.noSpaces': 'Địa chỉ URL không được chứa khoảng trắng.',
  'url.missingHost': 'Thiếu tên miền trong URL.',
  'url.invalidFormat': 'Địa chỉ URL chưa đúng định dạng (ví dụ: example.com hoặc https://example.com).',

  'err.INVALID_URL': 'Địa chỉ URL không hợp lệ. Vui lòng kiểm tra lại.',
  'err.URL_NOT_ALLOWED':
    'Địa chỉ này không được phép quét (mạng nội bộ, cổng bị chặn hoặc tên miền dành riêng).',
  'err.RATE_LIMITED': 'Bạn gửi quá nhiều yêu cầu. Vui lòng chờ một lát rồi thử lại.',
  'err.QUEUE_FULL': 'Hàng đợi quét hiện đã đầy. Vui lòng thử lại sau vài giây.',
  'err.SHUTTING_DOWN': 'Hệ thống đang bảo trì. Vui lòng thử lại sau ít phút.',
  'err.NOT_FOUND': 'Không tìm thấy kết quả quét hoặc kết quả đã hết hạn.',
  'err.SCAN_TIMEOUT': 'Hết thời gian chờ khi tải trang web. Trang phản hồi quá chậm.',
  'err.DNS_ERROR': 'Không phân giải được tên miền (DNS).',
  'err.BLOCKED_BY_POLICY': 'Yêu cầu (hoặc đích chuyển hướng) bị chặn bởi chính sách bảo mật mạng nội bộ.',
  'err.LIMIT_EXCEEDED':
    'Trang web vượt quá giới hạn kết nối (150) hoặc dung lượng (15 MB) cho mỗi lượt quét.',
  'err.NAVIGATION_FAILED': 'Không thể tải trang web. Hãy kiểm tra lại địa chỉ hoặc thử lại sau.',
  'err.SCAN_FAILED': 'Không thể hoàn tất quá trình quét. Vui lòng thử lại sau.',
  'err.PAYLOAD_TOO_LARGE': 'Dữ liệu gửi lên quá lớn.',
  'err.INVALID_JSON': 'Dữ liệu gửi lên không phải JSON hợp lệ.',
  'err.INTERNAL_ERROR': 'Đã xảy ra lỗi máy chủ. Vui lòng thử lại sau.',
  'err.REQUEST_FAILED': 'Không thể kết nối máy chủ. Vui lòng thử lại sau.',

  // Home page
  'home.eyebrow': 'Miễn phí · Không cần đăng ký',
  'home.h1Start': 'Website của bạn ',
  'home.h1Highlight': 'an toàn đến đâu?',
  'home.subtitle':
    'Nhập địa chỉ trang web bất kỳ để kiểm tra HTTPS, header bảo mật, cookie và nội dung hỗn hợp bằng trình duyệt thực — nhận điểm A–F cùng cấu hình sửa lỗi chỉ trong vài giây.',
  'home.urlLabel': 'Địa chỉ website (URL)',
  'home.retryIn': 'Thử lại sau {sec}s',
  'home.retrySuffix': ' (Thử lại sau {sec} giây)',
  'home.tryQuick': 'Thử nhanh:',
  'home.linkPrivacy': 'Kiểm tra trình duyệt của tôi',
  'home.linkScoring': 'Xem cách chấm điểm',
  'home.mockBadge': 'Báo cáo mẫu',
  'home.mockWarn': 'Thiếu header Permissions-Policy',
  'home.trust1': 'Trình duyệt thật (Playwright)',
  'home.trust2': 'Chống SSRF 4 lớp',
  'home.trust3': 'Không lưu dữ liệu',
  'home.trust4': 'Kết quả ~10 giây',
  'home.featuresEyebrow': '5 nhóm tiêu chí · 100 điểm',
  'home.featuresTitle': 'Mọi thứ được kiểm tra trong một lượt quét',
  'home.featuresSubtitle':
    'Thu thập dữ liệu thụ động qua Chromium thật — chỉ ra chính xác vấn đề và cách sửa cho từng máy chủ.',
  'home.snippetHeader': 'Ví dụ cấu hình chuẩn',
  'home.teaserBadge': 'Công cụ thứ 2 · Chạy ngay trên trình duyệt',
  'home.teaserTitle': 'VPN của bạn có đang bị rò rỉ IP qua WebRTC?',
  'home.teaserBody':
    'Kiểm tra ngay IP công khai, nhà mạng (ASN), rò rỉ WebRTC (ICE/STUN), ẩn danh mDNS và độ khớp múi giờ so với quốc gia IP. Kết quả WebRTC tính toán hoàn toàn trên máy bạn và không gửi về máy chủ.',
  'home.teaserCta': 'Kiểm tra trình duyệt',
  'home.fpTeaserBadge': 'Công cụ thứ 3 · Không gửi dữ liệu lên máy chủ',
  'home.fpTeaserTitle': 'Các website biết gì về dấu vân tay trình duyệt của bạn?',
  'home.fpTeaserBody':
    'Xem Canvas, WebGL, Audio, phông chữ, độ nhất quán tín hiệu và các cờ tự động hóa mà mọi website đều có thể đọc không cần xin phép — hoàn toàn chạy trên trình duyệt của bạn.',
  'home.fpTeaserCta': 'Xem dấu vân tay trình duyệt',
  'home.secEyebrow': 'Kiến trúc minh bạch',
  'home.secTitle': 'Bảo mật của chính WebSec Check',
  'home.secSubtitle':
    'Công cụ tự đạt hạng A (100/100) trên chính bộ quét của mình và được thiết kế phòng thủ nhiều lớp.',
  'home.sec1Title': 'Chống SSRF 4 lớp',
  'home.sec1Body':
    'Kiểm duyệt URL/IP, xác thực DNS, Egress Proxy kết nối thẳng IP công khai (chống DNS rebinding) và EC2 không gắn IAM Role, IMDSv2 hop limit 1.',
  'home.sec2Title': 'Chromium OS Sandbox',
  'home.sec2Body':
    'Mỗi lượt quét chạy trong một BrowserContext cô lập với Chromium sandbox bật thật (AppArmor + seccomp), container chỉ đọc và bỏ toàn bộ Linux capabilities.',
  'home.sec3Title': 'Không lưu dữ liệu nhạy cảm',
  'home.sec3Body':
    'Không cơ sở dữ liệu, không log IP người dùng, không lưu giá trị cookie hay nội dung HTML của trang được quét.',
  'home.secLink': 'Đọc chi tiết phương pháp & kiến trúc bảo mật',
  'home.faqEyebrow': 'Câu hỏi thường gặp',
  'home.faqTitle': 'Giải đáp nhanh trước khi quét',
  'home.ctaTitle': 'Quét website của bạn ngay',
  'home.ctaBody':
    'Phát hiện lỗ hổng cấu hình trong 10 giây — nhận hướng dẫn sửa lỗi sẵn sàng dán vào Nginx, Apache hoặc Express.',
  'home.ctaPrimary': 'Bắt đầu quét miễn phí',
  'home.ctaSecondary': 'Kiểm tra quyền riêng tư',

  // Scan Progress
  'progress.srTitle': 'Đang kiểm tra bảo mật',
  'progress.queued': 'Đang chờ trong hàng đợi…',
  'progress.queuedPos': 'Đang chờ trong hàng đợi (vị trí #{pos})…',
  'progress.running': 'Đang quét bảo mật website…',
  'progress.subtitle': 'Mở trang bằng trình duyệt thực (Chromium) ở chế độ chỉ đọc',
  'progress.step0': 'Xếp hàng',
  'progress.step0Pos': 'Xếp hàng (vị trí #{pos})',
  'progress.step1': 'Mở trình duyệt',
  'progress.step2': 'Tải trang',
  'progress.step3': 'Phân tích',
  'progress.step4': 'Chấm điểm',
  'progress.eta': 'Thường hoàn tất trong 3–15 giây',
  'progress.cancel': 'Hủy / Quay lại',

  // Result Page
  'result.missingId': 'Thiếu mã kết quả quét.',
  'result.pollTimeout': 'Quá thời gian chờ kết quả (60 giây). Vui lòng tải lại trang hoặc quét lại.',
  'result.cannotDisplay': 'Không thể hiển thị kết quả',
  'result.failedTitle': 'Không thể hoàn tất lượt quét',
  'result.blockedSuffix': ' Chính sách an toàn đã chặn {count} yêu cầu tới địa chỉ không được phép.',
  'result.srHeading': 'Kết quả quét bảo mật cho {url}',
  'result.finalUrl': 'URL cuối cùng',
  'result.redirectChain': 'Chuỗi chuyển hướng:',
  'result.blockedBanner':
    'Chính sách an toàn đã chặn {count} yêu cầu tới địa chỉ nội bộ hoặc không được phép.',
  'result.rescan': 'Quét lại',
  'result.downloadJson': 'Tải JSON',
  'result.copyLink': 'Sao chép liên kết',
  'result.groupsHeading': 'Điểm theo 5 nhóm',
  'result.groupsAria': 'Điểm theo từng nhóm',
  'result.findingsHeading': 'Chi tiết hạng mục kiểm tra',
  'result.filterStatusAria': 'Lọc theo trạng thái',
  'result.filterGroupAria': 'Lọc theo nhóm',
  'result.filterAll': 'Tất cả ({count})',
  'result.filterFail': 'Lỗi ({count})',
  'result.filterWarn': 'Cảnh báo ({count})',
  'result.filterPass': 'Đạt ({count})',
  'result.filterInfo': 'Thông tin ({count})',
  'result.allGroups': 'Tất cả nhóm',
  'result.emptyFilter': 'Không có hạng mục nào khớp bộ lọc đang chọn.',
  'result.whyHeading': 'Vì sao quan trọng',
  'result.evidenceHeading': 'Giá trị ghi nhận',
  'result.fixHeading': 'Cách khắc phục',
  'result.fixTabsAria': 'Chọn cấu hình khắc phục',
  'result.fixTabNote': 'Lưu ý',

  // Privacy Page
  'privacy.eyebrow': 'Chạy trực tiếp trên trình duyệt của bạn',
  'privacy.title': 'Kiểm tra quyền riêng tư trình duyệt',
  'privacy.subtitle':
    'Xem website đang thấy gì về địa chỉ IP, nhà mạng, rò rỉ WebRTC (VPN/proxy) và múi giờ của bạn.',
  'privacy.rerun': 'Kiểm tra lại',
  'privacy.running': 'Đang kiểm tra…',
  'privacy.verdictOk': 'Không phát hiện rò rỉ',
  'privacy.verdictOkBody':
    'Không thấy dấu hiệu rò rỉ IP qua WebRTC hay lệch múi giờ trong lượt kiểm tra này.',
  'privacy.verdictWarn': 'Phát hiện {count} vấn đề cần chú ý',
  'privacy.issueLocalIp': 'WebRTC để lộ địa chỉ IP mạng nội bộ (LAN).',
  'privacy.issueSrflxLeak': 'WebRTC để lộ IP công khai khác với IP HTTP (nguy cơ rò rỉ VPN/proxy).',
  'privacy.issueTimezone': 'Múi giờ trình duyệt không khớp với quốc gia của địa chỉ IP.',
  'privacy.ipCardTitle': 'IP công khai (HTTP)',
  'privacy.ipPrivateNotice': 'Không xác định được IP công khai (máy chủ nhận địa chỉ nội bộ {ip}).',
  'privacy.copyIpAria': 'Sao chép địa chỉ IP',
  'privacy.country': 'Quốc gia',
  'privacy.asn': 'Nhà mạng (ASN / ISP)',
  'privacy.learnMore': 'Tìm hiểu thêm',
  'privacy.ipFixBody':
    'Đây là địa chỉ IP mà mọi website bạn truy cập nhìn thấy qua giao thức HTTP. Nếu bạn đang dùng VPN, địa chỉ này phải thuộc máy chủ VPN chứ không phải nhà mạng thật của bạn.',
  'privacy.webrtcTitle': 'WebRTC (ICE / STUN)',
  'privacy.candidatesHeading': 'Các ICE candidate ghi nhận',
  'privacy.fixLabel': 'Cách khắc phục',
  'privacy.localIpTitle': 'IP mạng nội bộ (mDNS)',
  'privacy.localIpFixBody':
    'Các trình duyệt hiện đại thay thế IP LAN nội bộ (như 192.168.x.x) bằng tên ngẫu nhiên .local (mDNS) để tránh lộ cấu trúc mạng nội bộ. Nếu vẫn thấy IP nội bộ, hãy cập nhật trình duyệt hoặc giới hạn WebRTC.',
  'privacy.tzTitle': 'Múi giờ & Ngôn ngữ',
  'privacy.tzBrowser': 'Múi giờ trình duyệt:',
  'privacy.langRef': 'Ngôn ngữ trình duyệt (tham khảo):',
  'privacy.tzFixBody':
    'Nếu bạn dùng VPN sang quốc gia khác nhưng múi giờ hệ điều hành vẫn giữ nguyên, website có thể nhận ra sự chênh lệch này. Hãy đồng bộ múi giờ hệ thống hoặc dùng trình duyệt hỗ trợ giả lập múi giờ khi cần ẩn danh cao.',
  'privacy.pledgeTitle': 'Cam kết quyền riêng tư:',
  'privacy.pledgeBody':
    'Máy chủ không lưu trữ địa chỉ IP của bạn trong cơ sở dữ liệu hay tệp nhật ký (log). Toàn bộ kết quả kiểm tra WebRTC và múi giờ được tính toán trực tiếp trên trình duyệt và không bao giờ gửi về máy chủ.',
  'privacy.webrtcFixChrome':
    'Chrome / Edge / Brave: Cài tiện ích WebRTC Network Limiter và chọn tắt UDP không qua proxy.',
  'privacy.webrtcFixFirefox': 'Firefox: Mở about:config và đặt media.peerconnection.enabled = false.',
  'privacy.webrtcFixVpn': 'VPN: Bật tính năng WebRTC Leak Protection và Kill Switch.',
  'privacy.rtcHostBlocked': 'WebRTC đã bị chặn hoặc tắt — không có địa chỉ nào bị lộ qua WebRTC.',
  'privacy.rtcHostExposed': 'Trình duyệt để lộ địa chỉ IP nội bộ: {ips}.',
  'privacy.rtcHostMdns': 'Trình duyệt đã ẩn IP nội bộ bằng mDNS (.local).',
  'privacy.rtcHostNone': 'Không có candidate nội bộ (host).',
  'privacy.rtcSrflxBlocked': 'WebRTC đã bị chặn hoặc tắt.',
  'privacy.rtcSrflxPrivateHttp':
    'Không xác định được IP công khai qua HTTP nên chưa thể đối chiếu rò rỉ WebRTC.',
  'privacy.rtcSrflxLeak':
    'WebRTC để lộ IP khác với IP website thấy ({ips}) — VPN/proxy có thể đang bị rò rỉ.',
  'privacy.rtcSrflxMatch': 'IP từ WebRTC ({ips}) trùng khớp với IP HTTP.',
  'privacy.rtcSrflxDiffFamily':
    'WebRTC trả về IP thuộc họ giao thức khác ({ips}) so với IP HTTP (IPv{family}). Điều này thường do mạng dual-stack IPv4/IPv6 và không hẳn là rò rỉ VPN.',
  'privacy.rtcSrflxFoundNoHttp': 'Phát hiện IP qua STUN: {ips}.',
  'privacy.rtcSrflxNone': 'Không phát hiện IP công khai từ máy chủ STUN (srflx).',
  'privacy.tzNoCountry': 'Không có dữ liệu quốc gia từ IP để đối chiếu múi giờ.',
  'privacy.tzNoList': 'Chưa có danh sách múi giờ cho quốc gia {country}.',
  'privacy.tzMatch': 'Múi giờ trình duyệt ({tz}) khớp với quốc gia của IP ({country}).',
  'privacy.tzOffsetMatch':
    'Múi giờ trình duyệt ({tz}) không nằm trong danh sách chuẩn nhưng cùng độ lệch UTC hiện tại với quốc gia của IP ({country}).',
  'privacy.tzMismatch':
    'Múi giờ trình duyệt ({tz}) không khớp với quốc gia của IP ({country}). Nếu bạn đang dùng VPN, website có thể nhận ra sự chênh lệch này.',

  // About Page
  'about.eyebrow': 'Tài liệu kỹ thuật & Minh bạch',
  'about.title': 'Giới thiệu WebSec Check',
  'about.subtitle':
    'Phương pháp chấm điểm 100 điểm, kiến trúc phòng thủ SSRF 4 lớp, cơ chế sandbox Chromium và cam kết quyền riêng tư.',
  'about.tocAria': 'Mục lục bài viết',
  'about.tocHeading': 'Mục lục',
  'about.methodologyTitle': 'Phương pháp đánh giá',
  'about.methodologyBody':
    'WebSec Check sử dụng trình duyệt thực (Playwright Chromium) để mở đúng 1 trang web bạn yêu cầu, ghi nhận các header phản hồi HTTP, chứng chỉ TLS, chuỗi chuyển hướng, thuộc tính cookie, tài nguyên subresource và thẻ <script src>. Mọi hạng mục chấm điểm đều là hàm thuần túy, có bộ kiểm thử đơn vị bao phủ toàn bộ ranh giới điểm A–F.',
  'about.scoringTitle': 'Bảng điểm (Thang 100 điểm)',
  'about.scoringScale': 'Xếp hạng: A (≥ 90) · B (80–89) · C (65–79) · D (50–64) · F (< 50).',
  'about.colGroup': 'Nhóm',
  'about.colPoints': 'Điểm',
  'about.colCriteria': 'Các tiêu chí kiểm tra',
  'about.ssrfTitle': 'Phòng thủ SSRF 4 lớp',
  'about.ssrfIntro':
    'Mọi URL do người dùng nhập đều đi qua 4 lớp bảo vệ nối tiếp nhau để ngăn truy cập mạng nội bộ hoặc cloud metadata:',
  'about.sandboxTitle': 'Sandbox Chromium trên production',
  'about.sandboxBody':
    'Trình duyệt quét chạy với chromiumSandbox: true (không dùng --no-sandbox) trong container chỉ đọc, người dùng không đặc quyền pwuser và cap_drop: [ALL]. Trên Ubuntu 24.04+, hệ thống dùng hồ sơ AppArmor riêng (websec-chromium) kết hợp seccomp profile thay vì tắt bảo vệ toàn máy chủ.',
  'about.limitsTitle': 'Giới hạn & Những gì công cụ KHÔNG làm',
  'about.privacyTitle': 'Quyền riêng tư',
  'about.contactTitle': 'Tác giả & Liên hệ',
  'about.contactBody': 'Phát triển bởi Bàn Hữu Sự (GitHub: @dargits). Mã nguồn mở theo giấy phép MIT.',
  'about.contactCta': 'Bắt đầu quét website ngay',

  // 404 Page
  'notFound.title': 'Không tìm thấy trang',
  'notFound.desc': 'Đường dẫn bạn truy cập không tồn tại hoặc kết quả quét đã hết hạn sau 24 giờ.',

  // Fingerprint Page
  'fp.eyebrow': 'Chạy 100% trên trình duyệt · Không gửi dữ liệu lên máy chủ',
  'fp.title': 'Báo cáo dấu vân tay trình duyệt',
  'fp.subtitle':
    'Xem mọi website có thể đọc được gì về trình duyệt của bạn mà không cần xin phép, mức độ dễ bị theo dõi (ước lượng), độ nhất quán và các tín hiệu tự động hóa.',
  'fp.rerun': 'Kiểm tra lại',
  'fp.running': 'Đang thu thập…',
  'fp.collectingProgress': 'Đang thu thập tín hiệu ({done}/{total})…',
  'fp.completedAria': 'Đã hoàn tất phân tích dấu vân tay trình duyệt.',
  'fp.trackabilityLabel': 'Mức độ dễ bị theo dõi (ước lượng)',
  'fp.level.high': 'Cao',
  'fp.level.medium': 'Trung bình',
  'fp.level.low': 'Thấp',
  'fp.disclaimer': 'Ước lượng dựa trên các tín hiệu đo được, không so với cơ sở dữ liệu trình duyệt.',
  'fp.idLabel': 'Mã dấu vân tay (SHA-256, 16 ký tự đầu)',
  'fp.copyIdAria': 'Sao chép mã dấu vân tay',
  'fp.copiedIdToast': 'Đã sao chép mã dấu vân tay',
  'fp.copiedJsonToast': 'Đã sao chép JSON toàn bộ thông số',
  'fp.copyJson': 'Sao chép JSON',
  'fp.counters': '{exposed} tín hiệu nhận diện · {warns} cảnh báo nhất quán · {auto} tín hiệu tự động hóa',
  'fp.rememberToggle': 'Ghi nhớ để so sánh lần sau',
  'fp.clearStored': 'Xóa',
  'fp.clearedToast': 'Đã xóa mã dấu vân tay đã lưu',
  'fp.compareSame':
    'Mã vân tay giống lần trước → website có thể nhận ra bạn qua các lần truy cập mà không cần cookie.',
  'fp.compareDiff': 'Khác lần trước → trình duyệt có thể đang ngẫu nhiên hóa fingerprint.',
  'fp.compareSaved': 'Đã lưu mã hiện tại trong trình duyệt này để đối chiếu ở lần mở sau.',
  'fp.trackVsConsNote':
    'Độ nhất quán và độ dễ bị theo dõi là hai thước đo khác nhau: trình duyệt nhất quán (không mâu thuẫn) vẫn có thể rất dễ bị nhận diện nếu để lộ canvas, WebGL, audio, phông chữ…',
  'fp.tabTrackability': 'Độ dễ bị theo dõi',
  'fp.tabConsistency': 'Độ nhất quán ({warns})',
  'fp.tabAutomation': 'Tín hiệu tự động hóa ({count})',
  'fp.tabAll': 'Tất cả thông số ({count})',
  'fp.tabsAria': 'Các phần báo cáo dấu vân tay',
  'fp.whyLevelHeading': 'Vì sao mức này?',
  'fp.exposedHeading': 'Tín hiệu góp phần nhận diện trình duyệt',
  'fp.protectionsHeading': 'Cơ chế bảo vệ phát hiện được',
  'fp.signalStatus.exposed': 'Đang lộ',
  'fp.signalStatus.protected': 'Có bảo vệ / Ẩn',
  'fp.signalStatus.detected': 'Đã bật',
  'fp.signalStatus.notDetected': 'Chưa phát hiện',
  'fp.reduceToLowNote': 'Để giảm xuống mức Thấp: Firefox resistFingerprinting, Brave, Tor Browser.',
  'fp.sig.canvas_exposed.title': 'Canvas 2D',
  'fp.sig.canvas_exposed.why':
    'Mỗi GPU, trình điều khiển và phông chữ hệ thống vẽ chữ/hình trên canvas hơi khác nhau vài pixel — tạo ra mã băm ổn định để nhận diện thiết bị.',
  'fp.sig.webgl_exposed.title': 'WebGL (GPU / Trình kết xuất)',
  'fp.sig.webgl_exposed.why':
    'Tên card đồ họa và tập mở rộng WebGL thu hẹp nhanh cấu hình phần cứng cụ thể của máy bạn.',
  'fp.sig.audio_exposed.title': 'Audio (OfflineAudioContext)',
  'fp.sig.audio_exposed.why':
    'Cách bộ xử lý âm thanh tính toán dấu phẩy động khác nhau nhẹ giữa các nền tảng, tạo ra chữ ký âm thanh đặc trưng.',
  'fp.sig.fonts_many.title': 'Phông chữ cài đặt',
  'fp.sig.fonts_many.why':
    'Tập hợp phông chữ hệ thống và phần mềm đã cài phản ánh hệ điều hành, ngôn ngữ và ứng dụng bạn dùng.',
  'fp.sig.hardware_exposed.title': 'Phần cứng (CPU / RAM)',
  'fp.sig.hardware_exposed.why':
    'Số luồng CPU và dung lượng bộ nhớ kết hợp cùng kích thước màn hình làm tăng độ phân biệt giữa các thiết bị.',
  'fp.sig.uach_high_entropy.title': 'User-Agent Client Hints độ chi tiết cao',
  'fp.sig.uach_high_entropy.why':
    'Tiết lộ phiên bản hệ điều hành chi tiết, kiến trúc CPU và danh sách phiên bản trình duyệt đầy đủ.',
  'fp.rule.canvas_exposed': 'Canvas 2D ổn định giữa 2 lần vẽ (có thể dùng để phân biệt trình duyệt)',
  'fp.rule.webgl_exposed': 'WebGL để lộ tên card đồ họa / trình kết xuất cụ thể',
  'fp.rule.audio_exposed': 'OfflineAudioContext ổn định giữa 2 lần tạo mẫu',
  'fp.rule.fonts_many': 'Phát hiện từ 10 phông chữ trở lên trong danh sách kiểm tra',
  'fp.rule.hardware_exposed': 'Lộ thông tin phần cứng (số luồng CPU hoặc dung lượng RAM)',
  'fp.rule.uach_high_entropy': 'Hỗ trợ User-Agent Client Hints độ chi tiết cao (phiên bản OS / kiến trúc)',
  'fp.rule.canvas_audio_randomized':
    'Canvas hoặc Audio thay đổi giữa 2 lần đo (dấu hiệu ngẫu nhiên hóa / bảo vệ)',
  'fp.rule.webgl_hidden': 'Thông tin trình kết xuất WebGL bị ẩn hoặc trả về giá trị chung',
  'fp.rule.fonts_minimal': 'Danh sách phông chữ rất gọn (≤ 5 phông chữ được nhận diện)',
  'fp.rule.rfp_rounded': 'Các giá trị chuẩn hóa kiểu Resist Fingerprinting (UTC, en-US, màn hình làm tròn)',
  'fp.check.os_platform': 'Hệ điều hành trong User-Agent, UA-CH và navigator.platform',
  'fp.check.os_webgl': 'Hệ điều hành so với trình kết xuất WebGL',
  'fp.check.mobile_input': 'Chế độ di động so với cảm ứng, con trỏ và kích thước màn hình',
  'fp.check.timezone_ip': 'Múi giờ trình duyệt so với quốc gia của địa chỉ IP',
  'fp.check.language_ip': 'Ngôn ngữ trình duyệt so với quốc gia của IP (tham khảo)',
  'fp.check.intl_language': 'Ngôn ngữ Intl so với navigator.languages',
  'fp.check.intl_language.infoNote':
    'Ngôn ngữ giao diện trình duyệt (Intl) có thể khác với danh sách ngôn ngữ nội dung ưa thích (navigator.languages) — đây là thiết lập bình thường.',
  'fp.check.webrtc_ip': 'IP công khai qua WebRTC so với IP HTTP',
  'fp.check.screen_sanity': 'Tính hợp lý của kích thước màn hình và tỷ lệ điểm ảnh (DPR)',
  'fp.checkStatus.pass': 'Nhất quán',
  'fp.checkStatus.warn': 'Chênh lệch',
  'fp.checkStatus.info': 'Tham khảo',
  'fp.checkStatus.unsupported': 'Không hỗ trợ',
  'fp.autoNone': 'Không phát hiện tín hiệu tự động hóa nào trong lượt kiểm tra này.',
  'fp.autoIntro':
    'Đây chỉ là các tín hiệu kỹ thuật mà nhiều website thường quan sát để phân biệt lưu lượng tự động — không phải lời kết luận hay đánh giá.',
  'fp.auto.webdriver.title': 'Cờ navigator.webdriver = true',
  'fp.auto.webdriver.desc':
    'Trình duyệt đang báo cờ webdriver = true — thường xuất hiện khi trình duyệt được điều khiển bằng công cụ tự động như Playwright hoặc Selenium.',
  'fp.auto.headless_ua.title': 'Chuỗi HeadlessChrome trong User-Agent',
  'fp.auto.headless_ua.desc':
    'User-Agent hoặc User-Agent Client Hints chứa "HeadlessChrome", dấu hiệu trình duyệt đang chạy không giao diện.',
  'fp.auto.missing_window_chrome.title': 'User-Agent Chrome nhưng thiếu đối tượng window.chrome',
  'fp.auto.missing_window_chrome.desc':
    'Trình duyệt khai báo là Chrome trên máy tính nhưng không có đối tượng window.chrome thông thường.',
  'fp.auto.empty_plugins_desktop.title': 'Danh sách navigator.plugins trống trên Chromium máy tính',
  'fp.auto.empty_plugins_desktop.desc':
    'Chromium thông thường trên máy tính thường có sẵn một số plugin PDF mặc định; danh sách trống thường gặp ở môi trường không giao diện.',
  'fp.auto.zero_outer_dims.title': 'Kích thước cửa sổ outerWidth hoặc outerHeight bằng 0',
  'fp.auto.zero_outer_dims.desc':
    'Cửa sổ trình duyệt báo kích thước ngoài bằng 0, thường xảy ra trong trình duyệt ẩn hoặc chế độ headless.',
  'fp.auto.empty_languages.title': 'Danh sách navigator.languages trống',
  'fp.auto.empty_languages.desc':
    'Trình duyệt không khai báo ngôn ngữ ưa thích nào, khác với hầu hết trình duyệt người dùng thông thường.',
  'fp.auto.software_webgl.title': 'Trình kết xuất WebGL bằng phần mềm (SwiftShader / llvmpipe)',
  'fp.auto.software_webgl.desc':
    'WebGL đang kết xuất bằng CPU thay vì GPU vật lý — phổ biến trong máy ảo, container hoặc trình duyệt headless.',
  'fp.group.browser': 'Trình duyệt & Hệ điều hành',
  'fp.group.locale': 'Ngôn ngữ & Múi giờ',
  'fp.group.screen': 'Màn hình & Hiển thị',
  'fp.group.hardware': 'Phần cứng',
  'fp.group.graphics': 'Đồ họa (Canvas & WebGL)',
  'fp.group.audio': 'Âm thanh (AudioContext)',
  'fp.group.fonts': 'Phông chữ',
  'fp.group.privacy': 'Cài đặt riêng tư',
  'fp.group.network': 'Mạng (IP & WebRTC)',
  'fp.group.automation': 'Tín hiệu tự động hóa',
  'fp.colSignal': 'Thông số',
  'fp.colValue': 'Giá trị',
  'fp.colDistinct': 'Độ nhận diện',
  'fp.distinct.high': 'Cao',
  'fp.distinct.medium': 'Trung bình',
  'fp.distinct.low': 'Thấp',
  'fp.unsupported': 'Không hỗ trợ',
  'fp.expand': 'Xem thêm',
  'fp.collapse': 'Thu gọn',
  'fp.hardenTitle': 'Cách giảm khả năng bị theo dõi (tăng cường quyền riêng tư)',
  'fp.harden1':
    'Dùng trình duyệt có cơ chế chống dấu vân tay tích hợp: Firefox (bật privacy.resistFingerprinting), Brave (chế độ chặn fingerprinting), Safari (bảo vệ mặc định) hoặc Tor Browser cho mức riêng tư cao nhất.',
  'fp.harden2':
    'Cài trình chặn theo dõi mã nguồn mở như uBlock Origin để chặn các script thu thập dấu vân tay từ bên thứ ba.',
  'fp.harden3': 'Hạn chế hoặc tắt WebRTC nếu bạn dùng VPN để tránh rò rỉ địa chỉ IP thật.',
  'fp.harden4':
    'Giữ múi giờ hệ thống nhất quán với vị trí thật (hoặc máy chủ VPN đang dùng) và luôn cập nhật trình duyệt lên phiên bản mới nhất.',
  'fp.crossPrivacy': 'Xem chi tiết kiểm tra IP, WebRTC & múi giờ tại trang Kiểm tra trình duyệt',
  'privacy.crossFingerprint': 'Xem báo cáo đầy đủ dấu vân tay trình duyệt (Canvas, WebGL, Audio, Phông chữ)',
  'about.fpTitle': 'Phương pháp dấu vân tay trình duyệt (/fingerprint)',
  'about.fpBody':
    'Trang /fingerprint chạy hoàn toàn trên trình duyệt của người dùng (mạng chỉ gọi duy nhất GET /api/ip). Công cụ thu thập các nhóm tín hiệu không cần xin quyền (UA/UA-CH, ngôn ngữ, múi giờ, màn hình, phần cứng, Canvas 2D, WebGL, AudioContext, ~50 phông chữ phổ biến, cài đặt riêng tư và tín hiệu tự động hóa). Mức độ dễ bị theo dõi (Cao / Trung bình / Thấp) là phép ước lượng minh bạch dựa trên số tín hiệu đặc trưng đang lộ trừ đi các cơ chế bảo vệ như ngẫu nhiên hóa Canvas/Audio — KHÔNG so sánh với cơ sở dữ liệu dân số và KHÔNG bao giờ chấm điểm cho bất kỳ nền tảng cụ thể nào. Kết quả có thể thay đổi tùy trình duyệt, tiện ích mở rộng và cài đặt hệ thống.',
} as const;

export type TranslationKey = keyof typeof vi;
export type Translations = Record<TranslationKey, string>;

export interface StructuredDict {
  features: readonly {
    number: string;
    eyebrow: string;
    title: string;
    description: string;
    snippet: string;
    badges: readonly string[];
  }[];
  faqs: readonly { q: string; a: string }[];
  toc: readonly { id: string; label: string }[];
  scoringRows: readonly { group: string; points: string; items: string }[];
  ssrfLayers: readonly { step: string; title: string; desc: string }[];
  limits: readonly { bold: string; rest: string }[];
  privacyPoints: readonly string[];
}

export const viStructured: StructuredDict = {
  features: [
    {
      number: '01',
      eyebrow: 'Mã hóa đường truyền · 25 điểm',
      title: 'HTTPS, chứng chỉ TLS & HSTS',
      description:
        'Kiểm tra website có dùng HTTPS với chứng chỉ hợp lệ, tự động chuyển hướng từ cổng 80 sang HTTPS và bật Strict-Transport-Security (max-age ≥ 6 tháng, includeSubDomains) để chống hạ cấp kết nối.',
      snippet:
        'Strict-Transport-Security: max-age=31536000; includeSubDomains\nHTTP/1.1 301 Moved Permanently → https://example.com/',
      badges: ['TLS hợp lệ', 'HTTP → HTTPS', 'HSTS ≥ 6 tháng', 'includeSubDomains'],
    },
    {
      number: '02',
      eyebrow: 'Phòng thủ trình duyệt · 35 điểm',
      title: 'Header bảo mật cốt lõi',
      description:
        'Phân tích Content-Security-Policy (phát hiện unsafe-inline, unsafe-eval, ký tự *), chống Clickjacking (X-Frame-Options / frame-ancestors), nosniff, Referrer-Policy, Permissions-Policy và COOP.',
      snippet:
        "Content-Security-Policy: default-src 'self'; script-src 'self'\nX-Content-Type-Options: nosniff\nX-Frame-Options: DENY",
      badges: ['CSP chặt chẽ', 'Clickjacking', 'nosniff', 'Referrer', 'Permissions', 'COOP'],
    },
    {
      number: '03',
      eyebrow: 'Bảo vệ phiên đăng nhập · 15 điểm',
      title: 'Thuộc tính Cookie an toàn',
      description:
        'Đánh giá tỷ lệ cookie có cờ Secure, SameSite hợp lệ và cờ HttpOnly trên các cookie phiên/đăng nhập (session, token, jwt…). Giá trị cookie bị loại bỏ ngay lập tức, không bao giờ lưu trữ.',
      snippet: 'Set-Cookie: sid=<ẩn>; Path=/; Secure; HttpOnly; SameSite=Lax',
      badges: ['Secure', 'HttpOnly (phiên)', 'SameSite=Lax/Strict', 'Không lưu giá trị'],
    },
    {
      number: '04',
      eyebrow: 'Tài nguyên tải về · 15 điểm',
      title: 'Mixed content & script bên thứ ba',
      description:
        'Mở trang bằng Chromium thật để bắt toàn bộ tài nguyên thực tế được tải: phát hiện ảnh/script HTTP trên trang HTTPS, đếm số tên miền script bên thứ ba và gợi ý Subresource Integrity (SRI).',
      snippet:
        '<script src="https://cdn.example.net/app.js"\n        integrity="sha384-..." crossorigin="anonymous"></script>',
      badges: ['Phát hiện mixed content', 'Kiểm soát bên thứ ba', 'Gợi ý SRI'],
    },
    {
      number: '05',
      eyebrow: 'Giảm bề mặt trinh sát · 10 điểm',
      title: 'Lộ thông tin máy chủ',
      description:
        'Cảnh báo khi header Server để lộ số phiên bản cụ thể (ví dụ Apache/2.4.1, nginx/1.18.0) hoặc các header X-Powered-By, X-AspNet-Version, X-Generator tiết lộ công nghệ phía sau.',
      snippet: '# Nginx\nserver_tokens off;\nproxy_hide_header X-Powered-By;',
      badges: ['Ẩn phiên bản Server', 'Gỡ X-Powered-By', 'Gỡ X-Generator'],
    },
  ],
  faqs: [
    {
      q: 'Quét website bằng WebSec Check có hợp pháp và an toàn không?',
      a: 'Có. WebSec Check chỉ mở đúng 1 trang web bằng trình duyệt như người dùng thông thường (kiểm tra thụ động). Công cụ không gửi payload tấn công, không fuzzing, không quét cổng và không dò tìm đường dẫn ẩn.',
    },
    {
      q: 'Công cụ có lưu lại dữ liệu trang web hay địa chỉ IP của tôi không?',
      a: 'Không. WebSec Check không có cơ sở dữ liệu và không gắn analytics. IP khách truy cập bị ẩn khỏi log máy chủ; giá trị cookie không bao giờ được lưu; kết quả quét chỉ lưu tạm trong RAM tối đa 24 giờ để chia sẻ liên kết /r/:id.',
    },
    {
      q: 'Vì sao website của tôi hoạt động bình thường nhưng bị điểm thấp?',
      a: 'Các header bảo mật như CSP, HSTS, X-Content-Type-Options hay thuộc tính cookie thường không được bật mặc định trên máy chủ web. Mỗi hạng mục chưa đạt đều đi kèm giải thích dễ hiểu và đoạn cấu hình sao chép ngay cho Nginx, Apache và Express.',
    },
    {
      q: 'Đạt hạng A có nghĩa là website hoàn toàn miễn nhiễm với tấn công không?',
      a: 'Không. Hạng A cho thấy lớp cấu hình bảo mật HTTP/TLS phía trình duyệt đã rất tốt, nhưng không thay thế việc rà soát lỗ hổng logic, SQL Injection hay kiểm thử xâm nhập (pentest) toàn diện.',
    },
    {
      q: 'Có giới hạn số lượt quét không?',
      a: 'Để đảm bảo tài nguyên công bằng cho mọi người, mỗi địa chỉ IP được quét tối đa 5 lượt/phút và 30 lượt/ngày. Nếu quét lại cùng một URL trong vòng 10 phút, hệ thống trả về ngay kết quả đã lưu đệm.',
    },
  ],
  toc: [
    { id: 'methodology', label: 'Phương pháp đánh giá' },
    { id: 'scoring', label: 'Bảng điểm (100 điểm)' },
    { id: 'ssrf', label: 'Phòng thủ SSRF 4 lớp' },
    { id: 'sandbox', label: 'Sandbox Chromium' },
    { id: 'limits', label: 'Giới hạn & Không làm' },
    { id: 'privacy', label: 'Quyền riêng tư' },
    { id: 'fingerprint', label: 'Phương pháp dấu vân tay' },
    { id: 'contact', label: 'Tác giả & Liên hệ' },
  ],
  scoringRows: [
    {
      group: 'HTTPS',
      points: '25 điểm',
      items:
        'HTTPS + chứng chỉ TLS hợp lệ (10), chuyển hướng HTTP→HTTPS (5), HSTS max-age ≥ 6 tháng (7; ngắn hơn nửa điểm), HSTS includeSubDomains (3).',
    },
    {
      group: 'Header bảo mật',
      points: '35 điểm',
      items:
        'Content-Security-Policy (12; trừ điểm nếu unsafe-inline không nonce/hash, * hoặc unsafe-eval), chống Clickjacking XFO/frame-ancestors (7), X-Content-Type-Options: nosniff (5), Referrer-Policy (4), Permissions-Policy (4), COOP (3).',
    },
    {
      group: 'Cookie',
      points: '15 điểm',
      items:
        'Cờ Secure (6), cờ HttpOnly cho cookie phiên/đăng nhập (5), thuộc tính SameSite hợp lệ (4). Trang không đặt cookie → đủ điểm.',
    },
    {
      group: 'Nội dung',
      points: '15 điểm',
      items:
        'Không có mixed content trên trang HTTPS (10), số tên miền script bên thứ ba ≤ 3 (5; 4–8 được 3; >8 được 0). Thiếu SRI và lỗi console là thông tin (0 điểm).',
    },
    {
      group: 'Lộ thông tin',
      points: '10 điểm',
      items:
        'Header Server không lộ số phiên bản (5), không để lộ X-Powered-By / X-AspNet-Version / X-Generator (5).',
    },
  ],
  ssrfLayers: [
    {
      step: 'Lớp 1',
      title: 'Chính sách URL & IP thuần',
      desc: 'Chuẩn hóa WHATWG URL, chỉ cho phép http/https và cổng 80/443, mở gói ::ffff:127.0.0.1, chỉ chấp nhận IP unicast công khai, chặn localhost/*.local/*.internal và 169.254.169.254.',
    },
    {
      step: 'Lớp 2',
      title: 'Xác thực toàn bộ bản ghi DNS',
      desc: 'Phân giải tất cả địa chỉ IP của tên miền; nếu bất kỳ địa chỉ nào không phải IP công khai thì từ chối ngay trước khi xếp hàng.',
    },
    {
      step: 'Lớp 3',
      title: 'Egress Proxy cô lập (chống DNS rebinding)',
      desc: 'Mọi lưu lượng Chromium (kể cả redirect, ảnh, fetch, WebSocket) đi qua proxy cục bộ; proxy phân giải DNS đúng 1 lần và mở TCP trực tiếp tới IP đã kiểm duyệt. Giới hạn 150 kết nối / 15 MB.',
    },
    {
      step: 'Lớp 4',
      title: 'Hạ tầng EC2 cô lập',
      desc: 'EC2 tách riêng không gắn IAM Role, bắt buộc IMDSv2 với hop limit = 1, container non-root, read-only filesystem và cap_drop: [ALL].',
    },
  ],
  limits: [
    {
      bold: 'Chỉ kiểm tra thụ động:',
      rest: ' Không tiêm payload, không fuzzing, không quét cổng, không dò tìm đường dẫn ẩn, không thử đăng nhập.',
    },
    {
      bold: 'Chỉ tải đúng 1 trang:',
      rest: ' Không thu thập (crawl) toàn bộ website (ngoài 1 yêu cầu kiểm tra chuyển hướng HTTP→HTTPS).',
    },
    {
      bold: 'Điểm A không thay thế pentest:',
      rest: ' Công cụ chỉ đánh giá cấu hình bảo mật HTTP/TLS phía trình duyệt, không rà soát lỗ hổng nghiệp vụ hay mã nguồn máy chủ.',
    },
    {
      bold: 'Chưa kiểm tra DNS leak:',
      rest: ' Trên trang /privacy hiện chưa bao gồm kiểm tra rò rỉ DNS (hướng phát triển tương lai).',
    },
  ],
  privacyPoints: [
    'Không tài khoản, không cơ sở dữ liệu, không analytics hay cookie theo dõi.',
    'IP người truy cập bị ẩn khỏi log ứng dụng và tắt hoàn toàn access log cho /api/ip.',
    'Không lưu hay hiển thị giá trị cookie hoặc nội dung HTML của trang được quét.',
    'Kết quả quét chỉ lưu tạm trong RAM tối đa 24 giờ cho liên kết chia sẻ /r/:id.',
  ],
};
