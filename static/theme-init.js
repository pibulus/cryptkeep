// Prevent theme flash — applies the saved theme before first paint.
//
// Lives in static/ rather than inline in app.html because the CSP dropped
// 'unsafe-inline' from script-src on 2026-07-31. SvelteKit's kit.csp hashes
// its OWN hydration bootstrap, but nothing in app.html: the template is
// substituted after the CSP header is computed, so an inline block there is
// simply never seen and gets blocked. Served from the same origin, 'self'
// covers it — and unlike a hand-maintained hash, this can't rot when edited.
(function () {
  try {
    var t = localStorage.getItem("cryptkeep-theme");
    if (t) document.documentElement.setAttribute("data-theme", t);
  } catch (e) {
    /* private mode blocks localStorage — the hardcoded data-theme stands */
  }
})();
