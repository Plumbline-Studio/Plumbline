/* Dark or light look (Kyle, Dec 5). Dark is the default.
   Loaded in <head> before the page draws, so the chosen look shows with no flash.
   ?t=light or ?t=dark previews a look without saving it. */
(function () {
  var root = document.documentElement, saved = null, asked = null;
  try { asked = new URLSearchParams(location.search).get('t'); saved = localStorage.getItem('pl-theme'); } catch (e) {}
  var t = asked || saved;
  if (t === 'light' || t === 'dark') root.setAttribute('data-theme', t);

  function current() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }
  function sync() {
    var cur = current();
    var btns = document.querySelectorAll('.mode button[data-t]');
    for (var i = 0; i < btns.length; i++) btns[i].setAttribute('aria-pressed', btns[i].getAttribute('data-t') === cur ? 'true' : 'false');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', cur === 'light' ? '#ece6f3' : '#24132b');
  }

  /* Liquid glass (Kyle, Dec 5): one shared lens. Chrome and Edge bend what sits behind the glass through it,
     with each colour bent a touch differently so a thin rainbow shows at the rim. Other browsers keep the
     rim, shine and soft blur from the stylesheet. */
  var MAP = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAACgCAIAAAAErfB6AAAKXElEQVR42u2bv4ocRxDGvyrmGS7wA1xiuMTZBYejw3CBOQwXHObgMObgMJwFtmyBBQIFAiVCiUCRQIECJcaBEoMTBc6cGJz4AfwUu10Opqe7+s+ednZXMpjvYxj1LdqZZX/zVVVX98qDBw+wO+3dx0KwwHQGAqjbFBC/qIXF897DXV5/2P4S+/ewkOkwIttUFs///ISFxWP/0X8K+OAuloKFQQABxCASzyDp+XzNyrPhrx+wNBw8/rCAD+9goREtHNr4R/EvNcO96Y+EGQYz/PEdloZFwOGT9w/46AZLgwYEgUjBVch2F6itJW0IBjO8vcHR0/cG+PgaS8XSoRXEc7It4e7GyjYF7TJiB8Nv32AZcPxs14BPrrAMCImo0Kkf3NkT6RDw5gonz3cE+PQSQbEMuYCqjdsNL2CdNUdV7SJN/VVa2Qy/fIUQcPpiO8BnF1gGWKqQpbm95ahShRdqPl+X5qQHu2QcAl5f4OzlpoDPz7EMUIEZgtQpNk7bzNG1+IrRwfMJx6Q3lqviGK/42sNUeb06x/mr+YAvzhCWMIONaNvbuDq+GpDuxi5OJY4fZOQuYmMqu0LAyzNcvJ4D+PIUYQnRnHTbp8gs3iPFDfgxGW/g4GRcz1XiuQrXRUoOeHGKy5/XBqwhwstoJWdZs0y3PtBgptawboEW0yw0kfYDZBwJcwgItraDr04QljCBhOl+K5L8+OxYjzQdvJmDO4eWsCfLma+uDcHw/ARXb94F+PoYYZn7GOlaQI0wTIBDQ9rXXNRafFMCdly1GlSe7sXqZ8e4/vVWwLoEAszH/a5xJ7QhlJgdY5p4dnk1HR6tasfH1Xw1Wa4N1AXgm6Ns334npaRrocAcQp2P6eN1vCso4rMKQom2Zdx2EpMDnx7h5m0P8J1D2BIS4puleaefX490/aDyMYxoZ+bgRDeFZYU2g46PXQd7/PKfHOLO7w1gXSBoruKqGVGReie0IcSjCtfGKnp+FR3Pk3eDQNUd3srex77mcs3qjoNlmcvm+M5q/Tn5NTGeInPC3EnD1JqB2ufgiWtOwxPdIlyjrKtdqVQDvnsAW5SFVbe8Ko0bnJV9xOZMaeM5kipszMGTcQsft8kYTTI2mOHxAe7+6QDLMj9HReotK7Qq6VakzZVanCnNsq8hJmCbbGpa+1g8cu94NNTcst4A4N4+bNE0w6zTD6tMbKWJU9BmiN5kHiyZ8Xj44FzbV+teRTunfbSPe39jACALQGDShuep7+gqrNCrsJKbi44H66w158C+T6nQANNY8FZ1lpZ1FiSvRhTUXCbOgDv/r1p99PC6xq0cTM3ELBLpikEDVKEGNWiAKERjFaxN81JWzIkzYPMLkBVddCbB9dlPk9yyEqP0+jk4rRqpxVXaRFd1OkvGXCVgkWJCjCl8Dvf3Yv1c7B+wIqC3bSw/WNXGIt11lXaSp0xsCAq1Yqu5hIIu2iraT24BGB7uYZAFgOhgaW2+ohEdXErOCw/G+LwFY9/3QNyYrAYdI7ZMjJvgLM12gDxfAgYsOkG8X0ijvzJYNJ9Jd5tYXf6QIB7WW0PEihK6KpCRHAz0auhyd1Wz476mzrC8IysXh7k1/7J1hXJTeqdDlRzcs24+56WhCjPKYsrIdwfltFncsCGIiVms3PWBvAC12sOp0bGY9XgVHrVybyXp7mzKZBmbWNMSmaNh7g94SfFDhusu+1lSfo3/bxEwAVMETBEwRcAUAVMETBEwAVMETBEwRcAUAVMETBEwAVMETBEwRcAUAVMETBEwRcAETBEwRcAUAVMETBEwRcAETBEwRcAUAVMETBEwRcAETBEwRcAUAVMETBEwRcAUARMwRcAUAVMETBEwRcAUARMwRcAUAVMETBEwRcAUARMwvwICpgiYImCKgCkCpgiYImACpgiYImCKgCkCpgiYImACpgiYImCKgCkCpgiYImCKgAmYImCKgCkCpgiYImCKgAmYImCKgCkCpgiY2lYDwrw3iHRf5Tf5HmS9F2wu4MU6VN2/kl+RibdM7I1UdoLV8tms4G122xNwK2ArgUpGKZJZYhqLAAJYfn0ck/H2dMeRWYY6HnDUE/v4svU9OdhitfGlsaxktGk8gp5wM1xvSzjB8wfKcW1oW5lMo4PNVkZmcZbtHFr+Od6OjDeDa70jrHjdCru36EYKhYPzG5IvS+MmqCoQgSrU4p9B41tyqCHmWcYtAYcQz8Fg47mB7cN1wpyq4Ojgh3v46Z/ycfBBfIrShWXDZFyDCNQQFGownRKzAAIzMt6WbiTanqegjZ6Jx1BqgvsfYQBgC8CciV1VXAdnhQbo6N1xrFCDGkxgBlNAYBKfDBZcM2ZDju5o3Djw427QTlW3N5SkHAzYwhVplYEdXU0OVkiYGBvUoAFBIWkwOphRer6Dw2TTinG2b8JcBuqKnUz5MgNGFaVdCe1Tr6pzsEI1hmtVmMLGAJ4CNU28hn3b+JyIZhM75MnE3UI6lU0Z8KN9/PDXRNfqaVJbM0e0I/LpGOma5ExMB2/m4FBy9W6u0rBZb5o0BecfP54AA7Bl+QbkKno8q2T7ymTcRHoEHJKVBSa5UqfeOTsaz8Ea41pmXMRtl4DNfNh1PSg4wI8P8N0f9SS6ngcn+/oQPY2DOrQCEdLdZAYcJsydCivkJyCesYKX4PtPSsDRxKGeL1WFdJr+pnzsfTw6OM6gGJ/nAkYmV3nXz5rCql5HaUXXi54UFk1k9/Mqz9ibuOQdypYItW6dZaWJQ2e+lGvsqmdZBmcRaOgBfnKIm7ewEEutIqw3jNVVW5LQjj4ucwB9vN4sONO11LryPm7oVqk3lVei+PaoBxjA0yN885t7OqxpSnvMWsydRvChWoTg4tKa9i3TsPex+dTbW29A2Wq8+bS4/lDdLyzzk1LMrnrrDQmtNPGZ3t2mW5nL6a5xqxzqZjrtDp0a8LNjXL2pn5R2Ydg3trQBDxZZm86UqmRs1hRW5TJwFVmvP3sXYADPT/DVL1NFB1eqyUorV2GZDt7KwVi9Puh2d+RvG9FmX3/eufDQvZ3vlvlw7xch0ONa7fqg1k/DbaBOYzSLClVhpLZy+2Qf8ItTXLyuF6cq+Z6n725zErzNVNjv0Ymh2/pbbor+seHyizmAAbw8w/mrmOHRJPYcg6XcFwBOkLaeLKHYbldlXLjForESMsOX5ysvPNxy01fnOHuZC7lqhVmcj6sByW4YqFFvrWnDckqOKnF15/zL2y473H7X1xc4fRGXIfszMO9YKV8k55lVdDZz49pON0KhwBeX77jy8M57/3wJACfPix53285kVN5pqK6/1aKYVYjg86/XuuCw5o3fXOH4WenjdiWSXatdSdDWO7m/BHx2ve6VhvVv+us1ABw9Xb15c6PfVlDt3MRXM1Xr8NObeRcc5n6Ctzc4fFL0z+DmcKS7M8Zlxh1XY4++nX21YYNP8PudODh4XO64RwmbmhuS2x8HAQJ88v3mVx62+Vh/3gWA/UdN84VW3si44z5zsfyDoI9/3Payw/af7O97ebz3cOWPKag19dH9XV7tXyQIqjxxfQ5MAAAAAElFTkSuQmCC';
  try {
    var ua = navigator.userAgentData;
    var chromium = !!(ua && ua.brands && ua.brands.some(function (b) { return /Chromium/.test(b.brand); }));
    if (chromium) root.classList.add('liquid');
  } catch (e) {}
  function lens() {
    if (document.getElementById('pl-lens')) return;
    var ch = function (id, sc, mx) {
      return '<feDisplacementMap in="SourceGraphic" in2="map" scale="' + sc + '" xChannelSelector="R" yChannelSelector="G" result="d' + id + '"/>' +
             '<feColorMatrix in="d' + id + '" values="' + mx + '" result="c' + id + '"/>';
    };
    var svg = '<svg id="pl-lens" aria-hidden="true" focusable="false" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden">' +
      '<filter id="pl-liquid" x="0" y="0" width="1" height="1" primitiveUnits="objectBoundingBox" color-interpolation-filters="sRGB">' +
      '<feImage href="' + MAP + '" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="map"/>' +
      ch('r', '0.115', '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0') +
      ch('g', '0.100', '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0') +
      ch('b', '0.085', '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0') +
      '<feBlend in="cr" in2="cg" mode="screen" result="rg"/><feBlend in="rg" in2="cb" mode="screen"/>' +
      '</filter></svg>';
    document.body.insertAdjacentHTML('afterbegin', svg);
  }

  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('.mode button[data-t]') : null;
    if (!b) return;
    var t = b.getAttribute('data-t');
    root.setAttribute('data-theme', t);
    try { localStorage.setItem('pl-theme', t); } catch (err) {}
    sync();
  });
  function ready() { sync(); lens(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
