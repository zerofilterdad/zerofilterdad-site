/* Mini Zero cut-out puppet (2026). Canvas 2D, no dependencies, no paid services.
   Layers are cut from the front view of Brook's Tripo turntable render (assets/mz/mz-puppet.webp).
   - Idle: breathing, blinking, slight sway.
   - Talking: mouth shapes precomputed with Rhubarb Lip Sync (assets/mz/mz-visemes.json), played against
     audio.currentTime and scaled by live loudness from mini-zero.js's AnalyserNode. Falls back to loudness only.
   - Gestures: each line is tagged with a setup gesture and a punchline reaction.
   Loaded only on demand by mini-zero.js; never runs under prefers-reduced-motion. */
(function () {
  'use strict';
  var META = {"size":[543,720],"pv":{"shL":[170,338],"shR":[380,338],"elL":[120,402.8],"elR":[428,402.8],"neck":[272,288],"mouth":[272,243],"eyeL":[223.5,175.5],"eyeR":[323.5,175.5],"feet":[272,700]},
    "r":{"torso":[0,0,341,449,94,262],"head":[343,0,267,422,140,9],"jaw":[612,0,229,187,158,244],"upR":[843,0,91,157,373,282],"upL":[936,0,93,156,82,282],"foL":[0,451,148,154,9,376],"foR":[150,451,147,150,388,381],"stache":[299,451,103,31,221,213],"brow":[404,451,195,25,176,127]}};
  var PV = META.pv, R = META.r, D2R = Math.PI / 180, JAW = 20;
  // gesture plan per audio key: [setup, punchline reaction]
  var PLAN = {
    welcome: ['wave', 'armsOut'], hello: ['wave', 'nod'],
    streaming: ['point', 'nod'], beginner: ['point', 'nod'], automation: ['point', 'nod'], merch: ['point', 'nod'],
    consulting: ['point', 'nod'], wwp: ['nod', 'armsOut'], fallback: ['think', 'shrug'],
    joke1: ['tilt', 'armsOut'], joke2: ['shrug', 'armsOut'], joke3: ['point', 'shrug'], joke4: ['nod', 'laugh'],
    joke5: ['point', 'laugh'], joke6: ['tilt', 'armsOut'], joke7: ['shrug', 'laugh'], joke8: ['tilt', 'armsOut'],
    joke9: ['shrug', 'laugh'], text: ['tilt', 'laugh']
  };
  // Rhubarb shapes -> [open 0..1, width 0..1]
  var SHAPE = { X: [0, .8], A: [0, .85], B: [.22, 1], C: [.55, 1], D: [1, 1.05], E: [.6, .7], F: [.3, .55], G: [.14, .9], H: [.42, .9] };
  function env(t, a) { return Math.min(1, t / (a || .25)); }
  var G = {
    idle: function () { return {}; },
    wave: function (t) { return { rR: 105, eR: 28 + 24 * Math.sin(t * 13.5), hr: 3, br: .5, ln: 1 }; },
    point: function (t) { var k = env(t, .3); return { rR: 72 * k, eR: -10, hr: 4 * k, br: .3, ln: 1.2 * k }; },
    shrug: function (t) { var k = env(t, .25); return { rL: 16 * k, rR: 16 * k, eL: 62 * k, eR: 62 * k, hr: -6 * k, hy: -3 * k, br: 1, bo: -3 * Math.max(0, Math.sin(Math.min(t, .6) * 5.2)) }; },
    laugh: function (t) { var s = Math.sin(t * 25); return { rL: -20, rR: -20, eL: -14, eR: -14, hr: -5 + 2.5 * s, hy: -3, bo: -3.2 * Math.abs(s), sq: .65, br: .2, ln: 0 }; },
    nod: function (t) { var s = t < 1.4 ? Math.max(0, Math.sin(t * 14)) : 0; return { hy: 5 * s, hs: 1 - .025 * s, br: .35, rL: -4, rR: -4 }; },
    tilt: function (t) { var k = env(t, .35); return { hr: 7 * k, hy: -1, br: .7 * k, rL: 6 * k, eL: 20 * k }; },
    armsOut: function (t) { var k = env(t, .22); return { rL: 50 * k, rR: 50 * k, eL: -12, eR: -12, br: 1, hy: -3, bo: -3 * Math.max(0, Math.sin(Math.min(t, .6) * 5.2)) }; },
    think: function (t) { var k = env(t, .35); return { rR: 22 * k, eR: 105 * k, hr: 5 * k, br: .8 * k, ln: -1 }; }
  };
  var REST = { rL: -12, rR: -12, eL: 6, eR: 6, hr: 0, hy: 0, hs: 1, br: 0, bo: 0, ln: 0, sq: 0 };
  var st = {}; Object.keys(REST).forEach(function (k) { st[k] = REST[k]; });
  var img = null, vis = null, ready = null, views = [], raf = 0, last = 0, T0 = performance.now();
  var mouth = { o: 0, w: .85 }, amp = 0, ampS = 0, blink = 0, nextBlink = 1.5, blinkT = -1;
  var perf = null; // {audio, cues, punch, plan, t0, end}

  function load() {
    if (ready) { return ready; }
    ready = new Promise(function (res, rej) {
      var im = new Image(); im.decoding = 'async';
      im.onload = function () { img = im; res(); };
      im.onerror = function () { rej(new Error('atlas')); };
      im.src = '/assets/mz/mz-puppet.webp?v=1';
      fetch('/assets/mz/mz-visemes.json?v=1').then(function (r) { return r.json(); }).then(function (j) {
        vis = {}; Object.keys(j).forEach(function (k) {
          var c = [], m, re = /([A-HX])(\d+)/g; while ((m = re.exec(j[k].c))) { c.push([+m[2] / 100, m[1]]); }
          vis[k] = { d: j[k].d, p: j[k].p, c: c };
        });
      }).catch(function () { vis = {}; });
    });
    return ready;
  }
  function mount(canvas, view) {
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) { return null; }
    var v = { c: canvas, ctx: ctx, view: view, on: true, w: 0, h: 0 };
    views.push(v);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { v.on = en[0].isIntersecting; kick(); }).observe(canvas);
    }
    kick();
    return v;
  }
  function cueAt(cues, t) {
    var s = 'X'; for (var i = 0; i < cues.length && cues[i][0] <= t; i++) { s = cues[i][1]; }
    return s;
  }
  function perform(key, audio) {
    var p = PLAN[key] || PLAN.text, v = vis && vis[key];
    perf = { audio: audio || null, cues: v ? v.c : null, punch: v ? v.p : 1.5, plan: p, t0: now(), dur: v ? v.d : 3.2, done: false };
    if (audio) {
      var a = audio;
      a.addEventListener('ended', function () { if (perf && perf.audio === a) { perf.end = now(); } });
    }
    kick();
  }
  function stop() { perf = null; amp = 0; kick(); }
  function now() { return (performance.now() - T0) / 1000; }
  function kick() { if (!raf && img) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function anyOn() { for (var i = 0; i < views.length; i++) { if (views[i].on) { return true; } } return false; }

  function tick(ms) {
    raf = 0;
    if (document.hidden || !anyOn()) { return; }
    var dt = Math.min(.05, (ms - last) / 1000); last = ms;
    var t = now(), tgt = {}, k, g = null, gt = 0, talkOpen = 0, talkW = .85, speaking = false;
    Object.keys(REST).forEach(function (k2) { tgt[k2] = REST[k2]; });
    // idle sway + breathing
    tgt.rL += 2 * Math.sin(t * 1.3); tgt.rR += 2 * Math.sin(t * 1.3 + 1.7); tgt.hr += 1.4 * Math.sin(t * .8);
    if (perf) {
      var lt = t - perf.t0, at = perf.audio ? perf.audio.currentTime : lt;
      var punch = perf.punch, endT = perf.end ? (t - perf.end) : -1;
      if (!perf.audio && lt > perf.dur) { endT = lt - perf.dur; }
      if (endT > 1.6) { perf = null; }
      else {
        if (at < punch && endT < 0) { g = G[perf.plan[0]]; gt = at; } else { g = G[perf.plan[1]]; gt = endT >= 0 ? (perf.audio ? perf.audio.duration - punch : perf.dur - punch) + endT : at - punch; }
        speaking = perf.audio && !perf.audio.paused && endT < 0;
        if (speaking) {
          var sh = perf.cues ? SHAPE[cueAt(perf.cues, at + .11)] : null;
          var a = Math.min(1, Math.max(amp, ampS) * 1.7);
          if (sh) { talkOpen = sh[0] * (amp > 0 ? (.55 + .55 * a) : 1); talkW = sh[1]; if (sh[0] === 0 && a > .5 && !perf.cues.length) { talkOpen = a; } }
          else { talkOpen = a; }
          tgt.hr += 2.2 * ampS * Math.sin(t * 5.3); tgt.hy -= 2.2 * ampS; tgt.br += .5 * ampS;
          tgt.beat = ampS;
        }
      }
    }
    if (g) { var gp = g(gt); for (k in gp) { if (k === 'rL' || k === 'rR' || k === 'eL' || k === 'eR' || k === 'hr' || k === 'ln') { tgt[k] = gp[k] + (tgt[k] - REST[k]) * .4; } else { tgt[k] = gp[k]; } } }
    if (tgt.beat) { if (!g || !/wave|point|think/.test(perf.plan[at < perf.punch ? 0 : 1])) { tgt.rR += 9 * tgt.beat; tgt.eR += 14 * tgt.beat; } tgt.rL += 5 * tgt.beat; delete tgt.beat; }
    var kf = 1 - Math.exp(-dt * 9);
    for (k in tgt) { st[k] += (tgt[k] - st[k]) * kf; }
    var km = 1 - Math.exp(-dt * (talkOpen > mouth.o ? 34 : 20));
    mouth.o += (Math.min(1, talkOpen) - mouth.o) * km; mouth.w += (talkW - mouth.w) * km;
    ampS += (amp - ampS) * (1 - Math.exp(-dt * 14));
    // blink
    if (blinkT < 0 && t > nextBlink) { blinkT = t; nextBlink = t + 1.8 + Math.random() * 3.4 + (Math.random() < .18 ? -1.5 : 0); }
    if (blinkT >= 0) { var bt = (t - blinkT) / .16; blink = bt < .5 ? bt * 2 : Math.max(0, 2 - bt * 2); if (bt >= 1) { blinkT = -1; blink = 0; } }
    for (var i = 0; i < views.length; i++) { if (views[i].on) { draw(views[i], t); } }
    raf = requestAnimationFrame(tick);
  }
  function part(ctx, n, dx, dy) { var r = R[n]; ctx.drawImage(img, r[0], r[1], r[2], r[3], r[4] + (dx || 0), r[5] + (dy || 0), r[2], r[3]); }
  function rot(ctx, p, deg) { ctx.translate(p[0], p[1]); ctx.rotate(deg * D2R); ctx.translate(-p[0], -p[1]); }
  function arm(ctx, s) {
    var L = s === 'L', sg = L ? 1 : -1;
    ctx.save(); rot(ctx, PV['sh' + s], sg * st['r' + s]);
    ctx.save(); rot(ctx, PV['el' + s], sg * st['e' + s]); part(ctx, 'fo' + s); ctx.restore();
    part(ctx, 'up' + s); ctx.restore();
  }
  function lids(ctx, e, b) {
    if (b <= .02) { return; }
    var cx = e[0], cy = e[1], rx = 25, ry = 17, h = ry * 2 * Math.min(1, b);
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
    var gr = ctx.createLinearGradient(0, cy - ry, 0, cy - ry + h);
    gr.addColorStop(0, 'rgb(112,78,66)'); gr.addColorStop(1, 'rgb(214,160,132)');
    ctx.fillStyle = gr; ctx.fillRect(cx - rx, cy - ry, rx * 2, h);
    ctx.strokeStyle = 'rgba(48,26,20,.9)'; ctx.lineWidth = 2.2; ctx.beginPath();
    ctx.moveTo(cx - rx, cy - ry + h - 1); ctx.quadraticCurveTo(cx, cy - ry + h + 3 * (1 - b), cx + rx, cy - ry + h - 1); ctx.stroke();
    ctx.restore();
  }
  function mouthDraw(ctx, o, w) {
    if (o < .02) { return; }
    var d = o * JAW, m = PV.mouth, rx = 24 * w * (.75 + .25 * o), ry = d * .55 + 1.4, cy = m[1] + d * .5 - .5;
    ctx.save(); ctx.beginPath(); ctx.ellipse(m[0], cy, rx, ry, 0, 0, Math.PI * 2); ctx.closePath();
    ctx.fillStyle = '#1d0708'; ctx.fill(); ctx.clip();
    ctx.fillStyle = '#8a3036'; ctx.beginPath(); ctx.ellipse(m[0], cy + ry * .75, rx * .62, ry * .55, 0, 0, Math.PI * 2); ctx.fill();
    if (o > .25) { ctx.fillStyle = '#ece4da'; ctx.fillRect(m[0] - rx * .7, cy - ry, rx * 1.4, Math.min(5, ry * .32)); }
    ctx.restore();
  }
  function draw(v, t) {
    var c = v.c, dpr = Math.min(2.5, window.devicePixelRatio || 1);
    var cw = c.clientWidth, ch = c.clientHeight; if (!cw || !ch) { return; }
    if (v.w !== cw || v.h !== ch) { v.w = cw; v.h = ch; c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); }
    var vw = v.view, s = ch / vw.h, x0 = vw.cx - (cw / s) / 2, y0 = vw.bottom - vw.h, ctx = v.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.width, c.height);
    if (vw.bg) { ctx.fillStyle = vw.bg; ctx.fillRect(0, 0, c.width, c.height); }
    ctx.setTransform(dpr * s, 0, 0, dpr * s, -x0 * dpr * s, -y0 * dpr * s);
    ctx.imageSmoothingQuality = 'high';
    var f = PV.feet, br = 1 + .007 * Math.sin(t * 2.1);
    ctx.save(); ctx.translate(f[0], f[1]); ctx.rotate((st.ln + .5 * Math.sin(t * .9)) * D2R); ctx.scale(1, br); ctx.translate(-f[0], -f[1] + st.bo);
    arm(ctx, 'L'); arm(ctx, 'R');
    part(ctx, 'torso');
    ctx.save(); var n = PV.neck; ctx.translate(n[0], n[1]); ctx.rotate(st.hr * D2R); ctx.translate(0, st.hy + (br - 1) * -120); ctx.scale(1, st.hs); ctx.translate(-n[0], -n[1]);
    part(ctx, 'head');
    mouthDraw(ctx, mouth.o, mouth.w);
    part(ctx, 'stache', 0, -mouth.o * 1.5);
    part(ctx, 'jaw', 0, mouth.o * JAW);
    var b = Math.max(blink, st.sq * .5);
    lids(ctx, PV.eyeL, b); lids(ctx, PV.eyeR, b);
    part(ctx, 'brow', 0, -st.br * 4.5);
    ctx.restore(); ctx.restore();
  }
  document.addEventListener('visibilitychange', kick);
  window.MZPuppet = {
    load: load, mount: mount, perform: perform, stop: stop,
    amp: function (a) { amp = a; },
    pose: function (n) { perf = { audio: null, cues: null, punch: 99, plan: [n, n], t0: now(), dur: 99 }; kick(); },
    state: function () { return { mouth: mouth.o, width: mouth.w, gesture: perf ? perf.plan : null, at: perf && perf.audio ? perf.audio.currentTime : null, st: st, blink: blink }; }
  };
})();
