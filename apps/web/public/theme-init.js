/* global window, document */
// Synchronous theme initializer (external file to comply with strict CSP script-src 'self').
(function () {
  var theme = 'dark';
  try {
    var saved = window.localStorage.getItem('websec-theme');
    if (saved === 'light' || saved === 'dark') {
      theme = saved;
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
      theme = 'light';
    }
  } catch {
    theme = 'dark';
  }
  document.documentElement.setAttribute('data-theme', theme);
})();
