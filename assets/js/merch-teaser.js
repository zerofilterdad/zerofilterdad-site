/* Homepage merch teaser: shows real product photos from the official Fourthwall shop via /api/products.
   Prefers evergreen ZFD items. If the request fails, the ZFD logo stays in place. */
(function () {
  'use strict';
  var box = document.querySelector('[data-merch-teaser]');
  if (!box || !window.fetch) return;
  var WANT = [/zfd baseball hat/i, /zerofilter desk mat/i, /zero beenie/i, /zero mug/i];
  fetch('/api/products', { headers: { accept: 'application/json' } })
    .then(function (r) { if (!r.ok) throw new Error('status'); return r.json(); })
    .then(function (d) {
      var list = (d && d.products) || [];
      var picks = [];
      WANT.forEach(function (re) {
        var p = list.filter(function (x) { return re.test(x.name) && !x.soldOut && x.image && /^https:\/\//.test(x.image.url); })[0];
        if (p && picks.length < 3) picks.push(p);
      });
      if (picks.length < 2) return;
      box.textContent = '';
      box.classList.add('has-products');
      picks.forEach(function (p) {
        var img = document.createElement('img');
        img.src = p.image.url;
        img.alt = p.name;
        img.loading = 'lazy';
        img.decoding = 'async';
        img.width = 480; img.height = 480;
        box.appendChild(img);
      });
    })
    .catch(function () {});
})();
