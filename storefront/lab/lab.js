/* Plumbline Studio · Optical Calm material lab (Kyle, Dec 5).
   Draws the still background, then gives each glass panel its own optics:
   - a lens map made for that panel's exact size and corners (a rounded, convex rim
     bending light by Snell's law, flat in the middle),
   - a light split into colours on the far edges only (bottom and right),
   - a shine on the rim that faces the light (top left), and a faint one opposite.
   The panel shows a copy of the background through its own lens, so the bend works in
   Chrome, Safari and Firefox, and the words on top are never bent.
   Nothing animates. Work happens on load, on resize, and when a setting changes. */
(function () {
  var root = document.documentElement;
  var svgNS = 'http://www.w3.org/2000/svg';
  var defs = document.querySelector('.lenses defs');
  var ground = document.querySelector('.ground');
  var G = { url: '', w: 0, h: 0 };
  var fixed = [];

  var MATS = {
    optical: { bezel: 20, refract: 15, chroma: 3.2, blur: 1.4, ior: 1.5, spec: .95, back: .35 },
    satin:   { bezel: 30, refract: 11, chroma: 0,   blur: 9,   ior: 1.45, spec: .55, back: .22 }
  };

  /* ---------- settings ---------- */
  function quiet() { return root.hasAttribute('data-quiet') || root.hasAttribute('data-solid'); }
  function light() { return root.getAttribute('data-theme') === 'light'; }
  function sync() {
    each('[data-t]', function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-t') === (light() ? 'light' : 'dark') ? 'true' : 'false'); });
    each('[data-quiet]', function (b) { b.setAttribute('aria-pressed', root.hasAttribute('data-quiet') ? 'true' : 'false'); });
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', light() ? '#f3eeeb' : '#120c15');
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-t]');
    var q = e.target.closest && e.target.closest('[data-quiet]');
    if (t) { root.setAttribute('data-theme', t.getAttribute('data-t')); store('pl-theme', t.getAttribute('data-t')); }
    else if (q) { if (root.hasAttribute('data-quiet')) root.removeAttribute('data-quiet'); else root.setAttribute('data-quiet', ''); store('pl-quiet', root.hasAttribute('data-quiet') ? '1' : '0'); }
    else return;
    sync(); build();
  });
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function each(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }

  /* ---------- the ground: large, still, curved surfaces ---------- */
  function ribbon(W, x0, y0, c1x, c1y, c2x, c2y, x1, y1, ox, oy, mirror) {
    function X(x) { return mirror ? W - x : x; }
    var a = 'M' + X(x0) + ' ' + y0 + ' C' + X(c1x) + ' ' + c1y + ' ' + X(c2x) + ' ' + c2y + ' ' + X(x1) + ' ' + y1;
    var b = 'L' + X(x1 + ox) + ' ' + (y1 + oy) + ' C' + X(c2x + ox) + ' ' + (c2y + oy) + ' ' + X(c1x + ox) + ' ' + (c1y + oy) + ' ' + X(x0 + ox) + ' ' + (y0 + oy) + 'Z';
    var mx = X((c1x + c2x) / 2), my = (c1y + c2y) / 2;
    return { fill: a + ' ' + b, edge: a, gx1: mx, gy1: my, gx2: X((c1x + c2x) / 2 + ox), gy2: my + oy, ex1: X(x0), ex2: X(x1) };
  }
  function groundSVG(W, H, lt) {
    var P = lt
      ? { top: '#f6f2ef', bot: '#efe7e9', lit: '#fefcfa', mid: '#f1eaee', dark: '#ddd0dd', edge: '#d3b276', edgeOp: .75, gloss: '#ffffff', glossOp: .9, far: '#e8dfe6' }
      : { top: '#140d18', bot: '#100a12', lit: '#4a2a52', mid: '#2c1834', dark: '#160d1a', edge: '#e6c891', edgeOp: .6, gloss: '#f6e7c8', glossOp: .18, far: '#1d1222' };
    var S = Math.max(1000, Math.round(innerHeight * 1.2)), out = [], gr = [], n = 0;
    for (var y0 = 0, k = 0; y0 < H + S * .2; y0 += S, k++) {
      var mirror = lt ? (k % 2 === 0) : (k % 2 === 1);
      // a broad surface and a narrower fold beside it: one arch per scene, alternating sides
      var A = lt
        ? ribbon(W, W * .55, y0 - S * .18, W * .78, y0 + S * .05, W * .9, y0 + S * .36, W * 1.1, y0 + S * .5, W * .2, -S * .2, mirror)
        : ribbon(W, W * .64, y0 - S * .2, W * .74, y0 + S * .2, W * .88, y0 + S * .44, W * 1.1, y0 + S * .6, W * .18, -S * .1, mirror);
      var B = lt
        ? ribbon(W, W * .74, y0 - S * .2, W * .88, y0, W * .96, y0 + S * .22, W * 1.12, y0 + S * .3, W * .14, -S * .12, mirror)
        : ribbon(W, W * .8, y0 - S * .2, W * .86, y0 + S * .08, W * .95, y0 + S * .3, W * 1.12, y0 + S * .38, W * .14, -S * .08, mirror);
      [[A, 1], [B, .8]].forEach(function (pair) {
        var r = pair[0], id = 'g' + (n++);
        gr.push('<linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="' + r.gx1 + '" y1="' + r.gy1 + '" x2="' + r.gx2 + '" y2="' + r.gy2 + '">' +
          '<stop offset="0" stop-color="' + P.lit + '"/><stop offset=".28" stop-color="' + P.mid + '"/><stop offset="1" stop-color="' + P.dark + '"/></linearGradient>' +
          '<linearGradient id="' + id + 'e" gradientUnits="userSpaceOnUse" x1="' + r.ex1 + '" y1="0" x2="' + r.ex2 + '" y2="0">' +
          '<stop offset="0" stop-color="' + P.edge + '" stop-opacity="0"/><stop offset=".45" stop-color="' + P.edge + '" stop-opacity="' + P.edgeOp + '"/><stop offset="1" stop-color="' + P.edge + '" stop-opacity=".1"/></linearGradient>');
        out.push('<path d="' + r.fill + '" fill="url(#' + id + ')" opacity="' + pair[1] + '"/>' +
          '<path d="' + r.edge + '" fill="none" stroke="' + P.gloss + '" stroke-opacity="' + P.glossOp + '" stroke-width="7"/>' +
          '<path d="' + r.edge + '" fill="none" stroke="url(#' + id + 'e)" stroke-width="1.4"/>');
      });
    }
    return '<svg xmlns="' + svgNS + '" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' +
      '<defs><linearGradient id="bg" x2="0" y2="1"><stop offset="0" stop-color="' + P.top + '"/><stop offset="1" stop-color="' + P.bot + '"/></linearGradient>' + gr.join('') + '</defs>' +
      '<rect width="100%" height="100%" fill="url(#bg)"/>' + out.join('') + '</svg>';
  }
  function paintGround() {
    ground.style.height = '0px';
    var W = root.clientWidth, H = Math.max(document.body.scrollHeight, innerHeight);
    G.w = W; G.h = H;
    G.url = 'url("data:image/svg+xml,' + encodeURIComponent(groundSVG(W, H, light())) + '")';
    ground.style.height = H + 'px';
    ground.style.backgroundImage = quiet() ? 'none' : G.url;
    ground.style.backgroundSize = W + 'px ' + H + 'px';
  }

  /* ---------- the glass ---------- */
  function sdRound(x, y, W, H, r) { // signed distance to a rounded rectangle, negative inside
    var qx = Math.abs(x - W / 2) - (W / 2 - r), qy = Math.abs(y - H / 2) - (H / 2 - r);
    var ox = Math.max(qx, 0), oy = Math.max(qy, 0);
    return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r;
  }
  function profile(x) { return Math.pow(1 - Math.pow(1 - x, 4), .25); } // convex, flat on top
  function slope(x) { var e = 1e-3; return (profile(Math.min(1, x + e)) - profile(Math.max(0, x - e))) / (2 * e); }

  function maps(W, H, m, r, o, k) {
    // W,H: panel size; m: margin round it; r: corner radius; o: optics; k: drawing scale
    var Wm = W + 2 * m, Hm = H + 2 * m, cw = Math.max(2, Math.round(Wm * k)), ch = Math.max(2, Math.round(Hm * k));
    var b = Math.min(o.bezel, Math.min(W, H) / 2 - 1), T = b * .9;
    var disp = new Float32Array(cw * ch * 2), chro = new Float32Array(cw * ch), spec = new Float32Array(cw * ch);
    var maxD = 0;
    var Lx = -.6, Ly = -.8;               // light from the top left
    for (var j = 0; j < ch; j++) for (var i = 0; i < cw; i++) {
      var x = (i + .5) / k - m, y = (j + .5) / k - m, idx = j * cw + i;
      var sd = sdRound(x, y, W, H, r), d = -sd;
      if (d <= 0 || d >= b) continue;
      var e = .5, nx = sdRound(x + e, y, W, H, r) - sdRound(x - e, y, W, H, r), ny = sdRound(x, y + e, W, H, r) - sdRound(x, y - e, W, H, r);
      var nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;   // points outward
      var t = d / b;
      var th = Math.atan(slope(t) * T / b);                  // tilt of the surface here
      var dl = th - Math.asin(Math.sin(th) / o.ior);         // how far the light turns (Snell)
      var mag = Math.tan(dl) * (T * profile(t) + 2);
      disp[idx * 2] = -nx * mag; disp[idx * 2 + 1] = -ny * mag; // look further in, through the rim
      if (mag > maxD) maxD = mag;
      var far = Math.max(0, nx * .7071 + ny * .7071);         // bottom and right edges only
      chro[idx] = far * mag;
      var face = Math.max(0, -(nx * Lx + ny * Ly)), back = Math.max(0, nx * Lx + ny * Ly);
      spec[idx] = o.spec * Math.pow(face, 2.5) * Math.exp(-t * 5) + o.back * Math.pow(back, 4) * Math.exp(-t * 9);
    }
    var minS = Math.min(Wm, Hm), sAttr = maxD ? 2.2 * o.refract / minS : 0, cAttr = 2.2 * Math.max(o.chroma, .01) / minS;
    var c1 = document.createElement('canvas'); c1.width = cw; c1.height = ch;
    var c2 = document.createElement('canvas'); c2.width = cw; c2.height = ch;
    var g1 = c1.getContext('2d'), g2 = c2.getContext('2d'), d1 = g1.createImageData(cw, ch), d2 = g2.createImageData(cw, ch);
    for (var p = 0; p < cw * ch; p++) {
      var dx = maxD ? disp[p * 2] / maxD * o.refract : 0, dy = maxD ? disp[p * 2 + 1] / maxD * o.refract : 0;
      d1.data[p * 4] = 128 + Math.round(255 * dx / (sAttr * Wm || 1));
      d1.data[p * 4 + 1] = 128 + Math.round(255 * dy / (sAttr * Hm || 1));
      d1.data[p * 4 + 2] = 128; d1.data[p * 4 + 3] = 255;
      var cv = maxD ? chro[p] / maxD * o.chroma : 0, nxp = maxD ? disp[p * 2] / (Math.hypot(disp[p * 2], disp[p * 2 + 1]) || 1) : 0, nyp = maxD ? disp[p * 2 + 1] / (Math.hypot(disp[p * 2], disp[p * 2 + 1]) || 1) : 0;
      d2.data[p * 4] = 128 + Math.round(255 * cv * nxp / (cAttr * Wm));
      d2.data[p * 4 + 1] = 128 + Math.round(255 * cv * nyp / (cAttr * Hm));
      d2.data[p * 4 + 2] = 128; d2.data[p * 4 + 3] = 255;
    }
    g1.putImageData(d1, 0, 0); g2.putImageData(d2, 0, 0);
    // the shine, drawn at the panel's own size (no margin)
    var c3 = document.createElement('canvas'), sw = Math.max(2, Math.round(W * k)), shh = Math.max(2, Math.round(H * k)), mk = Math.round(m * k);
    c3.width = sw; c3.height = shh;
    var g3 = c3.getContext('2d'), d3 = g3.createImageData(sw, shh);
    var sc = getComputedStyle(root).getPropertyValue('--spec').split(',').map(Number);
    for (var jj = 0; jj < shh; jj++) for (var ii = 0; ii < sw; ii++) {
      var si = Math.min(ch - 1, jj + mk) * cw + Math.min(cw - 1, ii + mk), a = Math.min(1, spec[si]);
      var q = (jj * sw + ii) * 4; d3.data[q] = sc[0]; d3.data[q + 1] = sc[1]; d3.data[q + 2] = sc[2]; d3.data[q + 3] = Math.round(a * 255);
    }
    g3.putImageData(d3, 0, 0);
    return { map: c1.toDataURL(), cmap: c2.toDataURL(), spec: c3.toDataURL(), s: sAttr, c: o.chroma ? cAttr : 0 };
  }

  function filterEl(id, mp) {
    var f = document.createElementNS(svgNS, 'filter');
    f.setAttribute('id', id); ['x', 'y'].forEach(function (a) { f.setAttribute(a, '0'); });
    f.setAttribute('width', '1'); f.setAttribute('height', '1');
    f.setAttribute('primitiveUnits', 'objectBoundingBox'); f.setAttribute('color-interpolation-filters', 'sRGB');
    var h = '<feImage href="' + mp.map + '" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="m"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="m" scale="' + mp.s + '" xChannelSelector="R" yChannelSelector="G" result="d"/>';
    if (mp.c) h += '<feImage href="' + mp.cmap + '" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="cm"/>' +
      '<feDisplacementMap in="d" in2="cm" scale="' + mp.c + '" xChannelSelector="R" yChannelSelector="G" result="dr"/>' +
      '<feDisplacementMap in="d" in2="cm" scale="' + (-mp.c) + '" xChannelSelector="R" yChannelSelector="G" result="db"/>' +
      '<feColorMatrix in="dr" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="r"/>' +
      '<feColorMatrix in="d" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="g"/>' +
      '<feColorMatrix in="db" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="b"/>' +
      '<feComposite in="r" in2="g" operator="arithmetic" k2="1" k3="1" result="rg"/>' +
      '<feComposite in="rg" in2="b" operator="arithmetic" k2="1" k3="1"/>';
    f.innerHTML = h;
    return f;
  }

  function layer(el, cls) {
    var s = el.querySelector(':scope > .' + cls);
    if (!s) { s = document.createElement('span'); s.className = 'm-layer ' + cls; s.setAttribute('aria-hidden', 'true'); el.insertBefore(s, el.firstChild); }
    return s;
  }

  function glass(el, n) {
    var kind = el.classList.contains('optical') ? 'optical' : 'satin', o = MATS[kind];
    var nested = el.parentElement && el.parentElement.closest('.mat');
    var rc = el.getBoundingClientRect(); if (rc.width < 4 || rc.height < 4 || getComputedStyle(el).display === 'none') return;
    var W = rc.width, H = rc.height;
    var r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, Math.min(W, H) / 2);
    var m = Math.ceil(o.blur * 3) + 2, k = Math.min(1, 420 / Math.max(W + 2 * m, H + 2 * m));
    var oo = nested ? { bezel: Math.min(o.bezel, 12), refract: 0, chroma: 0, blur: o.blur, ior: o.ior, spec: o.spec * .6, back: o.back * .6 } : o;
    var mp = maps(W, H, m, r, oo, k);
    layer(el, 'm-rim'); var sp = layer(el, 'm-spec'); layer(el, 'm-tint');
    sp.style.backgroundImage = 'url(' + mp.spec + ')';
    if (!nested) {
      var lens = layer(el, 'm-lens'), bg = lens.querySelector('.m-bg');
      if (!bg) { bg = document.createElement('span'); bg.className = 'm-bg'; lens.appendChild(bg); }
      var id = 'lens-' + n;
      var old = document.getElementById(id); if (old) old.remove();
      defs.appendChild(filterEl(id, mp));
      bg.style.cssText = 'left:' + (-m) + 'px;top:' + (-m) + 'px;width:' + (W + 2 * m) + 'px;height:' + (H + 2 * m) + 'px;' +
        'background-image:' + G.url + ';background-size:' + G.w + 'px ' + G.h + 'px;' +
        'filter:url(#' + id + ') blur(' + o.blur + 'px) saturate(' + (kind === 'optical' ? 1.25 : 1.1) + ');';
      var entry = { el: el, bg: bg, m: m };
      place(entry);
      if (el.hasAttribute('data-fixed')) fixed.push(entry);
    }
    el.classList.add('lit');
  }
  function place(e) {
    var rc = e.el.getBoundingClientRect();
    e.bg.style.backgroundPosition = (-(rc.left + scrollX - e.m)) + 'px ' + (-(rc.top + scrollY - e.m)) + 'px';
  }

  var busy = false;
  function build() {
    paintGround();
    fixed = [];
    while (defs.firstChild) defs.removeChild(defs.firstChild);
    var list = document.querySelectorAll('.mat.optical, .mat.satin');
    if (quiet()) { each('.mat', function (el) { el.classList.remove('lit'); }); return; }
    for (var i = 0; i < list.length; i++) glass(list[i], i);
  }
  var tick = false;
  addEventListener('scroll', function () {
    if (tick || !fixed.length) return; tick = true;
    requestAnimationFrame(function () { tick = false; fixed.forEach(place); });
  }, { passive: true });
  var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(build, 200); });

  sync();
  build();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);
})();
