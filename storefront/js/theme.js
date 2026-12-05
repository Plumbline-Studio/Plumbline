/* Dark or light look (Kyle, Dec 5). Dark is the default.
   Loaded in <head> before the page draws, so the chosen look shows with no flash.
   ?t=light or ?t=dark previews a look without saving it. */
(function () {
  var root = document.documentElement, saved = null, asked = null;
  try { asked = new URLSearchParams(location.search).get('t'); saved = localStorage.getItem('pl-theme'); } catch (e) {}
  var t = asked || saved;
  if (t === 'light' || t === 'dark') root.setAttribute('data-theme', t);
  // Quiet Mode (Kyle, Dec 5): a plain background and no bending glass. ?q=1 or ?q=0 previews it.
  var q = null;
  try { q = new URLSearchParams(location.search).get('q') || localStorage.getItem('pl-quiet'); } catch (e) {}
  if (q === '1') root.setAttribute('data-quiet', '');
  try {
    if (matchMedia('(prefers-reduced-transparency: reduce)').matches || matchMedia('(prefers-contrast: more)').matches) root.setAttribute('data-solid', '');
  } catch (e) {}

  function current() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }
  function sync() {
    var cur = current();
    var btns = document.querySelectorAll('.mode button[data-t]');
    for (var i = 0; i < btns.length; i++) btns[i].setAttribute('aria-pressed', btns[i].getAttribute('data-t') === cur ? 'true' : 'false');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', cur === 'light' ? '#f2e8ed' : '#1d1325');
  }
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('.mode button[data-t]') : null;
    if (!b) return;
    var t = b.getAttribute('data-t');
    root.setAttribute('data-theme', t);
    try { localStorage.setItem('pl-theme', t); } catch (err) {}
    sync();
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sync); else sync();
})();
