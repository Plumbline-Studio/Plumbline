/* Plumbline Studio · Optical Calm material lab (Kyle, Dec 5).
   Draws the still background, then gives each glass panel its own optics:
   - a lens map made for that panel's exact size and corners (a rounded, convex rim
     bending light by Snell's law, flat in the middle),
   - a light split into colours on the far edges only (bottom and right),
   - a shine on the rim that faces the light (top left), and a faint one opposite.
   The panel shows a copy of the background through its own lens, so the bend works in
   Chrome, Safari and Firefox, and the words on top are never bent.
   Nothing animates on its own. The scene stays still; when you scroll, each glass panel
   shows the part of the scene behind it, so the glass slides over it and bends it. */
(function () {
  var root = document.documentElement;
  var svgNS = 'http://www.w3.org/2000/svg';
  var defs = document.querySelector('.lenses defs');
  var ground = document.querySelector('.ground');
  var G = { url: '', w: 0, h: 0 };
  var fixed = [];
  // phones and touch screens get the light version: only the top bar and the drop bend the scene
  function lite() { return matchMedia('(pointer: coarse), (max-width: 860px)').matches; }

  var MATS = {
    optical: { bezel: 22, refract: 18, chroma: 2.6, blur: 1.2, ior: 1.5,  spec: 1,   back: .5 },
    satin:   { bezel: 34, refract: 14, chroma: 1.6, blur: 8,   ior: 1.45, spec: .9,  back: .45 },
    drop:    { bezel: 999, refract: 34, chroma: 3,  blur: .4,  ior: 1.5,  spec: 1,   back: .7 }
  };

  /* ---------- settings ---------- */
  function quiet() { return root.hasAttribute('data-quiet') || root.hasAttribute('data-solid'); }
  function light() { return root.getAttribute('data-theme') === 'light'; }
  function sync() {
    each('[data-t]', function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-t') === (light() ? 'light' : 'dark') ? 'true' : 'false'); });
    each('[data-quiet]', function (b) { b.setAttribute('aria-pressed', root.hasAttribute('data-quiet') ? 'true' : 'false'); });
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', light() ? '#f2e8ed' : '#1d1325');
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

  /* ---------- the ground: one still scene the size of the screen ----------
     A broad satin ribbon folds across the screen from the lower left to the upper right, with a
     second fold in the lower right corner (after the reference lab Kyle had made, Dec 5).
     The fills stay dark (or light) enough that every word passes AA over any part of them;
     only the thin edge lines are bright. The scene never moves; the glass slides over it. */
  function groundSVG(W, H, lt) {
    var P = lt
      ? { bg: ['#f8f0f1', '#ece2ea', '#dccfdc'], fold: ['#d5c5d6', '#e6d9e5', '#fdf7f5', '#fff8f2', '#d8cad9'],
          under: ['#fdf7f5', '#e6d9e5', '#d5c5d6', '#d5c5d6'], edge: ['#ffffff', '#fdf7f5', '#ffffff', '#cdb9cf'], glow: '#f8f0f1' }
      : { bg: ['#2b1d34', '#1a1022', '#100b15'], fold: ['#100b15', '#4a2c58', '#6a4579', '#6a4579', '#2e1c3d'],
          under: ['#6a4579', '#4a2c58', '#100b15', '#160d20'], edge: ['#e6b5e6', '#9e6ca6', '#e6b5e6', '#5f3a70'], glow: '#2b1d34' };
    var narrow = W < 700, sx = W / 768, sy = H / 860;
    function p(d) { // scale the 768 x 860 drawing to this screen
      return d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, function (_, x, y) { return (x * sx).toFixed(1) + ' ' + (y * sy).toFixed(1); });
    }
    // on a phone the ribbon moves down and right, so the words at the top sit on quiet ground
    var main = narrow
      ? 'M-40 640 C115 700 258 640 407 560 C554 470 623 400 807 330 L807 420 C620 430 508 530 371 610 C205 700 94 740 -40 700Z'
      : 'M-40 477 C115 565 258 476 407 365 C554 255 623 175 807 110 L807 222 C620 229 508 357 371 455 C205 571 94 628 -40 561Z';
    var mainEdge = narrow ? 'M-40 640 C115 700 258 640 407 560 C554 470 623 400 807 330' : 'M-40 477 C115 565 258 476 407 365 C554 255 623 175 807 110';
    var under = narrow ? 'M-40 700 C94 740 205 700 371 610 C508 530 620 430 807 420 L807 860H-40Z' : 'M-40 561 C94 628 205 571 371 455 C508 357 620 229 807 222 L807 860H-40Z';
    function stops(a, at) { return a.map(function (c, i) { return '<stop offset="' + at[i] + '" stop-color="' + c + '"/>'; }).join(''); }
    return '<svg xmlns="' + svgNS + '" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '"><defs>' +
      '<linearGradient id="bg" x2="1" y2="1">' + stops(P.bg, [0, .65, 1]) + '</linearGradient>' +
      '<linearGradient id="fold" x1=".1" y1=".25" x2=".77" y2=".8">' + stops(P.fold, [0, .48, .74, .84, 1]) + '</linearGradient>' +
      '<linearGradient id="under" x2=".5" y2="1">' + stops(P.under, [0, .17, .7, 1]) + '</linearGradient>' +
      '<linearGradient id="edge" x2="1" y2=".8">' + stops(P.edge, [0, .45, .66, 1]) + '</linearGradient>' +
      '<radialGradient id="glow" cx=".2" cy=".16" r=".72"><stop stop-color="' + P.glow + '" stop-opacity=".9"/><stop offset="1" stop-color="' + P.glow + '" stop-opacity="0"/></radialGradient>' +
      '</defs><rect width="100%" height="100%" fill="url(#bg)"/>' +
      '<path d="' + p(main) + '" fill="url(#fold)"/>' +
      '<path d="' + p(mainEdge) + '" fill="none" stroke="url(#edge)" stroke-width="1.6"/>' +
      '<path d="' + p(under) + '" fill="url(#under)" opacity=".6"/>' +
      '<path d="' + p('M768 586 C670 595 552 656 447 806 L420 860H768Z') + '" fill="url(#fold)"/>' +
      '<path d="' + p('M768 586 C670 595 552 656 447 806') + '" fill="none" stroke="url(#edge)" stroke-width="3.5"/>' +
      '<path d="' + p('M768 702 C646 690 559 735 488 860H768Z') + '" fill="url(#under)"/>' +
      '<rect width="100%" height="100%" fill="url(#glow)"/></svg>';
  }
  function paintGround() {
    // a phone's screen grows when its address bar hides; draw the scene tall enough for that,
    // so scrolling never has to redraw it
    var W = root.clientWidth, H = Math.round(lite() ? Math.max(innerHeight, Math.min(screen.height || 0, innerHeight * 1.3)) : innerHeight);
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
    var SD = o.sd || function (x, y) { return sdRound(x, y, W, H, r); };
    var b = Math.min(o.bezel, o.thick || Math.min(W, H) / 2 - 1), T = b * .9;
    var disp = new Float32Array(cw * ch * 2), chro = new Float32Array(cw * ch), spec = new Float32Array(cw * ch);
    var maxD = 0;
    var Lx = -.6, Ly = -.8;               // light from the top left
    for (var j = 0; j < ch; j++) for (var i = 0; i < cw; i++) {
      var x = (i + .5) / k - m, y = (j + .5) / k - m, idx = j * cw + i;
      var sd = SD(x, y), d = -sd;
      if (d <= 0 || d >= b) continue;
      var e = .75, nx = SD(x + e, y) - SD(x - e, y), ny = SD(x, y + e) - SD(x, y - e);
      var nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;   // points outward
      var t = d / b;
      var th = Math.atan(slope(t) * T / b);                  // tilt of the surface here
      var dl = th - Math.asin(Math.sin(th) / o.ior);         // how far the light turns (Snell)
      var mag = Math.tan(dl) * (T * profile(t) + 2);
      disp[idx * 2] = -nx * mag; disp[idx * 2 + 1] = -ny * mag; // look further in, through the rim
      if (mag > maxD) maxD = mag;
      var far = Math.max(0, nx * .7071 + ny * .7071);         // bottom and right edges only
      chro[idx] = far * mag;
      var face = Math.max(0, nx * Lx + ny * Ly), back = Math.max(0, -(nx * Lx + ny * Ly));
      spec[idx] = o.spec * Math.pow(face, 2.5) * Math.exp(-t * 5) + o.back * Math.pow(back, 4) * Math.exp(-t * 9);
      if (o.hair && d < 1.4) spec[idx] += o.hair * (1 - d / 1.4);   // a hairline rim that follows any shape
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
    return { map: c1.toDataURL(), cmap: c2.toDataURL(), spec: c3.toDataURL(), s: sAttr, c: o.chroma ? cAttr : 0, g: (getComputedStyle(root).getPropertyValue('--ground') || '#888').trim() };
  }

  /* ---------- the plumb bob ----------
     A rounded shoulder under a small brass cap (drawn in CSS), then a straight taper to a soft point.
     The lens bends the scene by the real distance to this outline, so the glass reads as a
     solid, weighted bob and not a flat cut-out. */
  function bobPath(W, H) {
    function P(u, v) { return (u * W).toFixed(1) + ' ' + (v * H).toFixed(1); }
    return 'M' + P(.5, 0) + ' C' + P(.80, 0) + ' ' + P(1, .14) + ' ' + P(1, .29) +
      ' C' + P(1, .36) + ' ' + P(.975, .40) + ' ' + P(.94, .45) +
      ' L' + P(.535, .975) + ' Q' + P(.5, 1.012) + ' ' + P(.465, .975) +
      ' L' + P(.06, .45) + ' C' + P(.025, .40) + ' ' + P(0, .36) + ' ' + P(0, .29) +
      ' C' + P(0, .14) + ' ' + P(.20, 0) + ' ' + P(.5, 0) + ' Z';
  }
  function edt(f, w, h) { // exact squared distance to the nearest feature (Felzenszwalb)
    var INF = 1e20, n = Math.max(w, h), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1), g = new Float64Array(n);
    function pass(len, get, set) {
      for (var q = 0; q < len; q++) g[q] = get(q);
      var k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
      for (q = 1; q < len; q++) {
        var s = ((g[q] + q * q) - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
        while (s <= z[k]) { k--; s = ((g[q] + q * q) - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
        k++; v[k] = q; z[k] = s; z[k + 1] = INF;
      }
      k = 0; for (q = 0; q < len; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + g[v[k]]; set(q, d[q]); }
    }
    for (var x = 0; x < w; x++) pass(h, function (y) { return f[y * w + x]; }, function (y, val) { f[y * w + x] = val; });
    for (var y = 0; y < h; y++) pass(w, function (x) { return f[y * w + x]; }, function (x, val) { f[y * w + x] = val; });
    return f;
  }
  function shapeSD(path, W, H, m, k) {
    k = k * 3; // work finer than the screen, then smooth, so the bend has no stair steps or rays
    var cw = Math.max(2, Math.round((W + 2 * m) * k)), ch = Math.max(2, Math.round((H + 2 * m) * k));
    var c = document.createElement('canvas'); c.width = cw; c.height = ch;
    var g = c.getContext('2d'); g.setTransform(k, 0, 0, k, m * k, m * k); g.fill(new Path2D(path));
    var a = g.getImageData(0, 0, cw, ch).data, N = cw * ch, inn = new Float64Array(N), out = new Float64Array(N), sd = new Float32Array(N);
    for (var i = 0; i < N; i++) { var on = a[i * 4 + 3] > 127; inn[i] = on ? 1e20 : 0; out[i] = on ? 0 : 1e20; }
    edt(inn, cw, ch); edt(out, cw, ch);
    for (i = 0; i < N; i++) sd[i] = (inn[i] > 0 ? -(Math.sqrt(inn[i]) - .5) : Math.sqrt(out[i]) - .5) / k;
    var R = Math.max(1, Math.round(1.5 * k)), tmp = new Float32Array(N);
    for (var pass = 0; pass < 3; pass++) { // three box blurs ~ one soft gaussian
      for (var yy = 0; yy < ch; yy++) { var row = yy * cw, acc = 0, cnt = 0;
        for (var xx = -R; xx < cw + R; xx++) {
          if (xx + R < cw) { acc += sd[row + xx + R]; cnt++; }
          if (xx - R - 1 >= 0) { acc -= sd[row + xx - R - 1]; cnt--; }
          if (xx >= 0 && xx < cw) tmp[row + xx] = acc / cnt;
        } }
      for (xx = 0; xx < cw; xx++) { acc = 0; cnt = 0;
        for (yy = -R; yy < ch + R; yy++) {
          if (yy + R < ch) { acc += tmp[(yy + R) * cw + xx]; cnt++; }
          if (yy - R - 1 >= 0) { acc -= tmp[(yy - R - 1) * cw + xx]; cnt--; }
          if (yy >= 0 && yy < ch) sd[yy * cw + xx] = acc / cnt;
        } }
    }
    return function (x, y) { // smooth lookup, in the panel's own pixels
      var px = Math.min(cw - 1.001, Math.max(0, (x + m) * k - .5)), py = Math.min(ch - 1.001, Math.max(0, (y + m) * k - .5));
      var x0 = px | 0, y0 = py | 0, fx = px - x0, fy = py - y0, p = y0 * cw + x0;
      return (sd[p] * (1 - fx) + sd[p + 1] * fx) * (1 - fy) + (sd[p + cw] * (1 - fx) + sd[p + cw + 1] * fx) * fy;
    };
  }

  function filterEl(id, mp) {
    var f = document.createElementNS(svgNS, 'filter');
    f.setAttribute('id', id); ['x', 'y'].forEach(function (a) { f.setAttribute(a, '0'); });
    f.setAttribute('width', '1'); f.setAttribute('height', '1');
    f.setAttribute('primitiveUnits', 'objectBoundingBox'); f.setAttribute('color-interpolation-filters', 'sRGB');
    var h = '<feImage href="' + mp.map + '" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="m"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="m" scale="' + mp.s + '" xChannelSelector="R" yChannelSelector="G" result="d0"/>' +
      // fill any see-through edge pixel with the ground colour, so a split colour can never show as a stain
      '<feFlood flood-color="' + mp.g + '" result="fl"/><feComposite in="d0" in2="fl" operator="over" result="d"/>';
    if (mp.c) h += '<feImage href="' + mp.cmap + '" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="cm"/>' +
      '<feDisplacementMap in="d" in2="cm" scale="' + mp.c + '" xChannelSelector="R" yChannelSelector="G" result="dr"/>' +
      '<feDisplacementMap in="d" in2="cm" scale="' + (mp.c / 2) + '" xChannelSelector="R" yChannelSelector="G" result="dg"/>' +
      // every colour looks inward from the rim, so none can reach past the edge of the copied ground
      '<feColorMatrix in="dr" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="r"/>' +
      '<feColorMatrix in="dg" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="g"/>' +
      '<feColorMatrix in="d" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="b"/>' +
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
    if (el.classList.contains('drop')) kind = 'drop';
    o = MATS[kind];
    var nested = el.parentElement && el.parentElement.closest('.mat');
    var pinned = getComputedStyle(el).position === 'fixed';
    el.classList.remove('bd');
    if (!nested && kind === 'satin' && lite()) { nested = true; el.classList.add('bd'); }
    var rc = el.getBoundingClientRect(); if (rc.width < 4 || rc.height < 4 || getComputedStyle(el).display === 'none') return;
    var W = rc.width, H = rc.height;
    var r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, Math.min(W, H) / 2);
    var m = Math.ceil(o.blur * 3 + o.refract + o.chroma * 2) + 4, k = Math.min(1, 420 / Math.max(W + 2 * m, H + 2 * m));
    var oo = nested ? { bezel: Math.min(o.bezel, 12), refract: 0, chroma: 0, blur: o.blur, ior: o.ior, spec: o.spec * .6, back: o.back * .6 } : o;
    if (el.getAttribute('data-shape') === 'bob') {
      var path = bobPath(W, H);
      el.style.clipPath = "path('" + path + "')"; el.style.webkitClipPath = el.style.clipPath;
      oo = { bezel: 999, thick: W * .3, refract: 16, chroma: 1.4, blur: .6, ior: o.ior, spec: o.spec, back: o.back, hair: .55,
             sd: shapeSD(path, W, H, m, k) };
    }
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
        'filter:url(#' + id + ') blur(' + o.blur + 'px) saturate(' + (kind === 'satin' ? 1.1 : 1.25) + ');';
      var entry = { el: el, bg: bg, m: m };
      place(entry);
      if (!pinned) fixed.push(entry);   // the pinned top bar never moves over the scene, so it never needs redrawing
    }
    el.classList.add('lit');
  }
  function place(e) {
    // the scene is fixed to the screen, so each panel shows the part of it that is behind it right now
    var rc = e.el.getBoundingClientRect();
    if (rc.bottom < -e.m || rc.top > innerHeight + e.m) return;   // off screen: nothing to redraw
    e.bg.style.backgroundPosition = (-(rc.left - e.m)) + 'px ' + (-(rc.top - e.m)) + 'px';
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
  // rebuild only when the width changes; a phone's address bar showing or hiding is not a real resize
  var lastW = root.clientWidth, rt;
  addEventListener('resize', function () {
    if (root.clientWidth === lastW && innerHeight <= G.h) return;
    lastW = root.clientWidth; clearTimeout(rt); rt = setTimeout(build, 200);
  });

  sync();
  build();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);
})();
