import type { StructuredDict, Translations } from './vi';

export const en: Translations = {
  // Navigation & Footer
  'nav.skip': 'Skip to main content',
  'nav.mainAria': 'Main navigation',
  'nav.mobileAria': 'Mobile navigation',
  'nav.scan': 'Website Scan',
  'nav.privacy': 'Browser Privacy',
  'nav.fingerprint': 'Browser Fingerprint',
  'nav.about': 'Methodology',
  'nav.scanNow': 'Scan now',
  'nav.githubAria': 'Source code on GitHub',
  'nav.themeToLight': 'Switch to light theme',
  'nav.themeToDark': 'Switch to dark theme',
  'nav.langAria': 'Switch language',
  'nav.menuOpen': 'Open navigation menu',
  'nav.menuClose': 'Close navigation menu',

  'footer.desc':
    'Open-source passive website security scanner (A–F) and browser privacy checker — fast, transparent, and built for everyone.',
  'footer.privacyPill': 'No IP logging, no page content stored',
  'footer.toolsHeading': 'Tools',
  'footer.docsHeading': 'Docs & Source',
  'footer.methodology': 'Scoring methodology',
  'footer.security': 'Security policy (SECURITY)',
  'footer.github': 'GitHub Repository',
  'footer.copyright': '© 2026 Bàn Hữu Sự · MIT License',
  'footer.geoip': 'IP Geolocation:',

  // Common / Badges / Toasts
  'common.copy': 'Copy',
  'common.copied': 'Copied',
  'common.copiedToast': 'Copied to clipboard',
  'common.copiedLinkToast': 'Shareable link copied',
  'common.copiedIpToast': 'IP address copied',
  'common.downloadedJsonToast': 'Downloaded JSON report',
  'common.cachedRescanToast': 'Recently scanned — showing cached result',
  'common.rescanFailedToast': 'Could not start a new scan right now.',
  'common.unknown': 'Unknown',
  'common.backHome': 'Back to home',
  'common.scanAnother': 'Scan another site',
  'common.backToTop': 'Back to top',

  'seo.home.title': 'WebSec Check — Website Security Scanner & Browser Privacy',
  'seo.home.desc':
    'Passively inspect HTTPS, security headers, cookies, and mixed content in a real browser — get an A–F grade with server fixes.',
  'seo.privacy.title': 'Browser Privacy Check — WebSec Check',
  'seo.privacy.desc':
    'Inspect your public IP, ISP/ASN, WebRTC leaks (VPN/proxy), and timezone consistency directly in your browser.',
  'seo.fingerprint.title': 'Browser Fingerprint Report — WebSec Check',
  'seo.fingerprint.desc':
    'See what websites can learn about your browser without permission (Canvas, WebGL, Audio, fonts, consistency) — 100% client-side.',
  'seo.about.title': 'Methodology & Security — WebSec Check',
  'seo.about.desc':
    '100-point scoring methodology, 4-layer SSRF defense, Chromium sandbox, and zero data retention guarantees.',
  'seo.result.title': 'Security Scan Report — WebSec Check',
  'seo.result.desc':
    'Detailed A–F website security report with copy-paste fixes for Nginx, Apache, and Express.',
  'seo.notFound.title': 'Page Not Found — WebSec Check',
  'seo.notFound.desc': 'The URL you visited does not exist or the scan report has expired.',

  'grade.A': 'Excellent',
  'grade.B': 'Good',
  'grade.C': 'Fair',
  'grade.D': 'Weak',
  'grade.F': 'Needs urgent attention',
  'grade.aria': 'Grade {grade}, {score} out of 100 points',

  'group.https': 'HTTPS',
  'group.headers': 'Security Headers',
  'group.cookies': 'Cookies',
  'group.content': 'Content',
  'group.disclosure': 'Info Disclosure',
  'group.scoreAria': '{label} group score',

  'status.pass': 'Pass',
  'status.warn': 'Warning',
  'status.fail': 'Fail',
  'status.info': 'Info',

  'severity.high': 'High',
  'severity.medium': 'Medium',
  'severity.low': 'Low',
  'severity.info': 'Info',

  // URL hints & API error codes
  'url.empty': 'Please enter a website URL to scan.',
  'url.tooLong': 'URL is too long (maximum 2048 characters).',
  'url.schemeOnly': 'Only http:// and https:// URLs are supported.',
  'url.noSpaces': 'URL must not contain spaces.',
  'url.missingHost': 'Missing domain name in URL.',
  'url.invalidFormat': 'Invalid URL format (for example: example.com or https://example.com).',

  'err.INVALID_URL': 'The URL is invalid. Please check and try again.',
  'err.URL_NOT_ALLOWED': 'This target is not allowed (private network, blocked port, or reserved host).',
  'err.RATE_LIMITED': 'Too many requests. Please wait a moment before trying again.',
  'err.QUEUE_FULL': 'The scan queue is currently full. Please retry in a few seconds.',
  'err.SHUTTING_DOWN': 'The service is restarting for maintenance. Please try again shortly.',
  'err.NOT_FOUND': 'Scan result not found or it has expired.',
  'err.SCAN_TIMEOUT': 'Timed out while loading the page. The target site responded too slowly.',
  'err.DNS_ERROR': 'Could not resolve the domain name (DNS lookup failed).',
  'err.BLOCKED_BY_POLICY':
    'The request (or redirect target) was blocked by the internal network safety policy.',
  'err.LIMIT_EXCEEDED': 'The page exceeded the per-scan limit (150 connections or 15 MB).',
  'err.NAVIGATION_FAILED': 'Could not load the page. Check the address or try again later.',
  'err.SCAN_FAILED': 'Could not complete the scan. Please try again later.',
  'err.PAYLOAD_TOO_LARGE': 'Request payload is too large.',
  'err.INVALID_JSON': 'Request body is not valid JSON.',
  'err.INTERNAL_ERROR': 'An unexpected server error occurred. Please try again later.',
  'err.REQUEST_FAILED': 'Could not reach the server. Please try again later.',

  // Home page
  'home.eyebrow': 'Free · No sign-up required',
  'home.h1Start': 'How secure is ',
  'home.h1Highlight': 'your website?',
  'home.subtitle':
    'Enter any URL to inspect HTTPS, security headers, cookies, and mixed content in a real browser — get an A–F grade with copy-paste server fixes in seconds.',
  'home.urlLabel': 'Website URL',
  'home.retryIn': 'Retry in {sec}s',
  'home.retrySuffix': ' (Retry in {sec}s)',
  'home.tryQuick': 'Try an example:',
  'home.linkPrivacy': 'Check my browser privacy',
  'home.linkScoring': 'See how scoring works',
  'home.mockBadge': 'Sample report',
  'home.mockWarn': 'Missing Permissions-Policy header',
  'home.trust1': 'Real browser (Playwright)',
  'home.trust2': '4-layer SSRF defense',
  'home.trust3': 'Zero data retention',
  'home.trust4': 'Results in ~10s',
  'home.featuresEyebrow': '5 categories · 100 points',
  'home.featuresTitle': 'Everything inspected in a single passive scan',
  'home.featuresSubtitle':
    'Collected passively in a real Chromium browser — highlighting what is missing and how to fix it on your server.',
  'home.snippetHeader': 'Recommended config snippet',
  'home.teaserBadge': 'Tool #2 · Runs locally in your browser',
  'home.teaserTitle': 'Is your VPN leaking your real IP via WebRTC?',
  'home.teaserBody':
    'Inspect your public IP, ISP/ASN, WebRTC ICE/STUN candidates, mDNS local IP masking, and timezone consistency against your IP country. WebRTC checks run entirely in your browser and are never sent to our server.',
  'home.teaserCta': 'Check browser privacy',
  'home.fpTeaserBadge': 'Tool #3 · Runs 100% locally in your browser',
  'home.fpTeaserTitle': 'What does your browser fingerprint reveal to websites?',
  'home.fpTeaserBody':
    'Inspect Canvas, WebGL, Audio, installed fonts, cross-signal consistency, and automation signals that any site can read without permission — computed strictly on your device.',
  'home.fpTeaserCta': 'Inspect browser fingerprint',
  'home.secEyebrow': 'Transparent architecture',
  'home.secTitle': 'Security of WebSec Check itself',
  'home.secSubtitle':
    'WebSec Check scores Grade A (100/100) on its own scanner and is built with defense in depth.',
  'home.sec1Title': '4-Layer SSRF Defense',
  'home.sec1Body':
    'Strict URL/IP allowlist, full DNS validation, an egress proxy connecting directly to validated public IPs (defeating DNS rebinding), and an isolated EC2 host with IMDSv2 hop limit 1.',
  'home.sec2Title': 'Chromium OS Sandbox',
  'home.sec2Body':
    'Every scan runs in an isolated BrowserContext with Chromium’s OS sandbox enabled (AppArmor + seccomp), a read-only container filesystem, and cap_drop: [ALL].',
  'home.sec3Title': 'No Sensitive Data Stored',
  'home.sec3Body':
    'No database, no visitor IP logs, no cookie values stored, and no scanned page HTML retained.',
  'home.secLink': 'Read the full methodology & security design',
  'home.faqEyebrow': 'Frequently asked questions',
  'home.faqTitle': 'Quick answers before you scan',
  'home.ctaTitle': 'Scan your website now',
  'home.ctaBody':
    'Spot missing HTTP/TLS hardening in 10 seconds — get ready-to-paste snippets for Nginx, Apache, and Express.',
  'home.ctaPrimary': 'Start a free scan',
  'home.ctaSecondary': 'Check browser privacy',

  // Scan Progress
  'progress.srTitle': 'Scanning website security',
  'progress.queued': 'Waiting in queue…',
  'progress.queuedPos': 'Waiting in queue (position #{pos})…',
  'progress.running': 'Scanning website security…',
  'progress.subtitle': 'Opening the page in a real Chromium browser in read-only mode',
  'progress.step0': 'Queued',
  'progress.step0Pos': 'Queued (position #{pos})',
  'progress.step1': 'Launching browser',
  'progress.step2': 'Loading page',
  'progress.step3': 'Analyzing headers & assets',
  'progress.step4': 'Computing score',
  'progress.eta': 'Usually completes in 3–15 seconds',
  'progress.cancel': 'Cancel / Back',

  // Result Page
  'result.missingId': 'Missing scan result ID.',
  'result.pollTimeout': 'Timed out waiting for results (60s). Please reload or run a new scan.',
  'result.cannotDisplay': 'Unable to display results',
  'result.failedTitle': 'Scan could not be completed',
  'result.blockedSuffix': ' The safety policy blocked {count} request(s) to disallowed targets.',
  'result.srHeading': 'Security scan report for {url}',
  'result.finalUrl': 'Final URL',
  'result.redirectChain': 'Redirect chain:',
  'result.blockedBanner': 'Safety policy blocked {count} request(s) to internal or disallowed targets.',
  'result.rescan': 'Rescan',
  'result.downloadJson': 'Download JSON',
  'result.copyLink': 'Copy link',
  'result.groupsHeading': 'Category breakdown',
  'result.groupsAria': 'Scores by category',
  'result.findingsHeading': 'Detailed findings',
  'result.filterStatusAria': 'Filter by status',
  'result.filterGroupAria': 'Filter by category',
  'result.filterAll': 'All ({count})',
  'result.filterFail': 'Fail ({count})',
  'result.filterWarn': 'Warning ({count})',
  'result.filterPass': 'Pass ({count})',
  'result.filterInfo': 'Info ({count})',
  'result.allGroups': 'All categories',
  'result.emptyFilter': 'No findings match the current filter.',
  'result.whyHeading': 'Why it matters',
  'result.evidenceHeading': 'Observed value',
  'result.fixHeading': 'How to fix',
  'result.fixTabsAria': 'Choose server configuration',
  'result.fixTabNote': 'Note',

  // Privacy Page
  'privacy.eyebrow': 'Computed locally in your browser',
  'privacy.title': 'Browser Privacy Check',
  'privacy.subtitle':
    'See what websites can observe about your IP address, ISP, WebRTC leaks (VPN/proxy), and timezone.',
  'privacy.rerun': 'Run again',
  'privacy.running': 'Checking…',
  'privacy.verdictOk': 'No leaks detected',
  'privacy.verdictOkBody': 'No WebRTC IP leaks or timezone mismatches were detected during this check.',
  'privacy.verdictWarn': '{count} issue(s) detected',
  'privacy.issueLocalIp': 'WebRTC exposes your local network (LAN) IP address.',
  'privacy.issueSrflxLeak': 'WebRTC exposes a different public IP than HTTP (possible VPN/proxy leak).',
  'privacy.issueTimezone': 'Browser timezone does not match the IP address country.',
  'privacy.ipCardTitle': 'Public IP (HTTP)',
  'privacy.ipPrivateNotice': 'Could not determine public IP (server observed private address {ip}).',
  'privacy.copyIpAria': 'Copy IP address',
  'privacy.country': 'Country',
  'privacy.asn': 'Network (ASN / ISP)',
  'privacy.learnMore': 'Learn more',
  'privacy.ipFixBody':
    'This is the IP address every website sees over HTTP. If you are using a VPN, it should belong to your VPN exit server rather than your ISP.',
  'privacy.webrtcTitle': 'WebRTC (ICE / STUN)',
  'privacy.candidatesHeading': 'Observed ICE candidates',
  'privacy.fixLabel': 'How to fix',
  'privacy.localIpTitle': 'Local Network IP (mDNS)',
  'privacy.localIpFixBody':
    'Modern browsers mask local LAN IPs (like 192.168.x.x) with random .local (mDNS) hostnames. If a raw LAN IP is shown, update your browser or restrict WebRTC.',
  'privacy.tzTitle': 'Timezone & Language',
  'privacy.tzBrowser': 'Browser timezone:',
  'privacy.langRef': 'Browser languages (info only):',
  'privacy.tzFixBody':
    'If you connect through a VPN in another country while your OS timezone stays unchanged, sites can spot the mismatch. Match your system timezone when higher anonymity is needed.',
  'privacy.pledgeTitle': 'Privacy guarantee:',
  'privacy.pledgeBody':
    'Our server does not store your IP address in any database or log file. All WebRTC and timezone checks run strictly in your browser and are never sent to our server.',
  'privacy.webrtcFixChrome':
    'Chrome / Edge / Brave: Install the official WebRTC Network Limiter extension and disable non-proxied UDP.',
  'privacy.webrtcFixFirefox': 'Firefox: Open about:config and set media.peerconnection.enabled = false.',
  'privacy.webrtcFixVpn': 'VPN users: Enable WebRTC Leak Protection and Kill Switch in your VPN app.',
  'privacy.rtcHostBlocked': 'WebRTC is blocked or disabled — no addresses leaked via WebRTC.',
  'privacy.rtcHostExposed': 'Browser exposes local network IP(s): {ips}.',
  'privacy.rtcHostMdns': 'Browser masks local IP using mDNS (.local).',
  'privacy.rtcHostNone': 'No local host candidates observed.',
  'privacy.rtcSrflxBlocked': 'WebRTC is blocked or disabled.',
  'privacy.rtcSrflxPrivateHttp':
    'Could not determine your public HTTP IP, so WebRTC leak comparison was skipped.',
  'privacy.rtcSrflxLeak':
    'WebRTC exposed a different IP ({ips}) than the one seen over HTTP — your VPN/proxy may be leaking.',
  'privacy.rtcSrflxMatch': 'WebRTC IP ({ips}) matches your HTTP IP.',
  'privacy.rtcSrflxDiffFamily':
    'WebRTC returned an IP of a different address family ({ips}) than HTTP (IPv{family}). This is common on dual-stack IPv4/IPv6 networks and is not necessarily a VPN leak.',
  'privacy.rtcSrflxFoundNoHttp': 'Public IP discovered via STUN: {ips}.',
  'privacy.rtcSrflxNone': 'No public STUN (srflx) IP candidates observed.',
  'privacy.tzNoCountry': 'No IP country data available to compare timezones.',
  'privacy.tzNoList': 'No timezone list available for {country}.',
  'privacy.tzMatch': 'Browser timezone ({tz}) matches the IP country ({country}).',
  'privacy.tzOffsetMatch':
    'Browser timezone ({tz}) is not in the standard list, but its current UTC offset matches the IP country ({country}).',
  'privacy.tzMismatch':
    'Browser timezone ({tz}) does not match the IP country ({country}). If you are using a VPN, websites may notice this mismatch.',

  // About Page
  'about.eyebrow': 'Technical documentation & transparency',
  'about.title': 'About WebSec Check',
  'about.subtitle':
    '100-point scoring methodology, 4-layer SSRF defense architecture, Chromium sandboxing, and privacy commitments.',
  'about.tocAria': 'Table of contents',
  'about.tocHeading': 'On this page',
  'about.methodologyTitle': 'Evaluation methodology',
  'about.methodologyBody':
    'WebSec Check opens exactly one requested page in a real headless browser (Playwright Chromium) and passively inspects HTTP response headers, TLS status, redirects, cookie attributes, subresources, and <script src> tags. Every check is a pure function with unit tests covering all A–F grade boundaries.',
  'about.scoringTitle': 'Scoring table (100 points)',
  'about.scoringScale': 'Grades: A (≥ 90) · B (80–89) · C (65–79) · D (50–64) · F (< 50).',
  'about.colGroup': 'Category',
  'about.colPoints': 'Points',
  'about.colCriteria': 'Checks evaluated',
  'about.ssrfTitle': '4-Layer SSRF Defense',
  'about.ssrfIntro':
    'Every user-supplied URL passes through 4 sequential defense layers to prevent access to internal networks or cloud metadata:',
  'about.sandboxTitle': 'Chromium Sandbox in Production',
  'about.sandboxBody':
    'The scanner launches Chromium with chromiumSandbox: true (never --no-sandbox) inside a read-only container running as non-root pwuser with cap_drop: [ALL]. On Ubuntu 24.04+, a dedicated AppArmor profile (websec-chromium) and seccomp profile allow user namespaces without weakening the host sysctl.',
  'about.limitsTitle': 'Limitations & Non-Goals',
  'about.privacyTitle': 'Privacy',
  'about.contactTitle': 'Author & Contact',
  'about.contactBody': 'Built by Bàn Hữu Sự (GitHub: @dargits). Open source under the MIT License.',
  'about.contactCta': 'Start scanning a website',

  // 404 Page
  'notFound.title': 'Page not found',
  'notFound.desc': 'The URL you visited does not exist, or the scan result expired after 24 hours.',

  // Fingerprint Page
  'fp.eyebrow': 'Runs 100% locally · Never sent to our server',
  'fp.title': 'Browser Fingerprint Report',
  'fp.subtitle':
    'See what any website can learn about your browser without asking permission — estimated trackability, signal consistency, and automation indicators.',
  'fp.rerun': 'Run again',
  'fp.running': 'Collecting…',
  'fp.collectingProgress': 'Collecting signals ({done}/{total})…',
  'fp.completedAria': 'Browser fingerprint analysis complete.',
  'fp.trackabilityLabel': 'Estimated trackability',
  'fp.level.high': 'High',
  'fp.level.medium': 'Medium',
  'fp.level.low': 'Low',
  'fp.disclaimer':
    'Estimate based on measured signals only, not compared against a browser population database.',
  'fp.idLabel': 'Fingerprint ID (SHA-256, first 16 hex chars)',
  'fp.copyIdAria': 'Copy fingerprint ID',
  'fp.copiedIdToast': 'Fingerprint ID copied',
  'fp.copiedJsonToast': 'Copied full signals JSON',
  'fp.copyJson': 'Copy JSON',
  'fp.counters': '{exposed} identifying signals · {warns} consistency warnings · {auto} automation signals',
  'fp.rememberToggle': 'Remember to compare next visit',
  'fp.clearStored': 'Clear',
  'fp.clearedToast': 'Cleared stored fingerprint ID',
  'fp.compareSame':
    'Fingerprint ID matches your previous visit → websites can recognize you across visits without cookies.',
  'fp.compareDiff': 'Different from last visit → your browser may be randomizing its fingerprint.',
  'fp.compareSaved': 'Saved the current ID in this browser to compare on your next visit.',
  'fp.trackVsConsNote':
    'Consistency and trackability are two different metrics: a consistent browser (zero contradictions) can still be highly identifiable if it exposes stable canvas, WebGL, audio, fonts, and hardware signals.',
  'fp.tabTrackability': 'Trackability',
  'fp.tabConsistency': 'Consistency ({warns})',
  'fp.tabAutomation': 'Automation signals ({count})',
  'fp.tabAll': 'All parameters ({count})',
  'fp.tabsAria': 'Fingerprint report sections',
  'fp.whyLevelHeading': 'Why this estimate?',
  'fp.exposedHeading': 'Signals contributing to identifiability',
  'fp.protectionsHeading': 'Privacy protections detected',
  'fp.signalStatus.exposed': 'Exposed',
  'fp.signalStatus.protected': 'Protected / Hidden',
  'fp.signalStatus.detected': 'Detected',
  'fp.signalStatus.notDetected': 'Not detected',
  'fp.reduceToLowNote': 'To lower this to Low: Firefox resistFingerprinting, Brave, Tor Browser.',
  'fp.sig.canvas_exposed.title': 'Canvas 2D',
  'fp.sig.canvas_exposed.why':
    'Each GPU, graphics driver, and font stack renders canvas text and shapes with tiny pixel differences, producing a stable device hash.',
  'fp.sig.webgl_exposed.title': 'WebGL (GPU / Renderer)',
  'fp.sig.webgl_exposed.why':
    'Exposing the exact GPU model and supported WebGL extensions narrows down your hardware configuration.',
  'fp.sig.audio_exposed.title': 'Audio (OfflineAudioContext)',
  'fp.sig.audio_exposed.why':
    'Subtle floating-point differences in audio signal processing create a distinctive audio signature across platforms.',
  'fp.sig.fonts_many.title': 'Installed Fonts',
  'fp.sig.fonts_many.why':
    'The set of system and app fonts installed reflects your OS, locale, and software environment.',
  'fp.sig.hardware_exposed.title': 'Hardware (CPU / RAM)',
  'fp.sig.hardware_exposed.why':
    'CPU thread count and device memory combine with screen metrics to further separate browsers.',
  'fp.sig.uach_high_entropy.title': 'High-Entropy User-Agent Client Hints',
  'fp.sig.uach_high_entropy.why':
    'Reveals detailed OS version, CPU architecture, and full browser version lists.',
  'fp.rule.canvas_exposed': 'Canvas 2D output is stable across two runs (usable to distinguish browsers)',
  'fp.rule.webgl_exposed': 'WebGL exposes a specific GPU / renderer string',
  'fp.rule.audio_exposed': 'OfflineAudioContext output is stable across two runs',
  'fp.rule.fonts_many': '10 or more fonts detected from the test list',
  'fp.rule.hardware_exposed': 'Hardware hints exposed (CPU cores or device memory)',
  'fp.rule.uach_high_entropy': 'High-entropy User-Agent Client Hints available (OS version / architecture)',
  'fp.rule.canvas_audio_randomized':
    'Canvas or Audio hash changed between two runs (randomization / protection detected)',
  'fp.rule.webgl_hidden': 'WebGL renderer is hidden or returns a generic value',
  'fp.rule.fonts_minimal': 'Minimal font list detected (≤ 5 fonts)',
  'fp.rule.rfp_rounded': 'Resist-Fingerprinting style standardized values (UTC, en-US, rounded screen)',
  'fp.check.os_platform': 'OS across User-Agent, UA-CH, and navigator.platform',
  'fp.check.os_webgl': 'User-Agent OS vs WebGL renderer hints',
  'fp.check.mobile_input': 'Mobile UA vs touch points, pointer type, and screen size',
  'fp.check.timezone_ip': 'Browser timezone vs IP address country timezones',
  'fp.check.language_ip': 'Browser languages vs IP country (info only)',
  'fp.check.intl_language': 'Intl locale vs navigator.languages',
  'fp.check.intl_language.infoNote':
    'The browser UI language (Intl) can differ from your preferred content languages (navigator.languages) — this is completely normal.',
  'fp.check.webrtc_ip': 'WebRTC public IP vs HTTP IP',
  'fp.check.screen_sanity': 'Screen dimensions and devicePixelRatio sanity',
  'fp.checkStatus.pass': 'Consistent',
  'fp.checkStatus.warn': 'Mismatch',
  'fp.checkStatus.info': 'Info',
  'fp.checkStatus.unsupported': 'Unsupported',
  'fp.autoNone': 'No automation signals were detected during this check.',
  'fp.autoIntro':
    'These are factual technical signals that sites commonly observe to distinguish automated traffic — shown for transparency, never as an accusation.',
  'fp.auto.webdriver.title': 'navigator.webdriver = true',
  'fp.auto.webdriver.desc':
    'The browser reports webdriver = true, which normally appears when driven by automation tools such as Playwright or Selenium.',
  'fp.auto.headless_ua.title': 'HeadlessChrome in User-Agent',
  'fp.auto.headless_ua.desc':
    'User-Agent or Client Hints brands include "HeadlessChrome", indicating a headless browser session.',
  'fp.auto.missing_window_chrome.title': 'Chrome User-Agent without window.chrome',
  'fp.auto.missing_window_chrome.desc':
    'The browser identifies as desktop Chrome but does not expose the usual window.chrome object.',
  'fp.auto.empty_plugins_desktop.title': 'Empty navigator.plugins on desktop Chromium',
  'fp.auto.empty_plugins_desktop.desc':
    'Standard desktop Chromium typically exposes built-in PDF viewer entries; an empty list is common in headless environments.',
  'fp.auto.zero_outer_dims.title': 'outerWidth or outerHeight equals 0',
  'fp.auto.zero_outer_dims.desc':
    'The browser reports zero outer window dimensions, which frequently occurs in headless or hidden windows.',
  'fp.auto.empty_languages.title': 'navigator.languages is empty',
  'fp.auto.empty_languages.desc':
    'No preferred languages are exposed, unlike standard user-configured browsers.',
  'fp.auto.software_webgl.title': 'Software WebGL renderer (SwiftShader / llvmpipe)',
  'fp.auto.software_webgl.desc':
    'WebGL is rendered on the CPU rather than a hardware GPU, common in VMs, containers, or headless browsers.',
  'fp.group.browser': 'Browser & OS',
  'fp.group.locale': 'Locale & Timezone',
  'fp.group.screen': 'Screen & Display',
  'fp.group.hardware': 'Hardware',
  'fp.group.graphics': 'Graphics (Canvas & WebGL)',
  'fp.group.audio': 'Audio (AudioContext)',
  'fp.group.fonts': 'Fonts',
  'fp.group.privacy': 'Privacy Settings',
  'fp.group.network': 'Network (IP & WebRTC)',
  'fp.group.automation': 'Automation Signals',
  'fp.colSignal': 'Signal',
  'fp.colValue': 'Value',
  'fp.colDistinct': 'Distinctiveness',
  'fp.distinct.high': 'High',
  'fp.distinct.medium': 'Medium',
  'fp.distinct.low': 'Low',
  'fp.unsupported': 'Not supported',
  'fp.expand': 'Show more',
  'fp.collapse': 'Show less',
  'fp.hardenTitle': 'How to reduce trackability (privacy hardening)',
  'fp.harden1':
    'Use a browser with built-in anti-fingerprinting: Firefox (enable privacy.resistFingerprinting), Brave (fingerprinting shields), Safari (built-in protections), or Tor Browser for maximum privacy.',
  'fp.harden2':
    'Install an open-source content blocker such as uBlock Origin to block third-party fingerprinting scripts.',
  'fp.harden3': 'Disable or restrict WebRTC when using a VPN to prevent leaking your real IP address.',
  'fp.harden4':
    'Keep your system timezone consistent with your real location (or VPN exit country) and keep your browser up to date.',
  'fp.crossPrivacy': 'Inspect IP, WebRTC leaks & timezone in detail on Browser Privacy',
  'privacy.crossFingerprint': 'View full Browser Fingerprint report (Canvas, WebGL, Audio, Fonts)',
  'about.fpTitle': 'Browser fingerprint methodology (/fingerprint)',
  'about.fpBody':
    'The /fingerprint page runs entirely in your browser (the only network call is GET /api/ip). It inspects permission-free signals (UA/UA-CH, locale, timezone, screen, hardware, Canvas 2D, WebGL, AudioContext, ~50 common fonts, privacy settings, and automation signals). The trackability level (High / Medium / Low) is a transparent heuristic based on exposed identifying signals minus detected protections such as Canvas/Audio randomization — it is NOT compared against a population database and NEVER claims a score for any third-party platform. Results vary by browser, extensions, and OS settings.',
};

export const enStructured: StructuredDict = {
  features: [
    {
      number: '01',
      eyebrow: 'Transport encryption · 25 pts',
      title: 'HTTPS, TLS Certificate & HSTS',
      description:
        'Checks that the site is served over HTTPS with a valid certificate, redirects plain HTTP (port 80) to HTTPS, and sets Strict-Transport-Security (max-age ≥ 6 months, includeSubDomains).',
      snippet:
        'Strict-Transport-Security: max-age=31536000; includeSubDomains\nHTTP/1.1 301 Moved Permanently → https://example.com/',
      badges: ['Valid TLS', 'HTTP → HTTPS', 'HSTS ≥ 6 months', 'includeSubDomains'],
    },
    {
      number: '02',
      eyebrow: 'Browser hardening · 35 pts',
      title: 'Core Security Headers',
      description:
        'Audits Content-Security-Policy (flagging unsafe-inline without nonce/hash, unsafe-eval, or *), clickjacking protection (X-Frame-Options / frame-ancestors), nosniff, Referrer-Policy, Permissions-Policy, and COOP.',
      snippet:
        "Content-Security-Policy: default-src 'self'; script-src 'self'\nX-Content-Type-Options: nosniff\nX-Frame-Options: DENY",
      badges: ['Strict CSP', 'Clickjacking', 'nosniff', 'Referrer', 'Permissions', 'COOP'],
    },
    {
      number: '03',
      eyebrow: 'Session protection · 15 pts',
      title: 'Secure Cookie Flags',
      description:
        'Scores the proportion of cookies with Secure, valid SameSite, and HttpOnly on session/auth-like cookies (session, token, jwt…). Cookie values are discarded immediately and never stored.',
      snippet: 'Set-Cookie: sid=<redacted>; Path=/; Secure; HttpOnly; SameSite=Lax',
      badges: ['Secure', 'HttpOnly (session)', 'SameSite=Lax/Strict', 'No values stored'],
    },
    {
      number: '04',
      eyebrow: 'Loaded assets · 15 pts',
      title: 'Mixed Content & Third-Party Scripts',
      description:
        'Loads the page in real Chromium to inspect actual subresources: detects http:// assets on HTTPS pages, counts third-party script hosts, and suggests Subresource Integrity (SRI).',
      snippet:
        '<script src="https://cdn.example.net/app.js"\n        integrity="sha384-..." crossorigin="anonymous"></script>',
      badges: ['Mixed content detection', 'Third-party scripts', 'SRI hints'],
    },
    {
      number: '05',
      eyebrow: 'Fingerprinting surface · 10 pts',
      title: 'Server Information Disclosure',
      description:
        'Flags Server headers exposing exact software versions (e.g. Apache/2.4.1, nginx/1.18.0) and headers like X-Powered-By, X-AspNet-Version, or X-Generator.',
      snippet: '# Nginx\nserver_tokens off;\nproxy_hide_header X-Powered-By;',
      badges: ['Hide Server version', 'Remove X-Powered-By', 'Remove X-Generator'],
    },
  ],
  faqs: [
    {
      q: 'Is scanning a website with WebSec Check legal and safe?',
      a: 'Yes. WebSec Check loads exactly one page in a standard browser just like any visitor (passive inspection). It never injects payloads, fuzzes inputs, scans ports, or brute-forces paths.',
    },
    {
      q: 'Do you store scanned page content or my IP address?',
      a: 'No. There is no database and no analytics. Visitor IPs are redacted from server logs, cookie values are never stored, and scan reports live in RAM only for up to 24 hours to power /r/:id links.',
    },
    {
      q: 'Why does my working website receive a low grade?',
      a: 'Security headers such as CSP, HSTS, X-Content-Type-Options, and cookie flags are rarely enabled by default on web servers. Every failing item includes a plain-language explanation and copy-paste snippets for Nginx, Apache, and Express.',
    },
    {
      q: 'Does Grade A mean my website cannot be hacked?',
      a: 'No. Grade A means your HTTP/TLS browser-side security configuration is strong, but it does not replace secure coding, dependency patching, or penetration testing.',
    },
    {
      q: 'Are there rate limits on scanning?',
      a: 'To keep the service fair for everyone, each IP is limited to 5 scans per minute and 30 scans per day. Re-scanning the same normalized URL within 10 minutes returns the cached report immediately.',
    },
  ],
  toc: [
    { id: 'methodology', label: 'Evaluation methodology' },
    { id: 'scoring', label: 'Scoring table (100 pts)' },
    { id: 'ssrf', label: '4-Layer SSRF Defense' },
    { id: 'sandbox', label: 'Chromium Sandbox' },
    { id: 'limits', label: 'Limitations & Non-Goals' },
    { id: 'privacy', label: 'Privacy' },
    { id: 'fingerprint', label: 'Fingerprint methodology' },
    { id: 'contact', label: 'Author & Contact' },
  ],
  scoringRows: [
    {
      group: 'HTTPS',
      points: '25 pts',
      items:
        'HTTPS + valid TLS certificate (10), HTTP→HTTPS redirect (5), HSTS max-age ≥ 6 months (7; half if shorter), HSTS includeSubDomains (3).',
    },
    {
      group: 'Security Headers',
      points: '35 pts',
      items:
        'Content-Security-Policy (12; deductions for unsafe-inline without nonce/hash, *, or unsafe-eval), clickjacking protection XFO/frame-ancestors (7), X-Content-Type-Options: nosniff (5), Referrer-Policy (4), Permissions-Policy (4), COOP (3).',
    },
    {
      group: 'Cookies',
      points: '15 pts',
      items:
        'Secure flag (6), HttpOnly on session/auth-like cookies (5), valid SameSite attribute (4). No cookies set → full points.',
    },
    {
      group: 'Content',
      points: '15 pts',
      items:
        'No mixed content on HTTPS pages (10), third-party script hosts ≤ 3 (5; 4–8 → 3; >8 → 0). Missing SRI and console errors are info only (0 pts).',
    },
    {
      group: 'Info Disclosure',
      points: '10 pts',
      items:
        'Server header without version number (5), no X-Powered-By / X-AspNet-Version / X-Generator headers (5).',
    },
  ],
  ssrfLayers: [
    {
      step: 'Layer 1',
      title: 'Pure URL & IP Allowlist',
      desc: 'WHATWG URL normalization, http/https and ports 80/443 only, unwraps ::ffff:127.0.0.1, allows public unicast IPs only, blocks localhost/*.local/*.internal and 169.254.169.254.',
    },
    {
      step: 'Layer 2',
      title: 'Full DNS Validation',
      desc: 'Resolves all DNS records for the hostname and rejects the target if any returned address is non-public.',
    },
    {
      step: 'Layer 3',
      title: 'In-Process Egress Proxy (Anti-DNS-Rebinding)',
      desc: 'All Chromium traffic (redirects, images, fetch, WebSockets) flows through a local proxy that resolves DNS once and opens the TCP socket directly to the validated IP. Capped at 150 connections / 15 MB.',
    },
    {
      step: 'Layer 4',
      title: 'Hardened EC2 Infrastructure',
      desc: 'Dedicated EC2 instance with no IAM role, IMDSv2 required with hop limit 1, non-root container, read-only rootfs, and cap_drop: [ALL].',
    },
  ],
  limits: [
    {
      bold: 'Passive checks only:',
      rest: ' No payload injection, fuzzing, port scanning, directory brute-forcing, or login attempts.',
    },
    {
      bold: 'Single page only:',
      rest: ' No crawling across the site (beyond one plain-HTTP redirect check).',
    },
    {
      bold: 'Grade A is not a pentest:',
      rest: ' Evaluates browser/HTTP security configuration only, not business-logic or backend code vulnerabilities.',
    },
    {
      bold: 'No DNS leak test yet:',
      rest: ' /privacy currently checks HTTP IP, WebRTC, and timezone consistency (DNS leak test is planned future work).',
    },
  ],
  privacyPoints: [
    'No user accounts, no database, no third-party analytics or tracking cookies.',
    'Visitor IPs are redacted from application logs and Nginx disables access_log on /api/ip.',
    'Cookie values and scanned HTML content are never stored or displayed.',
    'Scan reports live in RAM only for up to 24 hours to support /r/:id share links.',
  ],
};
