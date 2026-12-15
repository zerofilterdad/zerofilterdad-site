/* Homepage merch teaser: shows real product photos from the official Fourthwall shop via /api/products.
   Prefers evergreen ZFD items. If the request fails, the ZFD logo stays in place. */
(function () {
  'use strict';
  var box = document.querySelector('[data-merch-teaser]');
  if (!box || !window.fetch) return;
  /* Smaller copies of the same Fourthwall product photos, resized from the originals
     (1536x2048 WebP) and served from this site. Each entry is [imgproxy signature, file key].
     If a product's photo changes, the signature no longer matches and the original
     Fourthwall image is used instead. */
  var SMALL = {
    'here-lies-halloween-tshirt': ['HE7fY4Amz63iA_1zSxPtP6lzEWhPp85-KaGmJNtxozQ', '706b151860'],
    'turkey-day-edition': ['kzldnxWLE2z9RegqCKVrc-pRjEEtl9CvnAlSJl9D9EI', '986dffa90c'],
    'bite-me-halloween': ['oSV3_x-Wc_k6fH53GqCvXkJgduRNA4kzEoI4o5KqQA4', '575497d1f5'],
    'boo-halloween-tshirt': ['jq6dKF8Ds_Y0pZZw5edHO25UPmglf3dcwIUvR9wZRVA', '53003ae9d4'],
    'here-lies-mouse-pad-18x16': ['f7TtED5pDXD9czVsy3rXmXdihMGyXMq-W9_c0tuLkbE', '2749d7eabe'],
    'zero-joggers': ['cue9JcPz6laKyRGJSOIGxtD7hX0oCMPLfn49MDfO50w', '7e2eadfa59'],
    'zerofilter-desk-mat': ['_lOSAt67NUxx-N8YjzSyDe_Htm1bvgN_UogkjE4f5MY', '0e2f6456cf'],
    'zero-beenie': ['hLXbnN6Pxial3nc7YGYLKXi25lYa9actyeZfPE1iGpY', '2036c2a10c'],
    'zfd-baseball-hat': ['aWDEFmlP767EBiD2QLOUIxjym8dAoLN6fUzmJJeW874', 'ebe931c398'],
    'zero-mug': ['wyDYGfHqW_N-COzt9TAF0vzoNQ3TkxN-mhLh9d10HTI', 'd244ff217b'],
    'your-feelings-grey-heavy-hoodie': ['QJbNGOjIWZSPnwn9T0GShEDF3Fve3VL7jECU4WYIeUU', 'b7a0d2ccf0'],
    'your-feelings-2': ['WrAHQ8OSwM5sX3FpQSY2ZlbE8Nu3aD0TLTBfrE58MyE', '1f0acb575c'],
    'your-feelings-womens-heather-forest-tee': ['ZJZmJVtSrZzMqKfg13GbVy5On-TXm58HwzdUysucdNg', '5a5f03bd8b'],
    'your-feelings-womens-pink-tee': ['XuzzbF0qvulQux8u2udlJ2Gj5rMQVX4-CEdjq2eMxAQ', '7e6f0cc306'],
    'your-feelings-white-tee': ['JoDDXfFZVp9ohOMOKesteUO_uRtU9H78wWyVCGa-rto', '1fa9cde35d'],
    'your-feelings-black-tee': ['oQw88O3K_J-DSK0EGWNs-ZBP1xOaQcigEXUDl55NCgU', 'a99cfe5657'],
    'your-feelings-tee': ['CGk6gsC6xUjkPUan6U8EmoYOSTbUsid0PRhMuauonng', '9f6353c712'],
    'your-feelings': ['rLZHlh0Ujwr2hFltKRtu_t0lYru5mRzNGiHx6Q4sSic', 'efa89c9fb2'],
  };
  function smallBase(p) {
    var e = SMALL[p.slug];
    if (!e || !p.image || typeof p.image.url !== 'string') return null;
    if (p.image.url.indexOf('https://imgproxy.fourthwall.dev/' + e[0] + '/') !== 0) return null;
    return '/assets/img/merch/' + p.slug + '-' + e[1];
  }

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
        img.alt = p.name;
        img.loading = 'lazy';
        img.decoding = 'async';
        img.width = 480; img.height = 480;
        var small = smallBase(p);
        if (small) {
          img.src = small + '-400.webp';
          img.srcset = small + '-400.webp 400w, ' + small + '-800.webp 800w';
          img.sizes = '(max-width: 760px) 120px, 290px';
        } else {
          img.src = p.image.url;
        }
        box.appendChild(img);
      });
    })
    .catch(function () {});
})();
