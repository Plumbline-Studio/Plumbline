/* Dark or light, and Quiet Mode (Kyle, Dec 5). Dark is the default.
   Loaded in <head> before the page draws, so the chosen look shows with no flash.
   ?t=light or ?t=dark, and ?q=1 or ?q=0, preview a look without saving it. */
(function () {
  var root = document.documentElement, asked = null, keep = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
  var kept = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  try { asked = new URLSearchParams(location.search); } catch (e) {}
  var t = (asked && asked.get('t')) || kept('pl-theme'), q = (asked && asked.get('q')) || kept('pl-quiet');
  if (t === 'light' || t === 'dark') root.setAttribute('data-theme', t);
  if (q === '1') root.setAttribute('data-quiet', '');

  function sync() {
    var cur = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark', i;
    var looks = document.querySelectorAll('.mode button[data-t]'), quiet = document.querySelectorAll('.quiet-btn');
    for (i = 0; i < looks.length; i++) looks[i].setAttribute('aria-pressed', String(looks[i].getAttribute('data-t') === cur));
    for (i = 0; i < quiet.length; i++) quiet[i].setAttribute('aria-pressed', String(root.hasAttribute('data-quiet')));
  }
  document.addEventListener('click', function (e) {
    var look = e.target.closest && e.target.closest('.mode button[data-t]'), quiet = e.target.closest && e.target.closest('.quiet-btn');
    if (look) { root.setAttribute('data-theme', look.getAttribute('data-t')); keep('pl-theme', look.getAttribute('data-t')); }
    else if (quiet) { root.toggleAttribute('data-quiet'); keep('pl-quiet', root.hasAttribute('data-quiet') ? '1' : '0'); document.dispatchEvent(new Event('plumbline:quiet')); }
    else return;
    sync();
  });
  // The booking window comes from Calendly. It is fetched at the first sign of a person (a touch, a key, a
  // moving pointer, a scroll), not while the page draws. Until it is here, the link simply opens Calendly.
  var signs = ['pointerdown', 'pointermove', 'touchstart', 'keydown', 'scroll'];
  function booking() {
    signs.forEach(function (s) { removeEventListener(s, booking); });
    if (window.Calendly || !document.querySelector('a[onclick*="Calendly"]')) return;
    var css = document.createElement('link'), js = document.createElement('script');
    css.rel = 'stylesheet'; css.href = 'https://assets.calendly.com/assets/external/widget.css';
    js.src = 'https://assets.calendly.com/assets/external/widget.js'; js.async = true;
    document.head.appendChild(css); document.head.appendChild(js);
  }
  signs.forEach(function (s) { addEventListener(s, booking, { passive: true }); });
  // The menu on a phone closes with Escape.
  document.addEventListener('keydown', function (e) {
    var open = e.key === 'Escape' && document.querySelector('.top.open'); if (!open) return;
    open.classList.remove('open'); var b = open.querySelector('.navbtn'); b.setAttribute('aria-expanded', 'false'); b.focus();
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sync); else sync();
})();
