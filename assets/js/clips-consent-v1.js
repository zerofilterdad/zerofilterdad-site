/* Top clips on streaming.html: YouTube embeds that start muted, with a per-clip Unmute/Mute button.
   Loads the YouTube IFrame API only when the clips section is near the viewport.
   Consent: the embeds load only if the visitor allowed "marketing" in cookie settings.
   Otherwise each clip shows a placeholder with a link to YouTube and a Cookie settings button. */
(function () {
  var wrap = document.querySelector('[data-clips]');
  if (!wrap) return;
  var cards = Array.prototype.slice.call(wrap.querySelectorAll('[data-clip]'));
  var started = false;
  var consent = window.zfdConsent;

  function setLabel(btn, muted) {
    btn.setAttribute('aria-pressed', muted ? 'false' : 'true');
    btn.querySelector('.clip-lbl').textContent = muted ? 'Unmute' : 'Mute';
  }

  function build() {
    cards.forEach(function (card) {
      var btn = card.querySelector('.clip-sound');
      var host = card.querySelector('.clip-player');
      var player = new YT.Player(host, {
        host: 'https://www.youtube-nocookie.com',
        videoId: card.getAttribute('data-clip'),
        playerVars: { mute: 1, playsinline: 1, rel: 0, modestbranding: 1, controls: 1, enablejsapi: 1, origin: location.origin },
        events: {
          onReady: function (e) {
            e.target.mute();
            e.target.getIframe().setAttribute('title', card.querySelector('h3').textContent + ' (video clip)');
            setLabel(btn, true);
            btn.disabled = false;
            btn.addEventListener('click', function () {
              if (e.target.isMuted()) { e.target.unMute(); e.target.setVolume(80); setLabel(btn, false); }
              else { e.target.mute(); setLabel(btn, true); }
            });
            card.__player = e.target;
          }
        }
      });
    });
  }

  function load() {
    if (started) return;
    started = true;
    window.onYouTubeIframeAPIReady = build;
    var s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    document.head.appendChild(s);
  }

  function placeholder(card) {
    var frame = card.querySelector('.clip-frame');
    if (!frame || frame.querySelector('.consent-embed-note')) return;
    var id = card.getAttribute('data-clip');
    var note = document.createElement('div');
    note.className = 'consent-embed-note';
    var p = document.createElement('p');
    p.textContent = 'This clip plays from YouTube, which can set cookies. It loads if you allow marketing and embedded content.';
    var actions = document.createElement('div');
    actions.className = 'consent-embed-actions';
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'Cookie settings';
    b.setAttribute('data-cookie-settings', '');
    var a = document.createElement('a');
    a.href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(id);
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = 'Watch on YouTube';
    actions.appendChild(b);
    actions.appendChild(a);
    note.appendChild(p);
    note.appendChild(actions);
    frame.appendChild(note);
    var sound = card.querySelector('.clip-sound');
    if (sound) sound.hidden = true;
  }

  function clearPlaceholders() {
    wrap.querySelectorAll('.consent-embed-note').forEach(function (n) { n.parentNode.removeChild(n); });
    cards.forEach(function (card) { var s = card.querySelector('.clip-sound'); if (s) s.hidden = false; });
  }

  function watch() {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) {
        if (en.some(function (x) { return x.isIntersecting; })) { io.disconnect(); load(); }
      }, { rootMargin: '300px 0px' });
      io.observe(wrap);
    } else { load(); }
  }

  function apply() {
    if (consent && consent.allowed('marketing')) { clearPlaceholders(); watch(); }
    else { cards.forEach(placeholder); }
  }

  if (consent) { consent.onChange(apply); }
  else { cards.forEach(placeholder); }
})();
