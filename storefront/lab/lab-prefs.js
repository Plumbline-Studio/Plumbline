/* Material lab: set the look before the page draws. Dark is the default.
   ?t=light|dark and ?q=1|0 preview without saving. Quiet Mode is remembered. */
(function () {
  var r = document.documentElement, p = null, t = null, q = null;
  try { p = new URLSearchParams(location.search); t = p.get('t') || localStorage.getItem('pl-theme'); q = p.get('q') || localStorage.getItem('pl-quiet'); } catch (e) {}
  r.setAttribute('data-theme', t === 'light' ? 'light' : 'dark');
  if (q === '1') r.setAttribute('data-quiet', '');
  try {
    if (matchMedia('(prefers-reduced-transparency: reduce)').matches || matchMedia('(prefers-contrast: more)').matches) r.setAttribute('data-solid', '');
  } catch (e) {}
})();
