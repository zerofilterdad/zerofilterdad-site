/* Ask Mini Zero (2026 redesign). Vanilla JS, no dependencies, no paid services.
   - Clicking or tapping Mini Zero (#mz-char) always opens the Ask Mini Zero panel; the X, Escape or
     tapping him again closes it and focus returns to him.
   - Keyword site guide (synonym map + light fuzzy matching), quick links, Tell me a joke, Hear Mini Zero, Stop, Mute.
   - Voice: prerecorded assets/audio/mz-*.mp3 only. One line at a time; every new reply stops the old line,
     even when the new reply has no audio. Nothing plays until the visitor opens the panel or presses a voice button.
     Audio stops when the panel closes or the tab is hidden.
   - Talking motion: while a line plays, the mascot moves with the loudness of the actual audio (Web Audio
     AnalyserNode). This is a rough amplitude prototype, not true mouth shapes; that needs a layered
     animation-ready Mini Zero asset set (pending owner review).
   - Animated puppet (assets/js/mz-puppet.js): loaded only when Mini Zero scrolls into view. Mouth follows
     precomputed Rhubarb mouth shapes plus live loudness; each line has a setup gesture and a punchline reaction.
     If canvas or the asset fails, the old loop video / still image is used.
   - Respects prefers-reduced-motion (no typing effect, no idle float, no loop video, no puppet: static image). */
(function () {
  'use strict';
  var panel = document.getElementById('mz-panel');
  var char = document.getElementById('mz-char');
  if (!panel || !char) { return; }

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasAudio = panel.getAttribute('data-audio') === '1';
  var text = document.getElementById('mz-text');
  var live = document.getElementById('mz-live');
  var link = document.getElementById('mz-link');
  var quick = document.getElementById('mz-quick');
  var form = document.getElementById('mz-form');
  var input = document.getElementById('mz-q');
  var muteBtn = document.getElementById('mz-mute');
  var hearBtn = document.getElementById('mz-hear');
  var jokeBtn = document.getElementById('mz-joke');
  var stopBtn = document.getElementById('mz-stop');
  var closeBtn = document.getElementById('mz-close');
  var avatar = panel.querySelector('.mz-avatar');
  var pup = null;   // window.MZPuppet once loaded

  function ss(k, v) { try { if (v === undefined) { return sessionStorage.getItem(k); } sessionStorage.setItem(k, v); } catch (e) {} return null; }
  function ls(k, v) { try { if (v === undefined) { return localStorage.getItem(k); } localStorage.setItem(k, v); } catch (e) {} return null; }

  var WELCOME = "Yo! Welcome to ZeroFilterDad HQ. Streams, guides, and zero filter. Let's go!";
  var DEST = {
    streaming: { href: '#latest', label: 'Go to the latest streams', audio: 'streaming', text: "Streams? Right over here. Watch live on Twitch or TikTok." },
    schedule:  { href: '/streaming', label: 'See the full schedule', audio: '', text: "Live Fri 8 PM, Sat 9 AM and 7 PM, Sun 9 AM and 7 PM, all CT. Some Sundays are a pop-up stream with no set time." },
    community: { href: '#community', label: 'Join the Discord', audio: '', text: "Pull up a chair. The Discord's right here." },
    beginner:  { href: '#resources', label: 'See creator resources', audio: 'beginner', text: "New to streaming? Start right here with the beginner guide." },
    automation:{ href: '#resources', label: 'See creator resources', audio: 'automation', text: "Automation. Work smarter, not harder. Look right here." },
    consulting:{ href: '/consulting', label: 'Work with me', audio: 'consulting', text: "Need a hand? Book a call, contact for pricing." },
    merch:     { href: '#merch', label: 'Shop merch', audio: 'merch', text: "Merch. Look sharp. The shelf is right here." },
    wwp:       { href: '/about#give-back', label: 'See Give Back', audio: '', text: "Giving back to Wounded Warrior Project. You can still donate on the campaign page." },
    fallback:  { href: null, label: '', audio: 'fallback', text: "Hmm, not sure. Try one of these!" }
  };
  var SYN = {
    schedule: { 2: ['schedule', 'when', 'times', 'calendar', 'weekend', 'weekends', 'saturday', 'sunday', 'friday', 'hours', 'timetable'], 1: ['time', 'live', 'tonight', 'today'] },
    wwp: { 2: ['wwp', 'wounded', 'warrior', 'charity', 'fundraiser', 'donate', 'donation', 'cyber', 'sentinel', 'event', 'veteran', 'veterans', 'military', 'giveback'], 1: ['dj', 'give', 'gives', 'back', 'cause'] },
    streaming: { 2: ['stream', 'streams', 'streaming', 'twitch', 'watch', 'tiktok', 'kick', 'vod', 'clips', 'live'], 1: ['play', 'games', 'gaming', 'video', 'channel'] },
    beginner: { 2: ['beginner', 'beginners', 'start', 'starting', 'setup', 'obs', 'guide', 'guides', 'tutorial', 'learn', 'newbie', 'basics'], 1: ['new', 'how', 'begin', 'gear'] },
    automation: { 2: ['automate', 'automation', 'automations', 'bot', 'bots', 'tools', 'workflow', 'workflows', 'script', 'ai'], 1: ['save', 'faster', 'auto'] },
    consulting: { 2: ['hire', 'consulting', 'consult', 'consultant', 'advisor', 'adviser', 'coach', 'coaching', 'pricing', 'rates', 'book', 'call'], 1: ['help', 'work', 'service', 'services', 'contact'] },
    merch: { 2: ['merch', 'shirt', 'shirts', 'tee', 'hoodie', 'hoodies', 'shop', 'store', 'hat', 'hats', 'sticker', 'stickers', 'buy', 'clothes', 'apparel'], 1: ['gear', 'swag'] }
  };
  var PHRASES = { // multi-word hints: strong boost
    schedule: ['when do you stream', 'live times', 'what time', 'stream times', 'when are you live', 'when do you go live'],
    wwp: ['event time', 'dj cyber sentinel', 'wounded warrior', 'cyber sentinel', 'wounded warrior project'],
    streaming: ['watch live', 'where to watch'],
    beginner: ['get started', 'start streaming', 'new to streaming'],
    consulting: ['book a call', 'work with'],
    automation: ['automate my stream']
  };
  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 1) { return 2; }
    var prev = [], i, j;
    for (j = 0; j <= b.length; j++) { prev[j] = j; }
    for (i = 1; i <= a.length; i++) {
      var cur = [i];
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
      }
      prev = cur;
    }
    return prev[b.length];
  }
  function match(raw) {
    var q = (raw || '').toLowerCase().replace(/[^a-z0-9\s']/g, ' ').replace(/\s+/g, ' ').trim();
    if (!q) { return null; }
    var toks = q.split(' ');
    var best = null, bestScore = 0;
    Object.keys(SYN).forEach(function (dest) {
      var score = 0;
      (PHRASES[dest] || []).forEach(function (p) { if (q.indexOf(p) !== -1) { score += 4; } });
      [2, 1].forEach(function (w) {
        SYN[dest][w].forEach(function (word) {
          toks.forEach(function (t) {
            if (t === word) { score += w; }
            else if (t.length >= 4 && word.length >= 4 && (word.indexOf(t) === 0 || t.indexOf(word) === 0)) { score += w * 0.8; }
            else if (t.length >= 5 && word.length >= 5 && lev(t, word) <= 1) { score += w * 0.7; }
          });
        });
      });
      if (score > bestScore) { bestScore = score; best = dest; }
    });
    return bestScore >= 0.9 ? best : null;
  }
  window.__mzMatch = match;
  SYN.community = { 2: ['discord', 'community', 'server', 'chat', 'join', 'hangout', 'members'], 1: ['friends', 'people', 'talk'] };

  /* ---------- Audio ---------- */
  var muted = ls('mzMuted') === '1';
  var audio = null, actx = null, analyser = null, raf = 0, buf = null;
  function setMuteUI() {
    if (!muteBtn) { return; }
    muteBtn.setAttribute('aria-pressed', String(muted));
    muteBtn.setAttribute('aria-label', muted ? 'Unmute Mini Zero' : 'Mute Mini Zero');
    muteBtn.querySelector('.on').hidden = muted;
    muteBtn.querySelector('.off').hidden = !muted;
  }
  function talking(on) {
    char.classList.toggle('talking', on);
    if (avatar) { avatar.classList.toggle('talking', on); }
    if (stopBtn) { stopBtn.hidden = !on; }
    if (!on) { if (pup) { pup.amp(0); } cancelAnimationFrame(raf); char.style.removeProperty('--amp'); if (avatar) { avatar.style.removeProperty('--amp'); } char.classList.remove('amp'); }
  }
  function stopAudio() {
    if (audio) { audio.pause(); audio.removeAttribute('src'); audio = null; }
    if (pup) { pup.stop(); }
    talking(false);
  }
  function meter() {
    if (!analyser || !audio) { return; }
    analyser.getByteTimeDomainData(buf);
    var sum = 0; for (var i = 0; i < buf.length; i++) { var v = (buf[i] - 128) / 128; sum += v * v; }
    var amp = Math.min(1, Math.sqrt(sum / buf.length) * 4);
    if (pup) { pup.amp(amp); }
    char.style.setProperty('--amp', amp.toFixed(3));
    if (avatar) { avatar.style.setProperty('--amp', amp.toFixed(3)); }
    raf = requestAnimationFrame(meter);
  }
  function play(key, hint) {
    stopAudio();                                   // always stop the previous line first, even if this reply is silent
    if (!hasAudio || muted || !key) { if (pup) { pup.perform(key || hint || 'text', null); } return; }
    var a = new Audio('/assets/audio/mz-' + key + '.mp3');
    audio = a;
    if (pup) { pup.perform(key, a); }
    a.preload = 'auto';
    a.addEventListener('playing', function () {
      if (audio !== a) { return; }
      talking(true);
      if (!reduce && analyser !== false) {
        try {
          var AC = window.AudioContext || window.webkitAudioContext;
          if (AC) {
            if (!actx) { actx = new AC(); analyser = actx.createAnalyser(); analyser.fftSize = 512; buf = new Uint8Array(analyser.fftSize); analyser.connect(actx.destination); }
            if (actx.state === 'suspended') { actx.resume(); }
            actx.createMediaElementSource(a).connect(analyser);
            char.classList.add('amp');
            meter();
          }
        } catch (e) { analyser = false; }
      }
    });
    a.addEventListener('ended', function () { if (audio === a) { talking(false); audio = null; } });
    a.addEventListener('error', function () { if (audio === a) { talking(false); audio = null; } });
    var p = a.play(); if (p && p.catch) { p.catch(function () { if (audio === a) { talking(false); } }); }
  }
  if (hasAudio && muteBtn) {
    muteBtn.hidden = false; setMuteUI();
    muteBtn.addEventListener('click', function () { muted = !muted; ls('mzMuted', muted ? '1' : '0'); setMuteUI(); if (muted) { stopAudio(); } });
  }
  if (hasAudio && hearBtn) {
    hearBtn.hidden = false;
    hearBtn.addEventListener('click', function () { muted = false; ls('mzMuted', '0'); setMuteUI(); speak(WELCOME, 'welcome'); });
  }
  if (stopBtn) { stopBtn.addEventListener('click', stopAudio); }
  document.addEventListener('visibilitychange', function () { if (document.hidden) { stopAudio(); } });

  /* ---------- Bubble ---------- */
  var typeTimer = null;
  function say(msg, opts) {
    opts = opts || {};
    clearInterval(typeTimer);
    live.textContent = msg;
    if (reduce || opts.instant) { text.textContent = msg; text.classList.remove('typing'); text.style.minHeight = ''; return; }
    text.textContent = msg; text.style.minHeight = text.offsetHeight + 'px';
    text.textContent = ''; text.classList.add('typing');
    var i = 0;
    typeTimer = setInterval(function () {
      i++; text.textContent = msg.slice(0, i);
      if (i >= msg.length) { clearInterval(typeTimer); text.classList.remove('typing'); text.style.minHeight = ''; }
    }, 22);
  }
  function speak(msg, key, opts) { link.hidden = true; say(msg, opts || { instant: true }); play(key); }
  var glowTimer = null;
  function point(dest) {
    var d = DEST[dest]; if (!d || !d.href) { return; }
    if (d.href.charAt(0) !== '#') { return; }
    var el = document.querySelector(d.href); if (!el) { return; }
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    el.classList.remove('mz-glow'); void el.offsetWidth; el.classList.add('mz-glow');
    clearTimeout(glowTimer); glowTimer = setTimeout(function () { el.classList.remove('mz-glow'); }, 2800);
  }
  function answer(dest) {
    var d = DEST[dest];
    say(d.text, { instant: true });
    if (d.href) { link.hidden = false; link.href = d.href; link.textContent = d.label + ' \u203A'; } else { link.hidden = true; }
    play(d.audio, dest);
  }
  link.addEventListener('click', function (e) {
    var h = link.getAttribute('href'); if (!h || h.charAt(0) !== '#') { return; }
    e.preventDefault();
    var dest = Object.keys(DEST).filter(function (k) { return DEST[k].href === h; })[0];
    if (window.matchMedia('(max-width:700px)').matches) { close(false); }   // on phones, get the sheet out of the way
    if (dest) { point(dest); }
  });
  quick.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-dest]'); if (!a) { return; }
    e.preventDefault(); answer(a.getAttribute('data-dest'));
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var m = match(input.value);
    answer(m || 'fallback');
  });

  /* ---------- Jokes: only when asked. Lines with a key have a recorded clip; the rest are text-only for now. ---------- */
  var JOKES = [
    { t: "Why did the gamer bring a ladder to reach the next level?", a: 'joke1' },
    { t: "I don't have lag. I have dramatic pauses.", a: 'joke2' },
    { t: "Dad's aim is like Wi-Fi. Sometimes it connects.", a: 'joke3' },
    { t: "I'm not bragging, but I've never once respawned.", a: 'joke4' },
    { t: "I run the automations, so Dad can run his mouth.", a: 'joke5' },
    { t: "What do you call a gnome in a gaming chair? The boss.", a: 'joke6' },
    { t: "Dad asked for a coffee break. I said, never heard of her.", a: 'joke7' },
    { t: "Why are gamers never cold? They're surrounded by fans.", a: 'joke8' },
    { t: "Dad has zero filter. I call that a feature, not a bug.", a: 'joke9' },
    { t: "Respawn timers are just the game telling you to grab a snack.", a: '' },
    { t: "Why did the controller need a vacation? Too many people pushing its buttons.", a: '' },
    { t: "Lag isn't a bug. It's suspense with extra steps.", a: '' },
    { t: "Dad says he's great at multitasking. He can lose two matches at once.", a: '' },
    { t: "My battle plan: run in, panic, call it strategy.", a: '' },
    { t: "I tried to speedrun a nap. Got stuck on the loading screen.", a: '' },
    { t: "Why did the streamer sit on the clock? To finally go live on time.", a: '' },
    { t: "I'm short, but my patch notes are long.", a: '' }
  ];
  function nextJoke() {
    var bag = null, last = ss('mzLast2');
    try { bag = JSON.parse(ss('mzBag2') || 'null'); } catch (e) { bag = null; }
    if (!bag || !bag.length) {
      bag = JOKES.map(function (_, i) { return i; });
      for (var i = bag.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = bag[i]; bag[i] = bag[j]; bag[j] = t; }
      if (last !== null && String(bag[bag.length - 1]) === last) { var k = bag[0]; bag[0] = bag[bag.length - 1]; bag[bag.length - 1] = k; }
    }
    var n = bag.pop(); ss('mzBag2', JSON.stringify(bag)); ss('mzLast2', String(n));
    return n;
  }
  window.__mzJokes = JOKES;
  if (jokeBtn) { jokeBtn.addEventListener('click', function () { var j = JOKES[nextJoke()]; speak(j.t, j.a); }); }

  /* ---------- Open / close ---------- */
  var canPopover = typeof panel.showPopover === 'function';
  function isOpen() { try { return canPopover ? panel.matches(':popover-open') : panel.open; } catch (e) { return panel.open; } }
  function open() {
    if (isOpen()) { return; }
    if (canPopover) { panel.showPopover(); } else { panel.show(); }
    char.setAttribute('aria-expanded', 'true');
    if (!ss('mzWelcomed')) { ss('mzWelcomed', '1'); speak(WELCOME, 'welcome', { instant: false }); }
    setTimeout(function () { (window.matchMedia('(pointer:fine)').matches ? input : closeBtn).focus({ preventScroll: true }); }, 30);
  }
  function close(returnFocus) {
    if (!isOpen()) { return; }
    stopAudio();
    if (canPopover) { panel.hidePopover(); } else { panel.close(); }
    char.setAttribute('aria-expanded', 'false');
    if (returnFocus !== false) { char.focus({ preventScroll: true }); }
  }
  char.addEventListener('click', function () { if (isOpen()) { close(); } else { open(); } });
  closeBtn.addEventListener('click', function () { close(); });
  panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); close(); } });
  panel.addEventListener('cancel', function (e) { e.preventDefault(); close(); });

  /* ---------- Idle loop (existing approved animation), fetched only when visible ---------- */
  var still = char.querySelector('img');
  var vid = document.getElementById('mz-vid');
  function loadPuppet(fallback) {
    var art = char.querySelector('.mz-launch-art');
    var cv = document.createElement('canvas');
    if (!art || !cv.getContext || !cv.getContext('2d') || !window.Promise) { fallback(); return; }
    var sc = document.createElement('script');
    sc.src = '/assets/js/mz-puppet.js?v=1'; sc.async = true;
    sc.onerror = fallback;
    sc.onload = function () {
      var P = window.MZPuppet; if (!P) { fallback(); return; }
      P.load().then(function () {
        cv.className = 'mz-pup'; cv.setAttribute('aria-hidden', 'true');
        art.appendChild(cv);
        if (!P.mount(cv, { cx: 272, bottom: 722, h: 778 })) { cv.remove(); fallback(); return; }
        char.classList.add('has-pup');
        var hero = document.createElement('div'); hero.className = 'mz-hero';
        var stage = document.createElement('canvas'); stage.className = 'mz-stage'; stage.id = 'mz-stage'; stage.setAttribute('aria-hidden', 'true');
        text.parentNode.insertBefore(hero, text); hero.appendChild(stage); hero.appendChild(text);
        P.mount(stage, { cx: 272, bottom: 610, h: 660 });
        panel.classList.add('has-pup');
        pup = P;
      }, function () { cv.remove(); fallback(); });
    };
    document.head.appendChild(sc);
  }
  function loadLoop() {
    if (reduce || !still) { return; }
    function start() { loadPuppet(startLoop); }
    function startLoop() {
      var ua = navigator.userAgent;
      var webkit = /iP(hone|ad|od)/.test(ua) || (/^((?!chrome|android|crios|fxios|edg).)*safari/i.test(ua));
      var canWebm = vid && vid.canPlayType && vid.canPlayType('video/webm; codecs="vp9"');
      if (webkit || !canWebm) { var im = new Image(); im.onload = function () { still.src = im.src; }; im.src = '/assets/img/mini-zero-loop.webp'; return; }
      vid.src = '/assets/img/mini-zero-loop.webm';
      vid.addEventListener('playing', function () { char.classList.add('has-vid'); vid.hidden = false; }, { once: true });
      var p = vid.play(); if (p && p.catch) { p.catch(function () {}); }
    }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) { if (!en[0].isIntersecting) { return; } io.disconnect(); start(); }, { rootMargin: '200px 0px' });
      io.observe(char);
    } else { start(); }
  }
  if (document.readyState === 'complete') { setTimeout(loadLoop, 600); } else { window.addEventListener('load', function () { setTimeout(loadLoop, 600); }); }
})();
