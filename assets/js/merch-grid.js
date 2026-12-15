/* Live Fourthwall product grid for merch.html.
   Calls /api/products (Cloudflare Pages Function; the token stays server-side).
   If anything fails, the static cards already in the page stay as they are. */
(function () {
  "use strict";
  var grid = document.querySelector("[data-live-products]");
  if (!grid || !window.fetch) return;

  var DEFAULT_ALT = "Product photo";
  grid.classList.add("fw-loading");

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function money(v, cur) {
    try {
      return new Intl.NumberFormat("en-US", { style: "currency", currency: cur || "USD" }).format(v);
    } catch (e) { return "$" + Number(v).toFixed(2); }
  }
  function priceText(p) {
    if (p.priceMin == null) return "";
    if (p.priceMax != null && p.priceMax !== p.priceMin) return money(p.priceMin, p.currency) + " \u2013 " + money(p.priceMax, p.currency);
    return money(p.priceMin, p.currency);
  }
  /* Smaller copies of the same Fourthwall product photos, resized from the originals
     (1536x2048 WebP) and served from this site. Each entry is [imgproxy signature, file key].
     If a product's photo changes, the signature no longer matches and the original
     Fourthwall image is used instead. */
  var SMALL = {
    "here-lies-halloween-tshirt": ["HE7fY4Amz63iA_1zSxPtP6lzEWhPp85-KaGmJNtxozQ", "706b151860"],
    "turkey-day-edition": ["kzldnxWLE2z9RegqCKVrc-pRjEEtl9CvnAlSJl9D9EI", "986dffa90c"],
    "bite-me-halloween": ["oSV3_x-Wc_k6fH53GqCvXkJgduRNA4kzEoI4o5KqQA4", "575497d1f5"],
    "boo-halloween-tshirt": ["jq6dKF8Ds_Y0pZZw5edHO25UPmglf3dcwIUvR9wZRVA", "53003ae9d4"],
    "here-lies-mouse-pad-18x16": ["f7TtED5pDXD9czVsy3rXmXdihMGyXMq-W9_c0tuLkbE", "2749d7eabe"],
    "zero-joggers": ["cue9JcPz6laKyRGJSOIGxtD7hX0oCMPLfn49MDfO50w", "7e2eadfa59"],
    "zerofilter-desk-mat": ["_lOSAt67NUxx-N8YjzSyDe_Htm1bvgN_UogkjE4f5MY", "0e2f6456cf"],
    "zero-beenie": ["hLXbnN6Pxial3nc7YGYLKXi25lYa9actyeZfPE1iGpY", "2036c2a10c"],
    "zfd-baseball-hat": ["aWDEFmlP767EBiD2QLOUIxjym8dAoLN6fUzmJJeW874", "ebe931c398"],
    "zero-mug": ["wyDYGfHqW_N-COzt9TAF0vzoNQ3TkxN-mhLh9d10HTI", "d244ff217b"],
    "your-feelings-grey-heavy-hoodie": ["QJbNGOjIWZSPnwn9T0GShEDF3Fve3VL7jECU4WYIeUU", "b7a0d2ccf0"],
    "your-feelings-2": ["WrAHQ8OSwM5sX3FpQSY2ZlbE8Nu3aD0TLTBfrE58MyE", "1f0acb575c"],
    "your-feelings-womens-heather-forest-tee": ["ZJZmJVtSrZzMqKfg13GbVy5On-TXm58HwzdUysucdNg", "5a5f03bd8b"],
    "your-feelings-womens-pink-tee": ["XuzzbF0qvulQux8u2udlJ2Gj5rMQVX4-CEdjq2eMxAQ", "7e6f0cc306"],
    "your-feelings-white-tee": ["JoDDXfFZVp9ohOMOKesteUO_uRtU9H78wWyVCGa-rto", "1fa9cde35d"],
    "your-feelings-black-tee": ["oQw88O3K_J-DSK0EGWNs-ZBP1xOaQcigEXUDl55NCgU", "a99cfe5657"],
    "your-feelings-tee": ["CGk6gsC6xUjkPUan6U8EmoYOSTbUsid0PRhMuauonng", "9f6353c712"],
    "your-feelings": ["rLZHlh0Ujwr2hFltKRtu_t0lYru5mRzNGiHx6Q4sSic", "efa89c9fb2"],
  };
  function smallBase(p) {
    var e = SMALL[p.slug];
    if (!e || !p.image || typeof p.image.url !== "string") return null;
    if (p.image.url.indexOf("https://imgproxy.fourthwall.dev/" + e[0] + "/") !== 0) return null;
    return "/assets/img/merch/" + p.slug + "-" + e[1];
  }

  function safeUrl(u) { return typeof u === "string" && /^https:\/\//i.test(u); }

  function card(p) {
    var a = el("article", "card product fw-card" + (p.soldOut ? " is-soldout" : ""));

    var media = el("div", "fw-media");
    if (p.image && safeUrl(p.image.url)) {
      var img = document.createElement("img");
      img.alt = p.name;
      img.loading = "lazy";
      img.decoding = "async";
      var small = smallBase(p);
      if (small) {
        img.src = small + "-800.webp";
        img.srcset = small + "-400.webp 400w, " + small + "-800.webp 800w";
        img.sizes = "(max-width: 340px) calc(100vw - 60px), (max-width: 560px) calc(50vw - 42px), (max-width: 1180px) 25vw, 290px";
        img.width = 800; img.height = 1067;
      } else {
        img.src = p.image.url;
        if (p.image.width && p.image.height) { img.width = p.image.width; img.height = p.image.height; }
      }
      media.appendChild(img);
    } else {
      media.appendChild(el("div", "fw-noimg", DEFAULT_ALT));
    }
    if (p.soldOut) media.appendChild(el("span", "fw-badge", "Sold out"));
    a.appendChild(media);

    var h = el("h3", "fw-title");
    var link = document.createElement("a");
    link.href = p.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.appendChild(document.createTextNode(p.name));
    link.appendChild(el("span", "sr-only", p.soldOut ? " (sold out, opens in a new tab)" : " (opens in a new tab)"));
    h.appendChild(link);
    a.appendChild(h);

    var price = el("p", "fw-price", priceText(p));
    if (p.compareAt && p.priceMin != null && p.compareAt > p.priceMin) {
      price.appendChild(document.createTextNode(" "));
      price.appendChild(el("s", null, money(p.compareAt, p.currency)));
    }
    a.appendChild(price);

    if (p.colors && p.colors.length) {
      var cw = el("ul", "fw-colors");
      cw.setAttribute("aria-label", "Colors");
      p.colors.forEach(function (c) {
        var li = el("li", c.soldOut ? "is-out" : "");
        var sw = el("i");
        sw.setAttribute("aria-hidden", "true");
        if (c.swatch && /^#[0-9a-f]{3,8}$/i.test(c.swatch)) sw.style.background = c.swatch;
        li.appendChild(sw);
        li.appendChild(el("span", null, c.name));
        cw.appendChild(li);
      });
      a.appendChild(cw);
    }
    if (p.sizes && p.sizes.length) {
      var sw2 = el("ul", "fw-sizes");
      sw2.setAttribute("aria-label", "Sizes");
      p.sizes.forEach(function (s) {
        var li = el("li", s.soldOut ? "is-out" : "", s.name);
        if (s.soldOut) li.title = "Sold out";
        sw2.appendChild(li);
      });
      a.appendChild(sw2);
    }

    var more = el("span", "more", p.soldOut ? "Sold out" : "View in shop");
    more.setAttribute("aria-hidden", "true");
    a.appendChild(more);
    return a;
  }

  function fail() { grid.classList.remove("fw-loading"); }

  var ctl = window.AbortController ? new AbortController() : null;
  var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 8000);

  fetch("/api/products", { headers: { Accept: "application/json" }, signal: ctl ? ctl.signal : undefined })
    .then(function (r) { if (!r.ok) throw new Error("bad status"); return r.json(); })
    .then(function (d) {
      clearTimeout(timer);
      if (!d || !Array.isArray(d.products) || !d.products.length) throw new Error("empty");
      var frag = document.createDocumentFragment();
      d.products.forEach(function (p) { frag.appendChild(card(p)); });
      grid.textContent = "";
      grid.appendChild(frag);
      grid.classList.remove("fw-loading");
      grid.classList.add("fw-live");
      grid.setAttribute("aria-busy", "false");
    })
    .catch(function () { clearTimeout(timer); fail(); });
})();
