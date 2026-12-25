/* Consent guard (runs first, in <head>).
   1. Reads the saved choice (cc_cookie, set by vanilla-cookieconsent) and the
      browser's Global Privacy Control signal.
   2. Loads Cloudflare Web Analytics (cookieless) only after analytics is
      allowed, and stops any edge-injected beacon unless analytics is allowed.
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

  /* Cloudflare Web Analytics beacon (v2).
     Cloudflare no longer injects the beacon automatically; this file loads it
     itself, and only when analytics is allowed (Accept, or analytics turned on
     in Cookie settings). It is never loaded before a choice, after Reject, or
     when the browser sends Global Privacy Control.
     Safety net: if an edge-injected beacon tag is still present, it is removed
     before it runs unless analytics is allowed, and it is never loaded twice.
     If analytics is turned off after the beacon has started, the page reloads
     so the running beacon stops. */
  var BEACON_SRC = 'https://static.cloudflareinsights.com/beacon.min.js';
  var BEACON_TOKEN = 'fff3b76eeb294ec0baad6761ae72c24b'; /* public site token */
  var beaconStarted = false;
  function isBeacon(n) {
    return n && n.tagName === 'SCRIPT' && n.src && n.src.indexOf('static.cloudflareinsights.com') !== -1;
  }
  function beaconTags() {
    return document.querySelectorAll('script[src*="static.cloudflareinsights.com"]');
  }
  function blockBeacon(n) {
    if (!isBeacon(n)) { return; }
    if (allowed('analytics')) {
      /* Allowed: keep one beacon only. Drop an injected copy if ours is already there. */
      if (beaconTags().length > 1 && n.parentNode) {
        n.type = 'text/plain';
        n.parentNode.removeChild(n);
      } else {
        beaconStarted = true;
      }
      return;
    }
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
    if (!allowed('analytics')) { return; }
    if (beaconTags().length) { beaconStarted = true; return; }
    var s = document.createElement('script');
    s.defer = true;
    s.src = BEACON_SRC;
    s.setAttribute('data-cf-beacon', '{"token":"' + BEACON_TOKEN + '"}');
    beaconStarted = true;
    (document.head || document.documentElement).appendChild(s);
  };
  state.scanBeacons = function () {
    var list = beaconTags();
    for (var i = 0; i < list.length; i++) { blockBeacon(list[i]); }
  };
  /* Returning visitor who allowed analytics earlier: load the beacon now. */
  if (allowed('analytics')) { state.loadBeacon(); }

  /* Page scripts register here. Callbacks run once consent is known and again
     whenever the visitor changes it. */
  var waiters = [];
  state.onChange = function (fn) { waiters.push(fn); if (state.ready) { try { fn(); } catch (e) {} } };
  state.update = function (cats) {
    choice = cats || readChoice();
    state.choice = choice;
    state.ready = true;
    if (allowed('analytics')) {
      state.loadBeacon();
    } else if (beaconStarted || beaconTags().length) {
      /* Analytics was turned off after the beacon started: reload to stop it. */
      beaconStarted = false;
      location.reload();
      return;
    }
    for (var i = 0; i < waiters.length; i++) { try { waiters[i](); } catch (e) {} }
  };
  window.zfdConsent = state;
})();
