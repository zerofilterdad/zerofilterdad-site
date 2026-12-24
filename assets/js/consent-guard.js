/* Consent guard (runs first, in <head>).
   1. Reads the saved choice (cc_cookie, set by vanilla-cookieconsent) and the
      browser's Global Privacy Control signal.
   2. Stops Cloudflare Web Analytics (injected at the edge, cookieless) from
      running unless analytics is allowed.
   3. Gives the page scripts one place to ask whether a category is allowed. */
(function () {
  'use strict';
  var NAME = 'cc_cookie';
  function readChoice() {
    try {
      var m = document.cookie.match(/(?:^|;\s*)cc_cookie=([^;]*)/);
      if (!m) { return null; }
      var v = JSON.parse(decodeURIComponent(m[1]));
      return v && Array.isArray(v.categories) ? v.categories : null;
    } catch (e) { return null; }
  }
  var gpc = navigator.globalPrivacyControl === true;
  var choice = readChoice();
  var state = { gpc: gpc, choice: choice, ready: false };

  function allowed(cat) {
    if (cat === 'necessary') { return true; }
    if (gpc) { return false; }            /* GPC counts as a reject for analytics and marketing */
    return !!choice && choice.indexOf(cat) !== -1;
  }
  state.allowed = allowed;

  /* Cloudflare Web Analytics beacon: remove it as soon as the parser adds it,
     unless analytics is allowed. If the visitor accepts later, load it then. */
  var beaconSrc = null;
  function isBeacon(n) {
    return n && n.tagName === 'SCRIPT' && n.src && n.src.indexOf('static.cloudflareinsights.com') !== -1;
  }
  function blockBeacon(n) {
    if (!isBeacon(n) || allowed('analytics')) { return; }
    beaconSrc = n.src;
    n.type = 'text/plain';
    if (n.parentNode) { n.parentNode.removeChild(n); }
    state.beaconBlocked = true;
  }
  var mo = null;
  if (window.MutationObserver) {
    mo = new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var added = list[i].addedNodes;
        for (var j = 0; j < added.length; j++) { blockBeacon(added[j]); }
      }
    });
    mo.observe(document.documentElement, { childList: true, subtree: true });
  }
  state.loadBeacon = function () {
    if (!beaconSrc || !allowed('analytics')) { return; }
    if (document.querySelector('script[src*="static.cloudflareinsights.com"]')) { return; }
    var s = document.createElement('script');
    s.type = 'module';
    s.src = beaconSrc;
    document.head.appendChild(s);
    beaconSrc = null;
  };
  state.scanBeacons = function () {
    var list = document.querySelectorAll('script[src*="static.cloudflareinsights.com"]');
    for (var i = 0; i < list.length; i++) { blockBeacon(list[i]); }
  };

  /* Page scripts register here. Callbacks run once consent is known and again
     whenever the visitor changes it. */
  var waiters = [];
  state.onChange = function (fn) { waiters.push(fn); if (state.ready) { try { fn(); } catch (e) {} } };
  state.update = function (cats) {
    choice = cats || readChoice();
    state.choice = choice;
    state.ready = true;
    if (allowed('analytics')) { state.loadBeacon(); }
    for (var i = 0; i < waiters.length; i++) { try { waiters[i](); } catch (e) {} }
  };
  window.zfdConsent = state;
})();
