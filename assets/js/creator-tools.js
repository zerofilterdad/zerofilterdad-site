/* Free creator tools. Everything runs in the browser; no input is sent or stored.
   Platform guidance checked January 2, 2027. */
(function (root) {
  'use strict';

  var LIMITS = {
    // X weighted counting: https://help.x.com/en/using-x/how-to-post
    // X weights, emoji and 23-character links: https://raw.githubusercontent.com/twitter/twitter-text/master/config/v3.json
    x: 280,
    // YouTube title and description (angle brackets not allowed): https://developers.google.com/youtube/v3/docs/videos
    youtubeTitle: 100,
    youtubeDescription: 5000,
    // YouTube ignores all hashtags if a video has more than 60: https://support.google.com/youtube/answer/6390658?hl=en
    youtubeHashtags: 60,
    // TikTok video caption, measured in UTF-16 code units: https://developers.tiktok.com/doc/content-posting-api-reference-direct-post
    tiktok: 2200,
    // TikTok photo post title: https://developers.tiktok.com/doc/content-posting-api-reference-photo-post
    tiktokPhotoTitle: 90
  };

  function segments(text) {
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      return Array.from(new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(text), function (s) { return s.segment; });
    }
    return Array.from(text);
  }
  function codepoints(text) { return Array.from(text).length; }
  function emoji(g) {
    if (/\p{Regional_Indicator}/u.test(g) || /^[0-9#*]\uFE0F?\u20E3$/u.test(g)) return true;
    if (/\p{Emoji_Presentation}/u.test(g)) return true;
    return /\p{Extended_Pictographic}/u.test(g) && (g.indexOf('\uFE0F') !== -1 || g.indexOf('\u200D') !== -1);
  }
  function weighted(text) {
    var total = 0;
    segments(text).forEach(function (g) {
      if (emoji(g)) { total += 2; return; }
      Array.from(g).forEach(function (ch) {
        var c = ch.codePointAt(0);
        total += (c <= 4351 || (c >= 8192 && c <= 8205) || (c >= 8208 && c <= 8223) || (c >= 8242 && c <= 8247)) ? 1 : 2;
      });
    });
    return total;
  }
  function urlRegex() {
    return /(^|[^\p{L}\p{N}_@.#\/-])((?:https?:\/\/|www\.)[^\s<>]+|(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:com|net|org|gg|tv|io|co|me|live|app|dev|be|ly|us|uk|ca|info|xyz)(?![\p{L}\p{N}_-])(?:[\/?#][^\s<>]*)?)/giu;
  }
  function replaceUrls(text, fn) {
    return text.replace(urlRegex(), function (all, before, url) {
      var tail = '';
      while (/[.,!?;:'")\]]$/.test(url)) {
        if (url.endsWith(')') && (url.match(/\(/g) || []).length >= (url.match(/\)/g) || []).length) break;
        tail = url.slice(-1) + tail;
        url = url.slice(0, -1);
      }
      return before + fn(url) + tail;
    });
  }
  function xLength(text) {
    var normalized = text.normalize('NFC');
    var re = urlRegex(), m, count = 0, cursor = 0;
    while ((m = re.exec(normalized))) {
      var url = m[2];
      while (/[.,!?;:'")\]]$/.test(url)) {
        if (url.endsWith(')') && (url.match(/\(/g) || []).length >= (url.match(/\)/g) || []).length) break;
        url = url.slice(0, -1);
      }
      var start = m.index + m[1].length;
      count += weighted(normalized.slice(cursor, start)) + 23;
      cursor = start + url.length;
    }
    return count + weighted(normalized.slice(cursor));
  }

  function hashtags(text) {
    var out = [];
    var withoutUrls = replaceUrls(text, function () { return ' '; });
    var re = /(^|[^\p{L}\p{M}\p{N}_&#])#([\p{L}\p{M}\p{N}_]+)/gu;
    var m;
    while ((m = re.exec(withoutUrls))) out.push('#' + m[2]);
    return out;
  }
  function formatHashtags(input, existing) {
    var seen = new Set((existing || []).map(function (h) { return h.toLocaleLowerCase(); }));
    var out = [];
    var groups = input.split(/[,;\n]+/);
    groups.forEach(function (group) {
      group = group.trim();
      if (!group) return;
      var pieces;
      if (group.indexOf('#') !== -1) {
        pieces = [];
        group.split(/(?=#)/).forEach(function (p) {
          p = p.trim();
          if (!p) return;
          if (p.charAt(0) === '#') pieces.push.apply(pieces, p.split(/\s+/));
          else pieces.push(p);
        });
      } else if (/[,;\n]/.test(input)) {
        pieces = [group];
      } else {
        pieces = group.split(/\s+/);
      }
      pieces.forEach(function (p) {
        var words = p.normalize('NFC').replace(/^#+/, '').trim().split(/\s+/);
        var joined = words.map(function (w, i) {
          if (i > 0 && w) {
            var a = segments(w);
            return a[0].toLocaleUpperCase() + a.slice(1).join('');
          }
          return w;
        }).join('').replace(/[^\p{L}\p{M}\p{N}_]/gu, '');
        if (!joined || !/[\p{L}\p{N}]/u.test(joined)) return;
        var tag = '#' + joined, key = tag.toLocaleLowerCase();
        if (!seen.has(key)) { seen.add(key); out.push(tag); }
      });
    });
    return out;
  }
  function cleanLine(s) { return s.trim().replace(/\s+/g, ' '); }
  function cleanBlock(s) {
    return s.replace(/\r\n?/g, '\n').split('\n').map(function (l) { return l.replace(/[^\S\n]+/g, ' ').trim(); }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function formatText(titleInput, captionInput, tagsInput, placement) {
    var title = cleanLine(titleInput);
    var caption = cleanBlock(captionInput);
    var existing = hashtags(title + '\n' + caption);
    var added = formatHashtags(tagsInput, existing);
    var tagText = added.join(' ');
    var body = title + (caption ? '\n\n' + caption : '');
    body = body.trim();
    var post = !tagText ? body : !body ? tagText : placement === 'inline' ? body + ' ' + tagText : body + '\n\n' + tagText;
    var description = !tagText ? caption : !caption ? tagText : placement === 'inline' ? caption + ' ' + tagText : caption + '\n\n' + tagText;
    return { title: title, caption: caption, tags: hashtags(title + '\n' + caption).concat(added), post: post, description: description };
  }
  function shorten(text, limit) {
    var out = '';
    var gs = segments(text.replace(/[<>]/g, ''));
    for (var i = 0; i < gs.length; i++) {
      if (codepoints(out + gs[i]) > limit) break;
      out += gs[i];
    }
    if (out !== text && gs.join('') !== out) {
      var cut = out.lastIndexOf(' ');
      if (cut > limit * 0.6 && text.charAt(out.length) !== ' ') out = out.slice(0, cut);
    }
    return out.trim();
  }

  // OBS: use about 75% of upload speed as a starting point.
  // https://obsproject.com/kb/stream-connection-troubleshooting
  // Twitch H.264 single-stream recommendations, CBR, 2-second keyframes:
  // https://help.twitch.tv/articles/en_US/Knowledge/broadcasting-guidelines
  // Twitch audio (same source): AAC up to 160 kbps. Twitch 480p and 360p values below are fallback estimates.
  // YouTube H.264 live ranges: https://support.google.com/youtube/answer/2853702?hl=en
  // YouTube stereo audio: 128 kbps; CBR; keyframes every 2 seconds, never more than 4.
  var PRESETS = {
    '1080-60': { w: 1920, h: 1080, fps: 60, twitch: 6000, ytMin: 6000, ytRec: 17000 },
    '1080-30': { w: 1920, h: 1080, fps: 30, twitch: 4500, ytMin: 5000, ytRec: 14000 },
    '720-60': { w: 1280, h: 720, fps: 60, twitch: 4500, ytMin: 3000, ytRec: 8000 },
    '720-30': { w: 1280, h: 720, fps: 30, twitch: 3000, ytMin: 3000, ytRec: 8000 },
    '480-30': { w: 854, h: 480, fps: 30, twitch: 1500, ytMin: 400, ytRec: 4000 },
    '360-30': { w: 640, h: 360, fps: 30, twitch: 800, ytMin: 400, ytRec: 4000 }
  };
  function recommend(platform, upload, fps, maxHeight) {
    if (!isFinite(upload) || upload <= 0 || upload > 10000) return { error: 'Enter your upload speed in Mbps, from more than 0 up to 10,000.' };
    var destinations = platform === 'both' ? ['twitch', 'youtube'] : [platform];
    // For fast motion, keep 60 fps by lowering resolution before lowering frame rate.
    var order = fps === 60
      ? ['1080-60', '720-60', '1080-30', '720-30', '480-30', '360-30']
      : ['1080-30', '720-30', '480-30', '360-30'];
    var budget = Math.floor(upload * 1000 * 0.75);
    var platformsCount = destinations.length;
    // Split the upload budget evenly for direct multistreaming.
    var each = Math.floor(budget / platformsCount);
    for (var i = 0; i < order.length; i++) {
      var p = PRESETS[order[i]];
      if (p.h > maxHeight) continue;
      var outputs = [];
      var ok = true;
      for (var j = 0; j < destinations.length; j++) {
        var d = destinations[j];
        var audio = d === 'twitch' ? 160 : 128;
        var available = each - audio;
        var minimum, maximum;
        if (d === 'youtube') {
          minimum = p.ytMin; maximum = p.ytRec;
        } else {
          maximum = p.twitch;
          // Lower values below the Twitch preset are accepted only down to 80% of it.
          minimum = Math.round(p.twitch * 0.8);
        }
        if (available < minimum) { ok = false; break; }
        var video = Math.min(maximum, available);
        if (video < maximum) {
          var rounded = Math.floor(video / 100) * 100;
          if (rounded >= minimum) video = rounded;
        }
        outputs.push({ platform: d, video: Math.floor(video), audio: audio, minimum: minimum, maximum: maximum });
      }
      if (ok) {
        var total = outputs.reduce(function (s, o) { return s + o.video + o.audio; }, 0);
        return { width: p.w, height: p.h, fps: p.fps, outputs: outputs, total: total, budget: budget, gbPerHour: total * 3600 / 8 / 1000000 };
      }
    }
    return { error: 'This upload speed is too low for the settings in this tool. Try fewer streaming platforms or a connection with a higher upload speed.' };
  }

  // Safe areas. Ad placements are conservative guides; organic app layouts vary by device and caption.
  // YouTube thumbnails: https://support.google.com/youtube/answer/72431?hl=en
  // YouTube Shorts / vertical ads: https://support.google.com/google-ads/answer/9128498?hl=en
  // Google diagram: 1080 x 1920; top 288, bottom 672, left 48, right 192.
  // TikTok In-Feed Standard LTR template: https://ads.tiktok.com/help/article/tiktok-auction-in-feed-ads?lang=en
  // Official 720 x 1280 file measured directly: top 160, sides 80, bottom 440;
  // right-hand controls take another 120 from y=560 to y=840.
  var ZONES = {
    youtube: {
      name: 'YouTube thumbnail', w: 1280, h: 720,
      safe: [[64, 36], [1216, 36], [1216, 608], [1040, 608], [1040, 684], [64, 684]],
      duration: [1040, 608, 176, 76],
      note: 'YouTube recommends 3840 × 2160 pixels (16:9), with a minimum width of 640 pixels. This overlay is an approximate guide: a 5% outer margin and the bottom-right duration badge. YouTube does not publish fixed pixel margins for standard thumbnails.',
      text: 'Approximate guide: keep important text at least 5% in from the edges and away from the bottom-right corner, where YouTube shows the video length.'
    },
    shorts: {
      name: 'YouTube Shorts', w: 1080, h: 1920,
      safe: [[48, 288], [888, 288], [888, 1248], [48, 1248]],
      note: 'YouTube recommends 2160 × 3840 pixels (9:16) for Shorts thumbnails, with a minimum height of 640 pixels. This overlay follows Google’s safe area for vertical video ads, which also covers Shorts. Regular Shorts can look different depending on the phone and caption.',
      text: 'At 1080 × 1920: keep clear of the top 288 pixels, bottom 672 pixels, left 48 pixels and right 192 pixels.'
    },
    tiktok: {
      name: 'TikTok', w: 1080, h: 1920,
      safe: [[120, 240], [960, 240], [960, 840], [780, 840], [780, 1260], [120, 1260]],
      note: 'TikTok recommends vertical 9:16 video of at least 540 × 960 pixels for In-Feed ads. This overlay follows TikTok’s In-Feed Standard left-to-right ad template. Regular TikTok posts can look different depending on the phone, caption length and added buttons.',
      text: 'At 1080 × 1920: keep clear of the top 240 pixels, bottom 660 pixels and 120 pixels on each side. On the right side, keep clear of 300 pixels between 840 and 1,260 pixels from the top, where the action buttons are.'
    }
  };

  // Time zones: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat
  // IANA time zone data, supplied by the browser: https://www.iana.org/time-zones
  var formatters = {};
  function wallParts(ms, tz) {
    if (!formatters[tz]) formatters[tz] = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
    });
    var o = {};
    formatters[tz].formatToParts(new Date(ms)).forEach(function (p) { if (p.type !== 'literal') o[p.type] = Number(p.value); });
    return o;
  }
  function wallUTC(ms, tz) {
    var p = wallParts(ms, tz);
    var d = new Date(0);
    d.setUTCFullYear(p.year, p.month - 1, p.day);
    d.setUTCHours(p.hour, p.minute, p.second, 0);
    return d.getTime();
  }
  function parseWall(date, time) {
    var d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || '');
    var t = /^(\d{2}):(\d{2})(?::\d{2})?$/.exec(time || '');
    if (!d || !t) return null;
    var y = +d[1], m = +d[2], day = +d[3], h = +t[1], min = +t[2];
    if (y < 1900 || y > 2100 || m < 1 || m > 12 || day < 1 || day > 31 || h > 23 || min > 59) return null;
    var dt = new Date(0);
    dt.setUTCFullYear(y, m - 1, day); dt.setUTCHours(h, min, 0, 0);
    if (dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== day) return null;
    return dt.getTime();
  }
  function resolveTime(wall, tz) {
    var offsets = new Set();
    [-48, -24, -12, 0, 12, 24, 48].forEach(function (h) {
      var t = wall + h * 3600000;
      offsets.add(wallUTC(t, tz) - t);
    });
    var found = [];
    offsets.forEach(function (o) {
      var t = wall - o;
      if (wallUTC(t, tz) === wall && found.indexOf(t) === -1) found.push(t);
    });
    return found.sort(function (a, b) { return a - b; });
  }

  var api = { LIMITS: LIMITS, segments: segments, xLength: xLength, hashtags: hashtags, formatHashtags: formatHashtags,
    formatText: formatText, shorten: shorten, recommend: recommend, ZONES: ZONES, parseWall: parseWall, resolveTime: resolveTime };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;

  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (n) { return Number(n).toLocaleString('en-US'); };
  function el(tag, text, cls) {
    var e = document.createElement(tag);
    if (text !== undefined && text !== null) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }
  var announceTimer;
  function announce(text) {
    clearTimeout(announceTimer);
    announceTimer = setTimeout(function () { var a = $('t-announce'); if (a) a.textContent = text; }, 600);
  }
  function setStatus(id, text, error) {
    var e = $(id);
    if (e.textContent !== text) e.textContent = text;
    e.classList.toggle('t-error', !!error);
    if (error) announce(text);
  }
  function radio(name) {
    var c = document.querySelector('input[name="' + name + '"]:checked');
    return c ? c.value : '';
  }
  async function copy(text, statusId, target) {
    if (!text) { setStatus(statusId, 'There is nothing to copy yet.'); return; }
    try {
      if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(text);
      setStatus(statusId, 'Copied.');
      announce('Copied.');
    } catch (e) {
      if (target && target.select) { target.focus(); target.select(); }
      setStatus(statusId, 'Copying is blocked by your browser. Select the text and copy it manually.', true);
    }
  }

  var draft = $('t-draft');
  if (draft && (location.hostname !== 'zerofilterdad.com')) draft.hidden = false;
  document.querySelectorAll('.t-controls').forEach(function (f) { f.disabled = false; });

  var container = document.querySelector('[data-tool]');
  if (!container) return;
  var tool = container.getAttribute('data-tool');
  var form = container.querySelector('form');
  if (form) form.addEventListener('submit', function (e) { e.preventDefault(); });
  if (form) form.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && !['checkbox', 'radio', 'file', 'button'].includes(e.target.type)) e.preventDefault();
  });

  if (tool === 'text') {
    var current;
    var updateText = function () {
      current = formatText($('t-title').value, $('t-caption').value, $('t-tags').value, radio('placement'));
      $('t-post').value = current.post;
      $('t-description').value = current.description;
      var any = !!(current.title || current.caption || current.post);
      var angle = /[<>]/;
      var rows = [
        ['yt-title', 'YouTube title', codepoints(current.title), LIMITS.youtubeTitle, angle.test(current.title) ? 'Remove < and > from the title.' : ''],
        ['x', 'X post', xLength(current.post), LIMITS.x, ''],
        ['tiktok', 'TikTok video caption', current.post.length, LIMITS.tiktok, ''],
        ['yt-description', 'YouTube description', codepoints(current.description), LIMITS.youtubeDescription, angle.test(current.description) ? 'Remove < and > from the description.' : ''],
        ['tiktok-photo', 'TikTok photo post title', current.title.length, LIMITS.tiktokPhotoTitle, '']
      ];
      var list = $('t-counts');
      list.replaceChildren();
      var bad = [];
      rows.forEach(function (r) {
        var li = el('li', null, 't-count');
        li.setAttribute('data-count', r[0]);
        var head = el('div', null, 't-count-head');
        head.append(el('span', r[1]), el('strong', fmt(r[2]) + ' / ' + fmt(r[3])));
        var bar = el('progress'); bar.max = r[3]; bar.value = Math.min(r[2], r[3]);
        bar.setAttribute('aria-label', r[1] + ' length');
        var state;
        var over = r[2] > r[3];
        if (!any) state = 'No text entered';
        else if (over) state = fmt(r[2] - r[3]) + ' over the limit';
        else state = 'Within the limit · ' + fmt(r[3] - r[2]) + ' left';
        if (any && r[4]) state += ' · ' + r[4];
        var isBad = any && (over || !!r[4]);
        if (isBad) { li.classList.add('is-bad'); bad.push(r[1]); }
        li.append(head, bar, el('p', state, 't-count-state'));
        list.append(li);
      });
      var n = current.tags.length;
      var hs = n + (n === 1 ? ' hashtag' : ' hashtags') + ' in total.';
      if (any) hs += n > LIMITS.youtubeHashtags
        ? ' YouTube ignores every hashtag when a video has more than 60. Remove ' + (n - 60) + '.'
        : ' YouTube ignores all hashtags if there are more than 60.';
      setStatus('t-hashtag-status', any ? hs : '', any && n > 60);
      $('t-shorten').hidden = !(codepoints(current.title) > 100 || angle.test(current.title));
      announce(any ? (bad.length ? 'Check: ' + bad.join(', ') + '.' : 'All platforms are within their limits.') : '');
    };
    form.addEventListener('input', function () { $('t-copy-status').textContent = ''; updateText(); });
    form.addEventListener('change', updateText);
    $('t-shorten').addEventListener('click', function () {
      $('t-title').value = shorten(cleanLine($('t-title').value), 100);
      updateText(); $('t-title').focus();
      setStatus('t-copy-status', 'Title shortened for YouTube. The full post now uses the shorter title.');
    });
    $('t-copy-title').addEventListener('click', function () { copy(current.title, 't-copy-status', null); });
    $('t-copy-post').addEventListener('click', function () { copy(current.post, 't-copy-status', $('t-post')); });
    $('t-copy-description').addEventListener('click', function () { copy(current.description, 't-copy-status', $('t-description')); });
    $('t-clear').addEventListener('click', function () {
      ['t-title', 't-caption', 't-tags'].forEach(function (id) { $(id).value = ''; });
      $('t-copy-status').textContent = ''; updateText(); $('t-title').focus();
    });
    updateText();
  }

  if (tool === 'image') {
    var canvas = $('t-canvas'), ctx = canvas.getContext('2d');
    var image = null, file = null, sequence = 0;
    var draw = function () {
      var key = radio('image-platform'), z = ZONES[key];
      canvas.width = z.w; canvas.height = z.h;
      canvas.classList.toggle('t-vertical', z.h > z.w);
      $('t-zone-note').textContent = z.note;
      $('t-zone-size').textContent = z.text;
      ctx.fillStyle = '#05080d'; ctx.fillRect(0, 0, z.w, z.h);
      if (image) {
        var iw = image.naturalWidth, ih = image.naturalHeight;
        var scale = radio('image-fit') === 'fit' ? Math.min(z.w / iw, z.h / ih) : Math.max(z.w / iw, z.h / ih);
        var dw = iw * scale, dh = ih * scale;
        ctx.drawImage(image, (z.w - dw) / 2, (z.h - dh) / 2, dw, dh);
      }
      if ($('t-overlay').checked) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, z.w, z.h);
        z.safe.forEach(function (p, i) { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
        ctx.closePath();
        ctx.fillStyle = 'rgba(120, 0, 30, ' + (Number($('t-opacity').value) / 100) + ')';
        ctx.fill('evenodd');
        ctx.beginPath();
        z.safe.forEach(function (p, i) { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
        ctx.closePath();
        ctx.lineWidth = key === 'youtube' ? 5 : 7;
        ctx.strokeStyle = '#ffffff'; ctx.stroke();
        ctx.setLineDash([18, 12]); ctx.strokeStyle = '#19afff'; ctx.stroke();
        ctx.setLineDash([]);
        if (z.duration) {
          var d = z.duration;
          ctx.fillStyle = '#101820'; ctx.fillRect(d[0], d[1], d[2], d[3]);
          ctx.fillStyle = '#ffffff'; ctx.font = '700 36px Inter, Arial, sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('12:34', d[0] + d[2] / 2, d[1] + d[3] / 2);
        }
        var labelSize = key === 'youtube' ? 26 : 34;
        ctx.font = '700 ' + labelSize + 'px Inter, Arial, sans-serif';
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        var label = 'Safe area';
        var lx = z.safe[0][0] + 18, ly = z.safe[0][1] + 18;
        ctx.fillStyle = 'rgba(5, 12, 22, .85)';
        ctx.fillRect(lx - 8, ly - 6, ctx.measureText(label).width + 16, labelSize + 16);
        ctx.fillStyle = '#ffffff'; ctx.fillText(label, lx, ly);
        ctx.restore();
      }
      $('t-opacity-value').textContent = $('t-opacity').value + '%';
      canvas.setAttribute('aria-label', (image ? 'Your image' : 'Empty frame') + ' shown as ' + z.name + ($('t-overlay').checked ? ', with the safe area outlined and other areas shaded' : ', without the overlay'));
      if (image && file) {
        var notes = [image.naturalWidth + ' × ' + image.naturalHeight + ' pixels · ' + (file.size / 1000000).toFixed(2) + ' MB · ' + file.type.replace('image/', '').replace('jpeg', 'JPG').toUpperCase()];
        var ratio = image.naturalWidth / image.naturalHeight, target = z.w / z.h;
        if (Math.abs(ratio / target - 1) > 0.01) {
          notes.push('The image is not ' + (key === 'youtube' ? '16:9' : '9:16') + '. ' + (radio('image-fit') === 'fit' ? 'The whole image is shown with bars around it.' : 'The image is cropped at the center to fill the frame.'));
        } else notes.push('The aspect ratio matches ' + z.name + '.');
        if (key === 'youtube' && image.naturalWidth < 640) notes.push('The image is narrower than YouTube’s minimum width of 640 pixels.');
        if (key === 'shorts' && image.naturalHeight < 640) notes.push('The image is shorter than YouTube’s minimum height of 640 pixels.');
        if (key === 'tiktok' && (image.naturalWidth < 540 || image.naturalHeight < 960)) notes.push('The image is smaller than TikTok’s 540 × 960 minimum for vertical In-Feed video.');
        if (key !== 'tiktok' && file.type === 'image/webp') notes.push('YouTube recommends JPG or PNG for custom thumbnails.');
        setStatus('t-image-info', notes.join(' '));
      } else setStatus('t-image-info', 'Choose an image to see it here.');
      $('t-download').disabled = !image;
      $('t-image-clear').disabled = !image && !file;
    };
    var load = function (f) {
      if (!f) return;
      var id = ++sequence;
      var fail = function (msg) {
        image = null; file = null; $('t-file').value = '';
        draw(); setStatus('t-image-error', msg, true);
      };
      setStatus('t-image-error', '');
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) { fail('Choose a JPG, PNG or WebP image.'); return; }
      if (f.size > 50 * 1000000) { fail('That image is larger than 50 MB. Choose a smaller file.'); return; }
      var url = URL.createObjectURL(f);
      var next = new Image();
      next.onload = function () {
        URL.revokeObjectURL(url);
        if (id !== sequence) return;
        if (next.naturalWidth * next.naturalHeight > 100000000) { fail('That image has too many pixels to open here. Choose a smaller image.'); return; }
        image = next; file = f; draw(); announce('Image opened.');
      };
      next.onerror = function () {
        URL.revokeObjectURL(url);
        if (id === sequence) fail('This image could not be opened. Choose another JPG, PNG or WebP file.');
      };
      next.src = url;
    };
    $('t-file').addEventListener('change', function () { load(this.files[0]); });
    form.addEventListener('change', function (e) { if (e.target.id !== 't-file') draw(); });
    $('t-opacity').addEventListener('input', draw);
    var drop = $('t-drop');
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('is-dragging'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('is-dragging'); }); });
    drop.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files.length) load(e.dataTransfer.files[0]); });
    $('t-image-clear').addEventListener('click', function () {
      sequence++; image = null; file = null; $('t-file').value = '';
      setStatus('t-image-error', ''); draw(); $('t-file').focus();
    });
    $('t-download').addEventListener('click', function () {
      if (!image) return;
      var key = radio('image-platform');
      canvas.toBlob(function (blob) {
        if (!blob) { setStatus('t-image-error', 'The image could not be saved. Try again.', true); return; }
        var url = URL.createObjectURL(blob);
        var a = el('a'); a.href = url; a.download = key + '-safe-zone.png';
        document.body.append(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      }, 'image/png');
    });
    draw();
  }

  if (tool === 'obs') {
    var obsText = '';
    var updateObs = function () {
      var raw = $('t-upload').value.trim().replace(',', '.');
      var result = $('t-obs-result');
      result.replaceChildren(); obsText = '';
      $('t-obs-copy').disabled = true;
      if (!raw) {
        $('t-upload').removeAttribute('aria-invalid');
        setStatus('t-obs-status', 'Enter your upload speed to get OBS settings.');
        return;
      }
      var upload = /^\d*\.?\d+$|^\d+\.$/.test(raw) ? Number(raw) : NaN;
      var r = recommend(radio('obs-platform'), upload, Number(radio('obs-fps')), Number($('t-obs-max').value));
      if (r.error) {
        $('t-upload').setAttribute('aria-invalid', 'true');
        setStatus('t-obs-status', r.error, true); return;
      }
      $('t-upload').removeAttribute('aria-invalid');
      if (r.fps < Number(radio('obs-fps'))) {
        setStatus('t-obs-status', 'Recommended frame rate is ' + r.fps + ' fps for this connection. See the output below.');
      } else setStatus('t-obs-status', 'Use these starting settings and test before going live.');
      var lines = [];
      result.append(el('p', r.width + ' × ' + r.height + ' at ' + r.fps + ' fps', 't-big'));
      lines.push('Output resolution: ' + r.width + 'x' + r.height, 'Frame rate: ' + r.fps + ' fps');
      r.outputs.forEach(function (o) {
        var name = o.platform === 'twitch' ? 'Twitch' : 'YouTube';
        var dl = el('dl', null, 't-details');
        dl.append(el('dt', name + ' video bitrate'), el('dd', fmt(o.video) + ' Kbps'));
        dl.append(el('dt', name + ' audio bitrate'), el('dd', fmt(o.audio) + ' Kbps'));
        result.append(dl);
        lines.push(name + ' video bitrate: ' + o.video + ' Kbps', name + ' audio bitrate: ' + o.audio + ' Kbps');
      });
      var common = el('dl', null, 't-details');
      [['Encoder', 'H.264 (x264 or your hardware H.264 encoder)'], ['Rate control', 'CBR'], ['Keyframe interval', '2 seconds'],
       ['Total upload used', fmt(r.total) + ' Kbps (' + (r.total / 1000).toFixed(2) + ' Mbps)'],
       ['Budget at 75% of upload', fmt(r.budget) + ' Kbps'], ['Data sent per hour', r.gbPerHour.toFixed(2) + ' GB']].forEach(function (p) {
        common.append(el('dt', p[0]), el('dd', p[1])); lines.push(p[0] + ': ' + p[1]);
      });
      result.append(common);
      if (r.height < 720) result.append(el('p', 'Your connection only supports a lower resolution here. Lower resolutions use general starting values rather than a published Twitch preset.', 't-hint'));
      if (radio('obs-platform') === 'both') result.append(el('p', 'This assumes your computer sends a separate stream to each platform. The upload budget is split evenly between them.', 't-hint'));
      obsText = lines.join('\n');
      $('t-obs-copy').disabled = false;
      announce('OBS settings: ' + r.width + ' by ' + r.height + ' at ' + r.fps + ' frames per second.');
    };
    form.addEventListener('input', function () { $('t-copy-status').textContent = ''; updateObs(); });
    form.addEventListener('change', updateObs);
    $('t-obs-copy').addEventListener('click', function () { copy(obsText, 't-copy-status', null); });
    updateObs();
  }

  if (tool === 'time') {
    var zones = Array.from(document.querySelectorAll('input[name="target-zone"]')).map(function (c) { return { id: c.value, label: c.getAttribute('data-label'), input: c }; });
    var local = '';
    try { local = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    var addLocal = function (select) {
      if (!local) return;
      if (!Array.from(select.options).some(function (o) { return o.value === local; })) {
        var o = el('option', 'Your time zone (' + local.replace(/_/g, ' ') + ')'); o.value = local; select.append(o);
      }
    };
    addLocal($('t-source'));
    var now = new Date();
    var today = wallParts(now.getTime(), 'America/Chicago');
    $('t-date').value = String(today.year).padStart(4, '0') + '-' + String(today.month).padStart(2, '0') + '-' + String(today.day).padStart(2, '0');

    var dateFmt = function (t, tz, opts) { return new Intl.DateTimeFormat('en-US', Object.assign({ timeZone: tz }, opts)).format(new Date(t)); };
    var dayKey = function (t, tz) { var p = wallParts(t, tz); return Date.UTC(p.year, p.month - 1, p.day); };
    var timeText = '';
    var updateTime = function () {
      var results = $('t-time-results'); results.replaceChildren(); timeText = '';
      $('t-time-copy').disabled = true;
      var source = $('t-source').value;
      var wall = parseWall($('t-date').value, $('t-time').value);
      if (wall === null) {
        $('t-overlap').hidden = true;
        setStatus('t-time-status', 'Enter a valid date between 1900 and 2100 and a start time.', true); return;
      }
      var selected = zones.slice();
      if (local && $('t-local').checked && !selected.some(function (z) { return z.id === local; })) {
        selected.unshift({ id: local, label: 'Your time zone (' + local.replace(/_/g, ' ') + ')', input: $('t-local') });
      }
      selected = selected.filter(function (z) { return z.input.checked; });
      var first = resolveTime(wall, source);
      $('t-overlap').hidden = first.length < 2;
      var weeks = $('t-weekly').checked ? 4 : 1;
      var messages = [], copied = [];
      for (var w = 0; w < weeks; w++) {
        var wk = wall + w * 7 * 86400000;
        var found = resolveTime(wk, source);
        if (!found.length) {
          messages.push(dateFmt(wk, 'UTC', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) + ': this time does not exist in the selected time zone because the clocks move forward. Choose another time.');
          continue;
        }
        var t = found.length > 1 && radio('overlap') === 'second' ? found[1] : found[0];
        if (found.length > 1) messages.push('On ' + dateFmt(t, source, { month: 'long', day: 'numeric' }) + ', this time happens twice because the clocks move back. Showing the ' + (radio('overlap') === 'second' ? 'second' : 'first') + ' occurrence.');
        var group = el('div', null, 't-week');
        var heading = dateFmt(t, source, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
        group.append(el('h3', heading));
        copied.push(heading);
        var ul = el('ul', null, 't-times');
        selected.forEach(function (z) {
          var li = el('li');
          var label = el('span', z.label, 't-zone-label');
          var value = el('span', null, 't-zone-value');
          var tm = dateFmt(t, z.id, { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
          var dt = dateFmt(t, z.id, { weekday: 'short', month: 'short', day: 'numeric' });
          var diff = Math.round((dayKey(t, z.id) - dayKey(t, source)) / 86400000);
          var suffix = diff === 1 ? ' (next day)' : diff === -1 ? ' (previous day)' : diff ? ' (' + (diff > 0 ? '+' : '') + diff + ' days)' : '';
          value.append(el('strong', tm), el('span', dt + suffix));
          li.setAttribute('data-zone', z.id);
          li.append(label, value); ul.append(li);
          copied.push(z.label + ': ' + dt + ', ' + tm);
        });
        group.append(ul); results.append(group); copied.push('');
      }
      if (!selected.length) messages.push('Select at least one time zone to show converted times.');
      setStatus('t-time-status', messages.join(' '), first.length === 0);
      if (selected.length && results.children.length) {
        timeText = copied.join('\n').trim(); $('t-time-copy').disabled = false;
      }
    };
    form.addEventListener('input', function () { $('t-copy-status').textContent = ''; updateTime(); });
    form.addEventListener('change', updateTime);
    $('t-time-copy').addEventListener('click', function () { copy(timeText, 't-copy-status', null); });
    updateTime();
  }
})(typeof window !== 'undefined' ? window : globalThis);
