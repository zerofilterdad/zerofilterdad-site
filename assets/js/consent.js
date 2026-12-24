/* Cookie banner and preferences (vanilla-cookieconsent 3.3.1, MIT, self-hosted).
   Categories: necessary (always on), analytics (Cloudflare Web Analytics),
   marketing (embedded YouTube clips, the Cal.com booking popup, a Twitch player). */
(function () {
  'use strict';
  var cc = window.CookieConsent;
  var guard = window.zfdConsent;
  if (!cc || !guard) { return; }

  function current() {
    var cats = ['necessary'];
    if (cc.acceptedCategory('analytics')) { cats.push('analytics'); }
    if (cc.acceptedCategory('marketing')) { cats.push('marketing'); }
    return cats;
  }
  function sync() { guard.update(cc.validConsent() ? current() : null); }

  var gpcNote = guard.gpc
    ? '<p class="zfd-gpc-note">Your browser sends a Global Privacy Control signal, so analytics and marketing are off.</p>'
    : '';

  cc.run({
    mode: 'opt-in',
    revision: 1,
    hideFromBots: false,
    respectGpc: true,
    autoClearCookies: true,
    cookie: { name: 'cc_cookie', expiresAfterDays: 182, sameSite: 'Lax' },
    guiOptions: {
      consentModal: { layout: 'box', position: 'bottom left', equalWeightButtons: true, flipButtons: false },
      preferencesModal: { layout: 'box', equalWeightButtons: true, flipButtons: false }
    },
    categories: {
      necessary: { enabled: true, readOnly: true },
      analytics: {
        enabled: false,
        autoClear: { cookies: [{ name: /^_cf/ }] }
      },
      marketing: {
        enabled: false,
        autoClear: { cookies: [{ name: /^(__Secure-)?(YSC|VISITOR_|__Secure-YNID|__Secure-ROLLOUT_TOKEN)/ }] }
      }
    },
    language: {
      default: 'en',
      translations: {
        en: {
          consentModal: {
            title: 'Cookies on this site',
            description: 'This site works without optional cookies. With your OK, it loads Cloudflare Web Analytics to count visits, and embedded content from YouTube and Cal.com, which can set their own cookies. You can change this anytime with Cookie settings in the footer. See the <a href="/cookies">Cookie Policy</a> and <a href="/privacy">Privacy Policy</a>.' + gpcNote,
            acceptAllBtn: 'Accept all',
            acceptNecessaryBtn: 'Reject all',
            showPreferencesBtn: 'Manage preferences',
            footer: '<a href="/cookies">Cookie Policy</a>\n<a href="/privacy">Privacy Policy</a>\n<a href="/do-not-sell">Do Not Sell or Share My Personal Information</a>'
          },
          preferencesModal: {
            title: 'Cookie settings',
            acceptAllBtn: 'Accept all',
            acceptNecessaryBtn: 'Reject all',
            savePreferencesBtn: 'Save my choices',
            closeIconLabel: 'Close',
            sections: [
              {
                title: 'Your choices',
                description: 'Pick what this site may load. Necessary items are always on because the site needs them to work and to remember this choice.' + gpcNote
              },
              {
                title: 'Necessary',
                description: 'Remembers your cookie choice and keeps features you use working, like the Mini Zero mute setting. Always on.',
                linkedCategory: 'necessary'
              },
              {
                title: 'Analytics',
                description: 'Cloudflare Web Analytics counts visits and page performance. It does not use cookies.',
                linkedCategory: 'analytics'
              },
              {
                title: 'Marketing and embedded content',
                description: 'Embedded YouTube clips on the Watch page, the Cal.com booking popup, and a Twitch player if one is shown. These load content from those companies, which can set their own cookies. Links to those sites still work without this.',
                linkedCategory: 'marketing'
              },
              {
                title: 'More information',
                description: 'See the <a href="/cookies">Cookie Policy</a>, the <a href="/privacy">Privacy Policy</a> and <a href="/do-not-sell">Do Not Sell or Share My Personal Information</a>.'
              }
            ]
          }
        }
      }
    },
    onConsent: sync,
    onChange: function () {
      sync();
      /* Embeds already on the page cannot be unloaded cleanly, so reload when
         marketing was turned off. */
      if (!guard.allowed('marketing') && document.querySelector('iframe[src*="youtube"], iframe[src*="twitch.tv"], iframe[src*="cal.com"]')) {
        location.reload();
      }
    }
  }).then(sync, sync);

  /* Footer and page links */
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-cookie-settings]');
    if (t) { e.preventDefault(); cc.showPreferences(); return; }
    var o = e.target.closest && e.target.closest('[data-consent-optout]');
    if (o) {
      e.preventDefault();
      cc.acceptCategory([]);
      var note = document.getElementById('optout-status');
      if (note) { note.textContent = 'Done. Analytics and marketing are off in this browser.'; note.hidden = false; }
    }
  });

  /* "Do Not Sell or Share" page: show the current state. */
  var status = document.getElementById('optout-state');
  if (status) {
    guard.onChange(function () {
      status.textContent = guard.gpc
        ? 'Your browser sends a Global Privacy Control signal, so analytics and marketing are off in this browser.'
        : (guard.allowed('analytics') || guard.allowed('marketing'))
          ? 'Optional analytics or marketing is currently on in this browser.'
          : 'Optional analytics and marketing are off in this browser.';
    });
  }
})();
