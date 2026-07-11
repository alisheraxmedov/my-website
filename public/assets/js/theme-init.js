/* Runs synchronously in <head> — sets theme before first paint (no flash),
   flags JS availability so reveal-hidden styles only apply with JS. */
(function () {
  var d = document.documentElement;
  d.classList.add('js');
  var theme = 'dark';
  try {
    var sp = new URL(window.location.href).searchParams;
    // screenshot/testing helpers (harmless in prod, only active when present)
    if (sp.has('shot')) d.classList.add('shot');
    var override = sp.get('theme');
    if (override === 'light' || override === 'dark') {
      theme = override;
    } else {
      var saved = localStorage.getItem('aa-theme');
      if (saved === 'light' || saved === 'dark') {
        theme = saved;
      } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
        theme = 'light';
      }
    }
  } catch (e) { /* default dark */ }
  d.setAttribute('data-theme', theme);
})();
