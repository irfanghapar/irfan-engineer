/* irfan.engineer: the line, the stamps and the small toys. Plain script, no libraries.
   Everything on the page reads fine without this file; it only adds the journey. */
(function () {
  'use strict';

  var D = document, W = window, root = D.documentElement;
  function $(id) { return D.getElementById(id); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || D).querySelectorAll(sel)); }
  function on(el, ev, fn, opt) { if (el) el.addEventListener(ev, fn, opt || false); }
  function mq(q) { return W.matchMedia ? W.matchMedia(q) : { matches: false }; }

  var reduce = mq('(prefers-reduced-motion: reduce)').matches;
  var coarse = mq('(pointer: coarse)').matches;
  var wide = mq('(min-width: 1100px)');
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  function css(name) { return getComputedStyle(root).getPropertyValue(name).trim(); }

  /* ---------- lights and accent ---------- */

  function syncTheme() {
    var dark = root.getAttribute('data-theme') === 'dark', label = dark ? 'Lights on' : 'Lights off';
    $$('[data-lights]').forEach(function (b) {
      if (b.classList.contains('iconbtn')) b.setAttribute('aria-label', label); else b.textContent = label;
    });
    var m = D.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', dark ? '#141311' : '#ffffff');
  }
  $$('[data-lights]').forEach(function (b) {
    on(b, 'click', function () {
      var t = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', t);
      store.set('ie.theme', t);
    });
  });
  if (W.MutationObserver) new MutationObserver(syncTheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  syncTheme();

  function setPen(p, save) {
    if (p && p !== 'orange') root.setAttribute('data-pen', p); else { root.removeAttribute('data-pen'); p = 'orange'; }
    if (save) store.set('ie.pen', p === 'orange' ? null : p);
    $$('.pens button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-pen') === p ? 'true' : 'false'); });
  }
  $$('.pens button').forEach(function (b) { on(b, 'click', function () { setPen(b.getAttribute('data-pen'), true); }); });
  setPen(root.getAttribute('data-pen') || 'orange');

  /* ---------- Kuala Lumpur clock (on the map pin) ---------- */

  function kl(opts, loc) {
    try { opts.timeZone = 'Asia/Kuala_Lumpur'; return new Intl.DateTimeFormat(loc || 'en-MY', opts).format(new Date()); } catch (e) { return ''; }
  }
  function tick() {
    var t = kl({ hour: 'numeric', minute: '2-digit' });
    if (t && $('kltime')) $('kltime').textContent = t;
  }
  tick();
  setInterval(tick, 30000);
  var klHour = parseInt(kl({ hour: '2-digit', hour12: false }, 'en-GB'), 10) % 24;

  /* ---------- hero: rotating role ---------- */

  var roles = ['Full Stack', 'Fintech', 'React & Next.js', 'DevOps'], roleI = 0;
  if (!reduce && $('role')) {
    setInterval(function () {
      var r = $('role');
      /* the word is wiped away and written back in, rather than faded (a half-faded word reads as low contrast) */
      r.classList.add('swap');
      setTimeout(function () { roleI = (roleI + 1) % roles.length; $('roletxt').textContent = roles[roleI]; r.classList.remove('swap'); }, 250);
    }, 2300);
  }

  /* ---------- stops and stamps ---------- */

  var stops = $$('[data-stop]').map(function (el) {
    return { n: +el.getAttribute('data-stop'), el: el, id: el.id, name: el.getAttribute('data-name') || '', line: el.getAttribute('data-say') || '', mark: el.querySelector('.stopmark'), y: 0 };
  }).sort(function (a, b) { return a.n - b.n; });
  var TOTAL = stops.length;
  var got = {};
  (store.get('ie.stamps', []) || []).forEach(function (n) { if (n >= 1 && n <= TOTAL) got[n] = 1; });
  function count() { return Object.keys(got).length; }

  var card = $('card');
  function openCard() {
    if (!card || card.open) return;
    if (card.showModal) card.showModal(); else card.setAttribute('open', '');
    root.classList.add('locked');
  }
  function closeCard() { if (card && card.open) { if (card.close) card.close(); else card.removeAttribute('open'); } root.classList.remove('locked'); }
  on(card, 'close', function () { root.classList.remove('locked'); });
  on(card, 'click', function (e) { if (e.target === card) closeCard(); });
  on($('cardx'), 'click', closeCard);
  on($('cardbtn'), 'click', openCard);
  on($('dockn'), 'click', openCard);
  on($('docktrack'), 'click', openCard);

  /* phones: drag the sheet down to close it */
  (function () {
    var head = $('sheettop'), y0 = null, dy = 0;
    on(head, 'pointerdown', function (e) { if (e.pointerType === 'mouse' || (e.target.closest && e.target.closest('button'))) return; y0 = e.clientY; dy = 0; try { head.setPointerCapture(e.pointerId); } catch (err) {} });
    on(head, 'pointermove', function (e) { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); card.style.transform = 'translateY(' + dy + 'px)'; });
    function end() { if (y0 == null) return; y0 = null; card.style.transform = ''; if (dy > 90) closeCard(); }
    on(head, 'pointerup', end); on(head, 'pointercancel', end);
  })();

  var dotsEl = $('dockdots'), slotsEl = $('slots'), chipRects = $$('#cardbtn rect');
  stops.forEach(function (s, i) {
    var u = D.createElement('u');
    u.style.left = (i / TOTAL * 100) + '%';
    dotsEl.appendChild(u);
    s.dot = u;
    var li = D.createElement('li');
    li.innerHTML = '<a href="#' + s.id + '"><span class="slot"><b>' + s.n + '</b><svg aria-hidden="true"><use href="#ck"/></svg></span><span class="lbl"></span></a>';
    li.querySelector('.lbl').textContent = s.n === 1 ? 'Hello (poke him)' : s.name;
    on(li.querySelector('a'), 'click', closeCard);
    slotsEl.appendChild(li);
    s.slot = li.querySelector('.slot');
  });

  function bump(el) { if (!el) return; el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }

  function paint() {
    var c = count(), full = c === TOTAL;
    stops.forEach(function (s) {
      var has = !!got[s.n];
      if (s.mark) s.mark.classList.toggle('on', has);
      s.el.classList.toggle('got', has);
      s.dot.classList.toggle('on', has);
      s.slot.classList.toggle('on', has);
    });
    /* the four squares on the menu button fill one by one, a square for every three stamps */
    chipRects.forEach(function (r, i) { r.classList.toggle('on', c >= (i + 1) * TOTAL / chipRects.length); });
    $$('[data-count]').forEach(function (el) { el.textContent = c + '/' + TOTAL; });
    $('chipsr').textContent = c + ' of ' + TOTAL + ' stamps collected. Open the stamp card.';
    $('cardn').textContent = c + ' of ' + TOTAL;

    var line = $('resultline'), miss = $('missing');
    $('bigstamp').classList.toggle('full', full);
    $('again').hidden = !full || reduce;
    miss.textContent = '';
    if (full) {
      line.textContent = 'Full card. You came the whole way with me, thank you.';
    } else if (!c) {
      line.textContent = 'No stamps yet. There is one waiting at every stop.';
    } else {
      line.textContent = 'You have ' + c + ' of ' + TOTAL + ' stamps.';
      var left = stops.filter(function (s) { return !got[s.n]; });
      miss.appendChild(D.createTextNode('Still missing: '));
      left.forEach(function (s, i) {
        var a = D.createElement('a');
        a.href = '#' + s.id;
        a.textContent = s.n === 1 ? 'the one you poke him for' : s.name;
        miss.appendChild(a);
        miss.appendChild(D.createTextNode(i < left.length - 1 ? ', ' : '.'));
      });
    }
  }

  var fullPending = false;
  function collect(n) {
    if (got[n]) return false;
    got[n] = 1;
    store.set('ie.stamps', Object.keys(got).map(Number));
    paint();
    bump(stops[n - 1].mark);
    bump(D.querySelector('.chip'));
    bump($('dockn'));
    if (count() === TOTAL) { bump($('bigstamp')); fullPending = true; maybeFireworks(); }
    return true;
  }

  on($('resetcard'), 'click', function () {
    got = {};
    store.set('ie.stamps', []);
    said = {};
    paint();
    closeCard();
  });

  /* ---------- little Irfan: speech, poke, eyes ---------- */

  var heroBuddy = $('hero-buddy'), walker = $('walker'), wbtn = $('wbtn'), wpose = $('wpose'), rider = $('rider');
  var walkTpl = wpose ? wpose.innerHTML : '';
  var roadOn = false, atStart = true, heroBottom = 0, sayT = 0, said = {};

  function say(text, ms) {
    if (!text) return;
    var nearHero = W.pageYOffset < heroBottom - 240;
    if (roadOn ? atStart : nearHero) { $('bubbletxt').textContent = text; return; }
    var el = roadOn ? $('wsay') : $('docksay');
    el.textContent = text;
    el.classList.add('on');
    clearTimeout(sayT);
    sayT = setTimeout(function () { el.classList.remove('on'); }, ms || 2300);
  }

  function hop(el) { if (!el || reduce) return; el.classList.remove('hopping'); void el.getBoundingClientRect(); el.classList.add('hopping'); }

  var pokeLines = ['Scroll down, I’ll walk with you', 'That tickles', 'OK OK, go scroll', 'Still here?', 'You poke a lot'], pokeI = 0, armT = 0;
  function poke() {
    var fresh = collect(1);
    say(fresh ? 'Hi! Stamp no. 1 is yours' : pokeLines[pokeI++ % pokeLines.length], 2300);
    hop(roadOn ? walker : (W.pageYOffset < heroBottom - 240 ? heroBuddy : rider));
    var arm = heroBuddy && heroBuddy.querySelector('.armr');
    if (arm && !roadOn) {
      arm.innerHTML = '<g class="wave"><path class="s" d="M88 84c8-5 12-13 13-24"/><path class="p" d="M108 50l5-5M111 60h7M104 44l1-7"/></g>';
      clearTimeout(armT);
      armT = setTimeout(function () { arm.innerHTML = '<path class="s" d="M88 88c6 4 8 10 7 16"/>'; }, 1800);
    }
  }
  on(heroBuddy, 'click', poke);
  on(wbtn, 'click', poke);
  on(rider, 'click', poke);

  var eyeRaf = 0, eyeX = 0, eyeY = 0;
  on(W, 'pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    eyeX = e.clientX; eyeY = e.clientY;
    if (eyeRaf) return;
    eyeRaf = requestAnimationFrame(function () {
      eyeRaf = 0;
      var host = roadOn ? wbtn : heroBuddy, pup = host && host.querySelector('.pup');
      if (!pup) return;
      var r = host.getBoundingClientRect();
      if (!r.width || r.bottom < 0 || r.top > W.innerHeight) return;
      var dx = eyeX - (r.left + r.width / 2), dy = eyeY - (r.top + r.height * .36), d = Math.sqrt(dx * dx + dy * dy) || 1, k = Math.min(2.2, d / 60);
      pup.setAttribute('transform', 'translate(' + (dx / d * k).toFixed(2) + ' ' + (dy / d * k).toFixed(2) + ')');
    });
  }, { passive: true });

  if (klHour < 6 && $('bubbletxt')) $('bubbletxt').textContent = 'It’s late in KL. Poke me anyway.';

  /* ---------- the line (wide screens) ---------- */

  var layer = $('roadlayer'), basePath = $('roadbase'), walkedPath = $('roadwalked'), road = null;
  var WALK_W = 92, WALK_H = WALK_W * 170 / 120, FEET_AT = .941, FEET = WALK_H * FEET_AT;

  function centre(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2 + W.pageXOffset, y: r.top + r.height / 2 + W.pageYOffset };
  }
  function smooth(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }

  /* from A down to B: straight when they line up, a soft S when they do not */
  function bez(pts, A, B) {
    var dy = B.y - A.y;
    if (dy < 2) { pts.push([B.x, B.y]); return; }
    if (Math.abs(B.x - A.x) < .75) { if (!pts.length) pts.push([A.x, A.y]); pts.push([B.x, B.y]); return; }
    var n = Math.max(16, Math.round(dy / 7)), c = dy * .55, j, t, u;
    for (j = pts.length ? 1 : 0; j <= n; j++) {
      t = j / n; u = 1 - t;
      pts.push([
        u * u * u * A.x + 3 * u * u * t * A.x + 3 * u * t * t * B.x + t * t * t * B.x,
        u * u * u * A.y + 3 * u * u * t * (A.y + c) + 3 * u * t * t * (B.y - c) + t * t * t * B.y
      ]);
    }
  }

  function buildRoad() {
    /* he starts where the hero drawing stands (it is hidden on wide screens, the walker takes its place) */
    var hb = heroBuddy.getBoundingClientRect();
    var F = { x: hb.left + hb.width / 2 + W.pageXOffset, y: hb.top + hb.height * FEET_AT + W.pageYOffset };
    /* the line stops just above the finish marker, so he ends up standing over the flag, not on it */
    var fm = $('finishmark').getBoundingClientRect(), E = { x: fm.left + fm.width / 2 + W.pageXOffset, y: fm.top - 8 + W.pageYOffset };
    var marks = stops.slice(1).map(function (s) { return centre(s.mark); });
    var pts = [], i;
    bez(pts, F, marks[0]);
    for (i = 0; i < marks.length - 1; i++) bez(pts, marks[i], marks[i + 1]);
    bez(pts, marks[marks.length - 1], E);

    var d = '', L = [0], minX = 1e9, maxX = -1e9, p, q;
    for (i = 0; i < pts.length; i++) {
      p = pts[i];
      d += (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1);
      if (i) { q = pts[i - 1]; L[i] = L[i - 1] + Math.sqrt((p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1])); }
      if (p[0] < minX) minX = p[0];
      if (p[0] > maxX) maxX = p[0];
    }
    var x = minX - 60, y = F.y - 30, w = maxX - minX + 120, h = E.y - F.y + 60, len = L[L.length - 1];
    layer.style.left = x + 'px'; layer.style.top = y + 'px'; layer.style.width = w + 'px'; layer.style.height = h + 'px';
    layer.setAttribute('viewBox', x + ' ' + y + ' ' + w + ' ' + h);
    basePath.setAttribute('d', d);
    walkedPath.setAttribute('d', d);
    walkedPath.style.strokeDasharray = len.toFixed(1) + ' ' + (len + 20).toFixed(1);

    function seg(yy) {
      var lo = 0, hi = pts.length - 1, mid;
      while (hi - lo > 1) { mid = (lo + hi) >> 1; if (pts[mid][1] <= yy) lo = mid; else hi = mid; }
      var a = pts[lo], b = pts[hi], t = b[1] - a[1] ? (yy - a[1]) / (b[1] - a[1]) : 0;
      return [lo, Math.max(0, Math.min(1, t))];
    }
    road = {
      y0: F.y, y1: E.y, len: len, s0: Math.max(1, hb.width / WALK_W), shrink: Math.max(60, (marks[0].y - F.y) * .85),
      xAt: function (yy) { var s = seg(yy), a = pts[s[0]], b = pts[Math.min(pts.length - 1, s[0] + 1)]; return a[0] + (b[0] - a[0]) * s[1]; },
      lenAt: function (yy) { var s = seg(yy), i2 = Math.min(L.length - 1, s[0] + 1); return L[s[0]] + (L[i2] - L[s[0]]) * s[1]; }
    };
  }

  /* ---------- scroll: where are we, who gets a stamp ---------- */

  var vh = 0, anchor = 0, docH = 0, yFin = 0, cur = -1, dwell = 0, ticking = false, walkT = 0, posed = null, poseT = 0, pinnedNow = false, prevA = null;
  var navLinks = $$('.nav a').map(function (a) { return { a: a, el: $(a.getAttribute('href').slice(1)), y: 0 }; });
  var dock = $('dock'), bar = $('bar');

  function measure() {
    vh = W.innerHeight;
    anchor = Math.round(vh * (roadOn ? .62 : .5));
    stops.forEach(function (s) { s.y = s.mark ? centre(s.mark).y : 0; });
    yFin = $('finishmark').getBoundingClientRect().top - 8 + W.pageYOffset;
    docH = Math.max(D.body.scrollHeight, root.scrollHeight);
    var hr = $('hello').getBoundingClientRect();
    heroBottom = hr.bottom + W.pageYOffset;
    navLinks.forEach(function (n) { n.y = n.el ? n.el.getBoundingClientRect().top + W.pageYOffset : 1e9; });
  }

  function unpose() { if (!posed) return; posed = null; clearTimeout(poseT); wpose.innerHTML = walkTpl; }
  function strike(s) {
    var src = s.el.querySelector('.spot .pose');
    if (!src || !wpose) return;
    wpose.innerHTML = src.innerHTML;
    posed = s;
    clearTimeout(poseT);
    poseT = setTimeout(unpose, 3600);
  }

  function arrive(i) {
    var s = stops[i], fresh = collect(s.n), sp;
    if (fresh && !reduce) {
      sp = s.el.querySelector('.spot');
      if (sp) { sp.classList.remove('arr'); void sp.getBoundingClientRect(); sp.classList.add('arr'); }
      /* a short buzz on phones that support it, once the visitor has touched the page (browsers block it before that) */
      if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) { try { navigator.vibrate(10); } catch (e) {} }
    }
    if (fresh) say('Stamp ' + count() + '! ' + s.line, 2700);
    else if (!said[i]) say(s.line, 2100);
    said[i] = 1;
    if (roadOn) strike(s);
  }

  function update() {
    ticking = false;
    var sy = W.pageYOffset, maxS = Math.max(0, docH - vh), A = anchor;
    /* on a tall screen his starting spot is above his usual place in the window: he begins there and eases down */
    if (roadOn && road && road.y0 < anchor) A = road.y0 + (anchor - road.y0) * smooth(sy / 360);
    /* near the very bottom the page runs out before the finish reaches him, so he hurries ahead */
    var shortBy = yFin - (maxS + anchor);
    var boost = shortBy > 0 ? shortBy * smooth((sy - (maxS - 520)) / 520) : 0;
    var a = sy + A + boost, c = 0, i;
    for (i = 1; i < TOTAL; i++) if (a >= stops[i].y - 10) c = i;
    var bottom = sy + vh >= docH - 4;
    if (bottom) c = TOTAL - 1;
    /* a stamp is earned by passing its stop while scrolling; a jump (menu link, page load) earns only where you land */
    if (!jumping && prevA != null && Math.abs(a - prevA) < vh * 1.1) {
      for (i = 1; i < TOTAL; i++) {
        var edge = stops[i].y - 10;
        if (!got[stops[i].n] && ((prevA < edge && a >= edge) || (prevA >= edge && a < edge))) arrive(i);
      }
    }
    prevA = a;
    if (c !== cur) {
      cur = c;
      clearTimeout(dwell);
      if (c > 0 && !jumping) dwell = setTimeout(function () { arrive(c); }, reduce ? 0 : 320);
    }
    if (bar) bar.classList.toggle('stuck', sy > 8);

    var now = null;
    navLinks.forEach(function (n) { if (a >= n.y - 10) now = n; });
    navLinks.forEach(function (n) { if (n === now) n.a.setAttribute('aria-current', 'true'); else n.a.removeAttribute('aria-current'); });

    if (roadOn && road) {
      var fy = Math.min(Math.max(a, road.y0), road.y1), pinned = fy === a && boost < .5, fx = road.xAt(fy);
      var kk = 1 + (road.s0 - 1) * (1 - smooth((fy - road.y0) / road.shrink));
      atStart = fy <= road.y0 + 2;
      root.classList.toggle('gone', !atStart);
      pinnedNow = pinned;
      walker.classList.toggle('pin', pinned);
      walker.style.transform = 'translate3d(' + (fx - WALK_W / 2 - (pinned ? W.pageXOffset : 0)).toFixed(1) + 'px,' + ((pinned ? A : fy) - FEET).toFixed(1) + 'px,0)';
      wbtn.style.transform = 'scale(' + kk.toFixed(3) + ')';
      walkedPath.style.strokeDashoffset = (road.len - road.lenAt(fy)).toFixed(1);
      if (posed && Math.abs(a - posed.y) > 190) unpose();
    } else if (dock) {
      /* 0 at the top of the page, 1 at the finish; one dot per stop on the way */
      var P = [anchor], prog = TOTAL;
      for (i = 1; i < TOTAL; i++) P.push(stops[i].y);
      P.push(yFin);
      if (a <= P[0]) prog = 0;
      else for (i = 0; i < P.length - 1; i++) if (a < P[i + 1]) { prog = i + (a - P[i]) / Math.max(1, P[i + 1] - P[i]); break; }
      if (bottom) prog = TOTAL;
      dock.style.setProperty('--pn', (prog / TOTAL).toFixed(4));
      dock.style.setProperty('--p', (prog / TOTAL * 100).toFixed(2) + '%');
      dock.classList.toggle('on', sy > 90);
    }
    if ((a >= yFin - 60 || bottom) && fullPending) maybeFireworks();
  }

  /* following a menu link is a jump, not a walk: no stamps for the stops flown over */
  var jumping = false, jumpT = 0;
  function endJump() { jumping = false; prevA = null; cur = -1; update(); }
  on(D, 'click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (a && a.getAttribute('href').length > 1) { jumping = true; clearTimeout(jumpT); jumpT = setTimeout(endJump, 1500); }
  }, true);

  function onScroll() {
    if (jumping) { clearTimeout(jumpT); jumpT = setTimeout(endJump, 170); }
    var host = roadOn ? (pinnedNow ? walker : null) : dock;
    if (host && !reduce) {
      host.classList.add('walking');
      clearTimeout(walkT);
      walkT = setTimeout(function () { host.classList.remove('walking'); }, 170);
    }
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }

  function rebuild() {
    roadOn = !!wide.matches;
    prevA = null;
    root.classList.toggle('road-on', roadOn);
    measure();
    if (roadOn) { buildRoad(); measure(); } else { road = null; atStart = true; root.classList.remove('gone'); }
    update();
  }
  var rebuildT = 0;
  function rebuildSoon() { clearTimeout(rebuildT); rebuildT = setTimeout(rebuild, 120); }

  on(W, 'scroll', onScroll, { passive: true });
  on(W, 'resize', rebuildSoon);
  on(W, 'orientationchange', rebuildSoon);
  on(W, 'load', rebuild);
  if (wide.addEventListener) wide.addEventListener('change', rebuild); else if (wide.addListener) wide.addListener(rebuild);
  if (D.fonts && D.fonts.ready) D.fonts.ready.then(rebuild);
  if (W.ResizeObserver) new ResizeObserver(rebuildSoon).observe($('main'));

  /* ---------- stop 4: website tabs ---------- */

  var tabs = $$('.tabs [role="tab"]'), siteItems = $$('.sites li');
  /* phones: "All" starts at eight rows, with a button to unfold the rest */
  var siteList = D.querySelector('.sites'), siteMore = D.querySelector('.sitesmore'), narrow = mq('(max-width: 719px)'), unfolded = false, siteF = 'all', FOLD = 8;
  function syncFold() {
    var f = !unfolded && narrow.matches && siteF === 'all' && siteItems.length > FOLD;
    if (siteList) siteList.classList.toggle('fold', f);
    if (siteMore) siteMore.hidden = !f;
  }
  on($('sitesmore'), 'click', function () {
    var rest = siteItems.slice(FOLD);
    unfolded = true;
    if (!reduce) rest.forEach(function (li, i) { li.classList.add('rv', 'rv-row'); li.style.setProperty('--rd', Math.min(i, 12) * 40 + 'ms'); });
    syncFold();
    if (rest[0]) { var a = rest[0].querySelector('a'); if (a) a.focus({ preventScroll: true }); }
    if (reduce) return;
    requestAnimationFrame(function () { requestAnimationFrame(function () { rest.forEach(function (li) { li.classList.add('rv-in'); }); }); });
    setTimeout(function () { rest.forEach(function (li) { li.classList.remove('rv', 'rv-row', 'rv-in'); li.style.removeProperty('--rd'); }); }, 1700);
  });
  if (narrow.addEventListener) narrow.addEventListener('change', syncFold); else if (narrow.addListener) narrow.addListener(syncFold);
  function pick(tab, focus) {
    var f = tab.getAttribute('data-f');
    siteF = f;
    tabs.forEach(function (t) { var sel = t === tab; t.setAttribute('aria-selected', sel ? 'true' : 'false'); t.tabIndex = sel ? 0 : -1; });
    siteItems.forEach(function (li) { li.hidden = !(f === 'all' || li.getAttribute('data-g') === f); });
    $('sitepanel').setAttribute('aria-labelledby', tab.id);
    syncFold();
    if (focus) tab.focus();
  }
  syncFold();
  tabs.forEach(function (t, i) {
    on(t, 'click', function () { pick(t); });
    on(t, 'keydown', function (e) {
      var step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (step) { e.preventDefault(); pick(tabs[(i + step + tabs.length) % tabs.length], true); }
    });
  });

  /* ---------- swipe rows on phones ---------- */

  $$('.railwrap').forEach(function (wrap) {
    var rail = wrap.querySelector('.rail'), cards = Array.prototype.slice.call(rail.children), n = cards.length, label = wrap.querySelector('.railcount'), raf = 0;
    function stepW() { return n > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : rail.clientWidth; }
    function at() { return Math.max(0, Math.min(n - 1, Math.round(rail.scrollLeft / Math.max(1, stepW())))); }
    function go(i) {
      i = Math.max(0, Math.min(n - 1, i));
      var left = i * stepW();
      if (rail.scrollTo) rail.scrollTo({ left: left, behavior: reduce ? 'auto' : 'smooth' }); else rail.scrollLeft = left;
    }
    on(rail, 'scroll', function () {
      if (raf) return;
      raf = requestAnimationFrame(function () { raf = 0; if (label) label.textContent = (at() + 1) + ' / ' + n; });
    }, { passive: true });
    on(wrap.querySelector('[data-prev]'), 'click', function () { go(at() - 1); });
    on(wrap.querySelector('[data-next]'), 'click', function () { go(at() + 1); });
    on(rail, 'keydown', function (e) {
      if (e.target !== rail) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); go(at() + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(at() - 1); }
    });
  });

  /* ---------- stop 3: Fynecta sample chart ---------- */

  (function () {
    var svg = $('fysvg');
    if (!svg) return;
    var seed = 7;
    function rnd() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }
    function draw() {
      var n = 16, x0 = 23, step = 18.3, base = 140, v = 42 + rnd() * 20, out = '', lows = [], highs = [], i, o, c, hi, lo, x, top, ht;
      for (i = 0; i < 4; i++) out += '<path class="fygrid" d="M10 ' + (32 + i * 36) + 'h300"/>';
      for (i = 0; i < n; i++) {
        o = v;
        c = Math.max(14, Math.min(104, o + (rnd() - .44) * 34));
        hi = Math.max(o, c) + 3 + rnd() * 10;
        lo = Math.min(o, c) - 3 - rnd() * 10;
        x = x0 + i * step;
        top = base - Math.max(o, c);
        ht = Math.max(3, Math.abs(c - o));
        out += '<g class="candle ' + (c >= o ? 'cu' : 'cd') + '" style="animation-delay:' + (i * 30) + 'ms"><path d="M' + x.toFixed(1) + ' ' + (base - hi).toFixed(1) + 'V' + (base - lo).toFixed(1) + '"/>' +
          '<rect x="' + (x - 4.5).toFixed(1) + '" y="' + top.toFixed(1) + '" width="9" height="' + ht.toFixed(1) + '" rx="1.5"/></g>';
        lows.push(lo); highs.push(hi);
        v = c;
      }
      /* buy at the lowest low, sell at the highest high after it */
      var b = 0, s2;
      for (i = 1; i < n - 3; i++) if (lows[i] < lows[b]) b = i;
      s2 = b + 1;
      for (i = b + 1; i < n; i++) if (highs[i] > highs[s2]) s2 = i;
      var bx = x0 + b * step, by = base - lows[b] + 5, sx = x0 + s2 * step, sY = base - highs[s2] - 5;
      out += '<g class="candle mk b" style="animation-delay:' + (n * 30 + 80) + 'ms"><path d="M' + bx.toFixed(1) + ' ' + by.toFixed(1) + 'l4.5 7h-9z"/>' +
        '<text x="' + bx.toFixed(1) + '" y="' + Math.min(164, by + 17).toFixed(1) + '" text-anchor="middle">Buy</text></g>';
      out += '<g class="candle mk se" style="animation-delay:' + (n * 30 + 200) + 'ms"><path d="M' + sx.toFixed(1) + ' ' + sY.toFixed(1) + 'l4.5-7h-9z"/>' +
        '<text x="' + sx.toFixed(1) + '" y="' + Math.max(9, sY - 10).toFixed(1) + '" text-anchor="middle">Sell</text></g>';
      svg.innerHTML = out;
    }
    draw();
    on($('fygo'), 'click', function () { seed = (Date.now() % 100000) + 1; draw(); });
  })();

  /* ---------- stop 3: Nota scribble pad ---------- */

  (function () {
    var box = $('nt'), cv = $('ntc'), arm = $('ntarm'), cap = $('ntcap'), sample = $('ntsample');
    if (!box || !cv || !cv.getContext) return;
    var ctx = cv.getContext('2d'), dpr = 1, down = false, last = null, armed = !coarse, w = 0, h = 0, idleT = 0;
    function size() {
      var r = cv.getBoundingClientRect();
      if (!r.width || (Math.abs(r.width - w) < 1 && Math.abs(r.height - h) < 1)) return;
      w = r.width; h = r.height;
      dpr = Math.min(W.devicePixelRatio || 1, 2);
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    }
    function setArmed(v) {
      armed = v;
      box.classList.toggle('idle', !v);
      if (coarse) { arm.hidden = false; arm.textContent = v ? 'Done' : 'Tap to scribble'; cap.textContent = v ? 'Draw with your finger' : 'Go on, scribble a note'; }
    }
    function pos(e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    on(cv, 'pointerdown', function (e) {
      if (!armed) return;
      size();
      down = true;
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
      last = pos(e);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = ctx.fillStyle = css('--pop') || '#f3500f';
      ctx.beginPath(); ctx.arc(last[0], last[1], 1.5, 0, 7); ctx.fill();
      if (sample) sample.style.opacity = '.16';
      clearTimeout(idleT);
      e.preventDefault();
    });
    on(cv, 'pointermove', function (e) {
      if (!down) return;
      var p = pos(e);
      ctx.beginPath(); ctx.moveTo(last[0], last[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
      last = p;
    });
    function up() {
      if (!down) return;
      down = false;
      if (coarse) { clearTimeout(idleT); idleT = setTimeout(function () { setArmed(false); }, 6000); }
    }
    on(cv, 'pointerup', up); on(cv, 'pointercancel', up);
    on(arm, 'click', function () { setArmed(!armed); });
    on($('ntwipe'), 'click', function () { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); if (sample) sample.style.display = 'none'; });
    setArmed(armed);
    size();
  })();

  /* ---------- stop 3: Freedium highlighter ---------- */

  (function () {
    var box = $('fr');
    if (!box) return;
    var color = 'y', lines = $$('.frs', box), dots = $$('.frdot', box);
    function mark(el, c) {
      if (c) { el.setAttribute('data-c', c); el.classList.add('on'); } else { el.removeAttribute('data-c'); el.classList.remove('on'); }
      el.setAttribute('aria-pressed', c ? 'true' : 'false');
    }
    lines.forEach(function (el) {
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-pressed', el.classList.contains('on') ? 'true' : 'false');
      /* same colour again clears the line; another colour repaints it */
      function flip() { mark(el, el.classList.contains('on') && el.getAttribute('data-c') === color ? '' : color); }
      on(el, 'click', flip);
      on(el, 'keydown', function (e) { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); flip(); } });
    });
    dots.forEach(function (d) {
      on(d, 'click', function () {
        color = d.getAttribute('data-c');
        dots.forEach(function (o) { o.setAttribute('aria-pressed', o === d ? 'true' : 'false'); });
      });
    });
    on($('frclear'), 'click', function () { lines.forEach(function (el) { mark(el, ''); }); });
  })();

  /* ---------- say hi: copy the email ---------- */

  on($('copymail'), 'click', function () {
    var btn = this, mail = 'ahmadirfanghapar@gmail.com';
    function done(text) { btn.textContent = text; setTimeout(function () { btn.textContent = 'Copy email'; }, 2000); }
    function ok() { done('Copied'); }
    function fallback() {
      try {
        var r = D.createRange(), sel = W.getSelection();
        r.selectNodeContents(D.querySelector('.addr'));
        sel.removeAllRanges(); sel.addRange(r);
        if (D.execCommand && D.execCommand('copy')) ok(); else done('Selected, now copy it');
      } catch (e) { done('Copy it by hand'); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(mail).then(ok, fallback); else fallback();
  });

  /* ---------- confetti (Champion tag) and fireworks (full card) ---------- */

  function party() {
    if (reduce) return;
    var cols = [css('--pop') || '#f3500f', '#ffd23f', '#3fb6ff', css('--ink') || '#16130f', '#ff5d8f'], i, s, sz;
    for (i = 0; i < 36; i++) {
      s = D.createElement('span');
      s.className = 'conf';
      s.setAttribute('aria-hidden', 'true');
      sz = 6 + Math.random() * 6;
      s.style.width = sz.toFixed(1) + 'px';
      s.style.height = (i % 3 ? sz * 1.6 : sz).toFixed(1) + 'px';
      if (i % 3 === 0) s.style.borderRadius = '50%';
      s.style.background = cols[i % cols.length];
      s.style.left = (Math.random() * 96) + 'vw';
      s.style.animationDuration = (1.6 + Math.random() * 1.8) + 's';
      s.style.animationDelay = (Math.random() * .5) + 's';
      D.body.appendChild(s);
      setTimeout((function (el) { return function () { if (el.parentNode) el.parentNode.removeChild(el); }; })(s), 4300);
    }
  }
  on($('champ'), 'click', party);

  /* ---------- stop 12: ask me directly ---------- */
  /* Nothing is sent from this page. Email hands the question to the visitor's own mail app;
     Instagram copies it, then opens my profile (a profile link cannot carry text). */
  (function () {
    var form = $('askform'), q = $('askq'), note = $('asknote');
    if (!form || !q) return;
    function say(t) { if (note) note.textContent = t; }
    on(form, 'submit', function (e) {
      var t = q.value.replace(/^\s+|\s+$/g, ''), a;
      if (!t) return;
      e.preventDefault();
      a = D.createElement('a');
      a.href = form.getAttribute('action') + '?subject=' + encodeURIComponent('A question from irfan.engineer') + '&body=' + encodeURIComponent(t);
      a.id = 'askmail';
      a.hidden = true;
      D.body.appendChild(a);
      a.click();
      D.body.removeChild(a);
      say('Your mail app should open with the question filled in. If nothing opens, copy the email address in Say hi below.');
    });
    on($('askig'), 'click', function () {
      var t = q.value.replace(/^\s+|\s+$/g, '');
      if (!t || !navigator.clipboard || !navigator.clipboard.writeText) return;
      navigator.clipboard.writeText(t).then(function () { say('Question copied. Tap Message on my profile and paste it.'); }, function () {});
    });
  })();

  var fwBusy = false;
  function fireworks() {
    var cv = $('fw');
    if (reduce || fwBusy || !cv || !cv.getContext) return;
    var r = cv.getBoundingClientRect();
    if (!r.width) return;
    fwBusy = true;
    var dpr = Math.min(W.devicePixelRatio || 1, 2), ctx = cv.getContext('2d'), parts = [], bursts = 0, t0 = performance.now(), last = t0;
    var cols = [css('--pop') || '#f3500f', '#ffd23f', '#3fb6ff', '#ff5d8f', '#ffffff'];
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    function burst() {
      var x = r.width * (.14 + Math.random() * .72), y = r.height * (.12 + Math.random() * .5), n = 44, col = cols[bursts % cols.length], i, a, sp;
      for (i = 0; i < n; i++) { a = Math.PI * 2 * i / n; sp = 80 + Math.random() * 150; parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, col: col }); }
      bursts++;
    }
    function frame(now) {
      var dt = Math.min(.05, (now - last) / 1000), i, p, keep = [];
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, r.width, r.height);
      if (bursts < 8 && now - t0 > bursts * 360) burst();
      for (i = 0; i < parts.length; i++) {
        p = parts[i];
        p.vy += 170 * dt; p.vx *= .985; p.vy *= .985;
        p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * .78;
        if (p.life <= 0) continue;
        ctx.globalAlpha = p.life; ctx.fillStyle = p.col;
        ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, 7); ctx.fill();
        keep.push(p);
      }
      parts = keep;
      ctx.globalAlpha = 1;
      if (parts.length || bursts < 8) requestAnimationFrame(frame); else { ctx.clearRect(0, 0, r.width, r.height); fwBusy = false; }
    }
    requestAnimationFrame(frame);
  }
  function maybeFireworks() {
    if (!fullPending) return;
    var r = $('hi').getBoundingClientRect();
    if (r.top < W.innerHeight * .8 && r.bottom > 0) { fullPending = false; fireworks(); }
  }
  on($('again'), 'click', fireworks);
  if (count() === TOTAL) fullPending = true;

  /* ---------- arrivals: rows, cards and logos come in as you reach them ---------- */
  /* Armed by the first scroll, touch or key, and only for things still below the screen at that moment.
     A page that is just loaded, printed or read by a crawler is never hidden. */
  (function () {
    if (reduce || !W.IntersectionObserver) return;
    var kinds = [['.stop .sh', 'head'], ['.trip li', 'row'], ['.sites li', 'row'], ['.medals li', 'row'], ['.posts li', 'row'], ['.tools li', 'pop'],
      ['.stats li', 'up'], ['.proj', 'card'], ['.cert', 'card'], ['.railwrap', 'up'], ['.about .me', 'card'], ['.ask', 'card'], ['.finish .panel', 'card']];
    var armed = false, io, ALL = ['rv', 'rv-in', 'rv-head', 'rv-row', 'rv-pop', 'rv-up', 'rv-card'];
    /* numbers count up to their value: "RM33k+", "25", "3.95" */
    function countUp(box) {
      var b = box.querySelector('.score b') || (box.matches('.stats li') ? box.querySelector('b') : null), m, end, dec, t0 = 0, full;
      if (!b) return;
      full = b.textContent; m = /^(\D*)(\d+(?:\.\d+)?)(.*)$/.exec(full);
      if (!m) return;
      end = parseFloat(m[2]); dec = (m[2].split('.')[1] || '').length;
      (function step(t) {
        if (!t0) t0 = t;
        var k = Math.min(1, (t - t0) / 950);
        b.textContent = k < 1 ? m[1] + (end * (1 - Math.pow(1 - k, 3))).toFixed(dec) + m[3] : full;
        if (k < 1) requestAnimationFrame(step);
      })(performance.now());
    }
    function show(el, i) {
      var d = Math.min(i, 6) * 55;
      el.style.setProperty('--rd', d + 'ms');
      el.classList.add('rv-in');
      setTimeout(function () { countUp(el); }, d + 120);
      setTimeout(function () { ALL.forEach(function (c) { el.classList.remove(c); }); el.style.removeProperty('--rd'); }, d + 1400);
    }
    function arm() {
      if (armed) return;
      armed = true;
      var vh = W.innerHeight;
      io = new IntersectionObserver(function (es) {
        var seen = es.filter(function (e) { return e.isIntersecting; }).map(function (e) { return e.target; });
        seen.sort(function (a, b) { return a.compareDocumentPosition(b) & 4 ? -1 : 1; });
        seen.forEach(function (el, i) { io.unobserve(el); show(el, i); });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
      kinds.forEach(function (k) {
        $$(k[0]).forEach(function (el) {
          var r = el.getBoundingClientRect();
          if (r.top < vh * 0.97 || (!r.width && !r.height) || el.classList.contains('rv')) return;
          el.classList.add('rv', 'rv-' + k[1]);
          io.observe(el);
        });
      });
    }
    ['scroll', 'touchstart', 'wheel', 'keydown'].forEach(function (e) { on(W, e, arm, { passive: true, once: true }); });
  })();

  /* ---------- housekeeping ---------- */

  /* pause the small loops in drawings that are off screen */
  if (W.IntersectionObserver) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle('off', !e.isIntersecting); });
    }, { rootMargin: '160px' });
    $$('.spot, .walker svg, .buddy svg, #fysvg').forEach(function (s) { io.observe(s); });
  }

  /* the lanyard badge: show the plain photo if it never arrives, and rest it while the hero is off screen */
  (function () {
    var lny = D.querySelector('.lny');
    if (!lny) { setTimeout(function () { if (!D.querySelector('.lny')) root.classList.add('nolan'); }, 1500); return; }
    if (W.IntersectionObserver) {
      new IntersectionObserver(function (es) { lny.style.display = es[0].isIntersecting ? '' : 'none'; }, { rootMargin: '500px' }).observe($('hello'));
    }
  })();

  paint();
  rebuild();
})();
