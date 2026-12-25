/* Lanyard badge for the homepage sidebar.
   The photo card hangs on a strap from the top of the screen. Drag it, throw it,
   tap it to flip. No libraries: a small rope simulation on a canvas plus a CSS 3D card. */
(function () {
  'use strict';

  var CFG = {
    name: 'Irfan Ghapar',
    role: 'Software Engineer · DevOps',
    site: 'irfan.engineer',
    email: 'ahmadirfanghapar@gmail.com',
    place: 'Kuala Lumpur, MY',
    strapText: 'irfan.engineer',
    photo: '/wp-content/themes/irfanghapar/images/avatar/avatar-full.png',
    signature: '/wp-content/themes/irfanghapar/images/section/signature-1.png',
    logo: '/wp-content/themes/irfanghapar/images/logo/logo-1.svg'
  };

  var sidebar = document.querySelector('.left-sidebar');
  var slot = sidebar && sidebar.querySelector('.image');
  var avatar = slot && slot.querySelector('.avatar');
  if (!slot || !avatar || !window.requestAnimationFrame) return;
  var cv = document.createElement('canvas');
  var ctx = cv.getContext && cv.getContext('2d');
  if (!ctx) return;

  var heading = sidebar.querySelector('.heading');
  var pill = sidebar.querySelector('.heading .box-status');
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- markup ---------- */

  function barcode(str) {
    var x = 0, out = '';
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      for (var j = 0; j < 3; j++) {
        var bw = ((c >> j) & 1) + 1;
        var gap = ((c >> (j + 3)) & 1) + 1;
        out += '<rect x="' + x + '" y="0" width="' + bw + '" height="20"/>';
        x += bw + gap;
      }
    }
    return '<svg class="lny-barcode" viewBox="0 0 ' + x + ' 20" preserveAspectRatio="none" fill="currentColor" aria-hidden="true">' + out + '</svg>';
  }

  var clipSvg =
    '<svg class="lny-clip" viewBox="0 0 100 22" aria-hidden="true">' +
      '<defs>' +
        '<linearGradient id="lnyMetal" x1="0" x2="1"><stop offset="0" stop-color="#7d7d7d"/><stop offset=".38" stop-color="#f4f4f4"/><stop offset=".62" stop-color="#b5b5b5"/><stop offset="1" stop-color="#6a6a6a"/></linearGradient>' +
        '<linearGradient id="lnyMetalV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ececec"/><stop offset="1" stop-color="#858585"/></linearGradient>' +
      '</defs>' +
      '<circle cx="50" cy="3.4" r="2.6" fill="none" stroke="url(#lnyMetal)" stroke-width="1.4"/>' +
      '<rect x="48.9" y="5.8" width="2.2" height="3.6" fill="url(#lnyMetal)"/>' +
      '<rect x="41.5" y="9" width="17" height="6.2" rx="1.4" fill="url(#lnyMetal)"/>' +
      '<rect x="43.2" y="10.3" width="13.6" height=".9" rx=".45" fill="rgba(255,255,255,.6)"/>' +
      '<rect x="43.4" y="14.8" width="13.2" height="6.4" rx="1" fill="url(#lnyMetalV)"/>' +
    '</svg>';

  var root = document.createElement('div');
  root.className = 'lny';
  cv.className = 'lny-strap';
  cv.setAttribute('aria-hidden', 'true');

  var badge = document.createElement('div');
  badge.className = 'lny-badge';
  badge.tabIndex = 0;
  badge.setAttribute('role', 'button');
  badge.setAttribute('aria-label', 'ID badge for ' + CFG.name + '. Drag it around, or press to flip it.');
  badge.innerHTML =
    clipSvg +
    '<div class="lny-card">' +
      '<div class="lny-face lny-front">' +
        '<span class="lny-slot"></span>' +
        '<div class="lny-top"><img class="lny-logo" src="' + CFG.logo + '" alt=""><span>' + CFG.site + '</span></div>' +
        '<img class="lny-photo" src="' + CFG.photo + '" alt="' + CFG.name + '" draggable="false">' +
        '<div class="lny-shade"></div>' +
        '<div class="lny-bottom">' +
          '<img class="lny-sig" src="' + CFG.signature + '" alt="" draggable="false">' +
          '<div class="lny-role">' + CFG.role + '</div>' +
          '<div class="lny-foot"><span class="lny-dot"></span><span>' + CFG.place + '</span></div>' +
        '</div>' +
        '<i class="lny-sheen"></i>' +
      '</div>' +
      '<div class="lny-face lny-back">' +
        '<span class="lny-slot"></span>' +
        '<img class="lny-blogo" src="' + CFG.logo + '" alt="">' +
        '<div class="lny-bname">' + CFG.name + '</div>' +
        '<div class="lny-bline">' + CFG.email + '</div>' +
        '<div class="lny-bline is-dim">Based in ' + CFG.place + '</div>' +
        barcode(CFG.site) +
        '<div class="lny-hint">Tap to flip back</div>' +
        '<i class="lny-sheen"></i>' +
      '</div>' +
    '</div>';

  root.appendChild(cv);
  root.appendChild(badge);
  document.body.appendChild(root);
  var card = badge.querySelector('.lny-card');

  /* ---------- geometry ---------- */

  var RATIO = 1.42;      // card height / width
  var CLIP = 0.14;       // ring top to card top, in card widths
  var N = 14;            // rope segments
  var GRAV = 3600;       // px/s^2
  var DT = 1 / 120;
  var ITER = 14;
  var AIR = 0.9955;
  var BOUNCE = 0.2;
  var PIVOT = 0.035;     // friction at the clip

  var G = { W: 300, H: 426, clipH: 42, strapW: 22, d: 255, ax: 0, ay: 0, ropeLen: 200, fixed: true };
  var dpr = 1, vw = 0, vh = 0;

  function measure() {
    var avW = parseFloat(getComputedStyle(avatar).maxWidth) || 320;
    var innerW = slot.clientWidth || avW;
    var W = Math.min(avW, innerW);
    var H = W * RATIO;
    G.fixed = getComputedStyle(sidebar).position === 'fixed';
    sidebar.classList.add('lny-on');

    var gap = heading ? parseFloat(getComputedStyle(heading).marginBottom) || 0 : 0;
    if (G.fixed) {
      var others = sidebar.scrollHeight - slot.offsetHeight;
      var room = window.innerHeight - 32 - others - Math.max(0, W * CLIP + 6 - gap);
      if (H > room) {
        H = Math.max(room, W * 0.72 * RATIO);
        W = H / RATIO;
      }
    }
    G.W = W;
    G.H = H;
    G.clipH = W * CLIP;
    G.strapW = Math.max(14, W * 0.074);
    G.d = G.clipH + H / 2;

    sidebar.style.setProperty('--lny-slot-h', H.toFixed(1) + 'px');
    sidebar.style.setProperty('--lny-slot-mt', Math.max(0, G.clipH + 6 - gap).toFixed(1) + 'px');
    root.style.setProperty('--lny-w', W.toFixed(1) + 'px');

    dpr = Math.min(window.devicePixelRatio || 1, 2);
    vw = window.innerWidth;
    vh = window.innerHeight;
    cv.width = Math.round(vw * dpr);
    cv.height = Math.round(vh * dpr);
    glyphW = {};
  }

  // where the ring should hang at rest, and where the strap is tied
  var rest = { x: 0, y: 0 };
  function readRest() {
    var r = slot.getBoundingClientRect();
    rest.x = r.left + r.width / 2;
    rest.y = r.top - G.clipH;
    G.ax = rest.x;
    G.ay = G.fixed ? -30 : sidebar.getBoundingClientRect().top - 60;
    G.ropeLen = Math.max(40, rest.y - G.ay);
  }

  /* ---------- simulation ---------- */

  var pts = [];
  for (var i = 0; i <= N; i++) pts.push({ x: 0, y: 0, px: 0, py: 0, w: i === 0 ? 0 : 1 });
  var P = pts[N];
  var C = { x: 0, y: 0, px: 0, py: 0, w: 0.35 };

  var psi = 0, psiV = 0, psiBase = 0;   // card turn around its vertical axis (deg)
  var drag = null;
  var intro = null;                     // falling anchor during the drop-in
  var lastMove = 0;
  var bounceCool = 0;
  var lastAx = null, lastAy = null;

  function setPoint(p, x, y) { p.x = p.px = x; p.y = p.py = y; }

  function placeRest() {
    var seg = G.ropeLen / N;
    for (var i = 0; i <= N; i++) setPoint(pts[i], G.ax, G.ay + i * seg);
    setPoint(C, G.ax, G.ay + G.ropeLen + G.d);
    psi = psiBase;
    psiV = 0;
    intro = null;
  }

  function placeIntro() {
    var L = G.ropeLen, bunch = 0.5;
    var shift = -(G.ay + L * bunch + G.d + G.H / 2) - 40;
    var top = G.ay + shift;
    for (var i = 0; i <= N; i++) {
      var t = i / N;
      setPoint(pts[i], G.ax + Math.sin(t * Math.PI) * L * 0.1 + t * L * 0.03, top + t * L * bunch);
    }
    var a = -3 * Math.PI / 180;
    setPoint(C, P.x + Math.sin(a) * G.d, P.y + Math.cos(a) * G.d);
    psi = psiBase + 60;
    psiV = 0;
    intro = { y: top, v: 0 };
  }

  function integrate(p) {
    var vx = (p.x - p.px) * AIR, vy = (p.y - p.py) * AIR;
    var sp = vx * vx + vy * vy;
    if (sp > 4900) { var k = 70 / Math.sqrt(sp); vx *= k; vy *= k; }
    p.px = p.x; p.py = p.y;
    p.x += vx;
    p.y += vy + GRAV * DT * DT;
  }

  // mode 0: keep exact length, 1: no longer than len (strap can go slack), 2: no shorter than len
  function link(a, b, len, mode, stiff) {
    var dx = b.x - a.x, dy = b.y - a.y;
    var dist = Math.sqrt(dx * dx + dy * dy) || 1e-6;
    if (mode === 1 && dist <= len) return;
    if (mode === 2 && dist >= len) return;
    var ws = a.w + b.w;
    if (!ws) return;
    var k = (dist - len) / dist / ws * stiff;
    a.x += dx * k * a.w; a.y += dy * k * a.w;
    b.x -= dx * k * b.w; b.y -= dy * k * b.w;
  }

  function holdDrag() {
    var dx = C.x - P.x, dy = C.y - P.y;
    var len = Math.sqrt(dx * dx + dy * dy) || 1e-6;
    var ux = dx / len, uy = dy / len;
    var t = drag.t;
    var gx = P.x + dx * t + uy * drag.gx;
    var gy = P.y + dy * t - ux * drag.gx;
    var a = 1 - t, b = t;
    var den = a * a * P.w + b * b * C.w;
    if (den < 1e-6) return;
    var lx = (drag.tx - gx) / den, ly = (drag.ty - gy) / den;
    P.x += a * P.w * lx; P.y += a * P.w * ly;
    C.x += b * C.w * lx; C.y += b * C.w * ly;
  }

  function step() {
    var seg = G.ropeLen / N;
    var anchor = pts[0];

    if (intro) {
      intro.v += GRAV * DT;
      intro.y += intro.v * DT;
      if (intro.y >= G.ay) intro = null;
    }
    anchor.x = anchor.px = G.ax;
    anchor.y = anchor.py = intro ? intro.y : G.ay;

    for (var i = 1; i <= N; i++) integrate(pts[i]);
    integrate(C);
    var cvx = C.x - C.px, cvy = C.y - C.py;

    if (drag) {
      // keep the grab point inside the strap's reach
      var reach = (G.ropeLen + Math.max(0, drag.t) * G.d + Math.abs(drag.gx)) * 1.3;
      var ddx = drag.rx - anchor.x, ddy = drag.ry - anchor.y;
      var dd = Math.sqrt(ddx * ddx + ddy * ddy);
      var s = dd > reach ? reach / dd : 1;
      drag.tx = anchor.x + ddx * s;
      drag.ty = anchor.y + ddy * s;
    }

    for (var k = 0; k < ITER; k++) {
      for (i = 0; i < N; i++) link(pts[i], pts[i + 1], seg, 1, 1);
      for (i = 0; i < N - 1; i++) link(pts[i], pts[i + 2], seg * 1.5, 2, 0.35);
      link(P, C, G.d, 0, 1);
      if (drag) holdDrag();
    }

    // a little bounce when the strap snaps tight (once per catch, along the strap)
    if (bounceCool > 0) bounceCool -= DT;
    else if (!drag) {
      var ix = (C.x - C.px) - cvx, iy = (C.y - C.py) - cvy;
      var sx = C.x - anchor.x, sy = C.y - anchor.y;
      var sl = Math.sqrt(sx * sx + sy * sy) || 1;
      var inward = -(ix * sx + iy * sy) / sl;
      if (inward > 6) {
        C.px += sx / sl * inward * BOUNCE;
        C.py += sy / sl * inward * BOUNCE;
        bounceCool = 0.3;
      }
    }

    // friction at the clip: calm the card's own wobble around the ring
    if (!drag) {
      var ax_ = C.x - P.x, ay_ = C.y - P.y;
      var al = Math.sqrt(ax_ * ax_ + ay_ * ay_) || 1;
      ax_ /= al; ay_ /= al;
      var rvx = (C.x - C.px) - (P.x - P.px), rvy = (C.y - C.py) - (P.y - P.py);
      var along = rvx * ax_ + rvy * ay_;
      var pxv = rvx - along * ax_, pyv = rvy - along * ay_;
      C.px += pxv * PIVOT; C.py += pyv * PIVOT;
    }

    // turn around the vertical axis: spring to the current face, lean into sideways motion
    var vx = (C.x - C.px) / DT;
    var lean = drag || Math.abs(vx) > 40 ? Math.max(-22, Math.min(22, -vx * 0.012)) : 0;
    var tgt = psiBase + lean;
    var near = tgt + 360 * Math.round((psi - tgt) / 360);
    psiV += (-70 * (psi - near) - 9.2 * psiV) * DT;
    psi += psiV * DT;

    var m = 0;
    for (i = 1; i <= N; i++) m = Math.max(m, Math.abs(pts[i].x - pts[i].px) + Math.abs(pts[i].y - pts[i].py));
    m = Math.max(m, Math.abs(C.x - C.px) + Math.abs(C.y - C.py));
    lastMove = m + Math.abs(psiV) * 0.01 + Math.abs(psi - near) * 0.05;
  }

  /* ---------- drawing ---------- */

  var glyphW = {};
  var strapColor = '#FF6900';
  var strapEdge = '#B84400';

  function strapFont() { return '600 ' + (G.strapW * 0.52).toFixed(1) + 'px Rajdhani, sans-serif'; }

  function drawStrap(ux, uy) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, vw, vh);

    // strap path: anchor ... ring, then a little way through the ring
    var tail = G.W * 0.035;
    var xs = [], ys = [];
    for (var i = 0; i <= N; i++) { xs.push(pts[i].x); ys.push(pts[i].y); }
    xs.push(P.x + ux * tail); ys.push(P.y + uy * tail);
    var n = xs.length;

    function path() {
      ctx.beginPath();
      ctx.moveTo(xs[0], ys[0]);
      for (var j = 1; j < n - 1; j++) {
        ctx.quadraticCurveTo(xs[j], ys[j], (xs[j] + xs[j + 1]) / 2, (ys[j] + ys[j + 1]) / 2);
      }
      ctx.lineTo(xs[n - 1], ys[n - 1]);
    }

    ctx.lineJoin = 'round';
    ctx.lineCap = 'butt';
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.5)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;
    path();
    ctx.strokeStyle = strapEdge;
    ctx.lineWidth = G.strapW;
    ctx.stroke();
    ctx.restore();
    path();
    ctx.strokeStyle = strapColor;
    ctx.lineWidth = G.strapW - 3;
    ctx.stroke();
    path();
    ctx.strokeStyle = 'rgba(255,255,255,.12)';
    ctx.lineWidth = G.strapW * 0.3;
    ctx.stroke();

    // arc lengths along the strap
    var acc = [0];
    for (i = 1; i < n; i++) {
      var dx = xs[i] - xs[i - 1], dy = ys[i] - ys[i - 1];
      acc.push(acc[i - 1] + Math.sqrt(dx * dx + dy * dy));
    }
    var total = acc[n - 1];
    function at(s) {
      var j = 1;
      while (j < n - 1 && acc[j] < s) j++;
      var seg = acc[j] - acc[j - 1] || 1;
      var f = Math.max(0, Math.min(1, (s - acc[j - 1]) / seg));
      return {
        x: xs[j - 1] + (xs[j] - xs[j - 1]) * f,
        y: ys[j - 1] + (ys[j] - ys[j - 1]) * f,
        a: Math.atan2(ys[j] - ys[j - 1], xs[j] - xs[j - 1])
      };
    }

    // printed text, read top to bottom
    ctx.font = strapFont();
    ctx.fillStyle = 'rgba(40,14,0,.62)';
    ctx.textBaseline = 'middle';
    var text = CFG.strapText + '  \u2022  ';
    var stop = total - G.W * 0.13;
    var s = 14;
    var idx = 0;
    while (s < stop) {
      var ch = text.charAt(idx % text.length);
      idx++;
      var w = glyphW[ch];
      if (w == null) w = glyphW[ch] = ctx.measureText(ch).width;
      if (ch !== ' ') {
        var q = at(s + w / 2);
        ctx.save();
        ctx.translate(q.x, q.y);
        ctx.rotate(q.a);
        ctx.fillText(ch, -w / 2, 0);
        ctx.restore();
      }
      s += w;
      if (idx > 600) break;
    }

    // folded end with a stitch, just above the ring
    var e0 = at(total - G.W * 0.11), e1 = at(total);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(e0.x, e0.y);
    for (i = 0; i < n; i++) if (acc[i] > total - G.W * 0.11) ctx.lineTo(xs[i], ys[i]);
    ctx.strokeStyle = 'rgba(0,0,0,.22)';
    ctx.lineWidth = G.strapW;
    ctx.stroke();
    var st = at(total - G.W * 0.085);
    ctx.translate(st.x, st.y);
    ctx.rotate(st.a + Math.PI / 2);
    ctx.strokeStyle = 'rgba(255,255,255,.45)';
    ctx.lineWidth = 1;
    ctx.setLineDash([2.5, 2]);
    ctx.beginPath();
    ctx.moveTo(-G.strapW * 0.36, 0);
    ctx.lineTo(G.strapW * 0.36, 0);
    ctx.stroke();
    ctx.restore();
    void e1;

    // the strap runs behind the "Open to opportunities" pill
    if (pill) {
      var r = pill.getBoundingClientRect();
      if (r.width) {
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        var rad = Math.min(r.height / 2, 40);
        if (ctx.roundRect) ctx.roundRect(r.left, r.top, r.width, r.height, rad);
        else ctx.rect(r.left, r.top, r.width, r.height);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function render() {
    var dx = C.x - P.x, dy = C.y - P.y;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var ux = dx / len, uy = dy / len;
    var deg = -Math.atan2(dx, dy) * 180 / Math.PI;
    badge.style.transform = 'translate3d(' + (P.x - G.W / 2).toFixed(2) + 'px,' + P.y.toFixed(2) + 'px,0) rotate(' + deg.toFixed(2) + 'deg)';
    card.style.transform = 'rotateY(' + psi.toFixed(2) + 'deg)';
    var sheen = 50 + Math.max(-45, Math.min(45, deg * 2.2)) + Math.sin(psi * Math.PI / 180) * 30;
    badge.style.setProperty('--sheen', Math.max(0, Math.min(100, sheen)).toFixed(1) + '%');
    drawStrap(ux, uy);
  }

  /* ---------- loop ---------- */

  var running = false, last = 0, acc = 0, still = 0, started = false;

  function follow() {
    readRest();
    if (lastAx === null) { lastAx = G.ax; lastAy = G.ay; return; }
    var mx = G.ax - lastAx, my = G.ay - lastAy;
    lastAx = G.ax; lastAy = G.ay;
    if (!mx && !my) return;
    // move with the page, keeping a little of the motion as sway
    var keepX = Math.max(-24, Math.min(24, mx * 0.1)), keepY = Math.max(-24, Math.min(24, my * 0.1));
    var sx = mx - keepX, sy = my - keepY;
    for (var i = 1; i <= N; i++) { pts[i].x += sx; pts[i].px += sx; pts[i].y += sy; pts[i].py += sy; }
    C.x += sx; C.px += sx; C.y += sy; C.py += sy;
    still = 0;
  }

  function frame(ts) {
    if (!running) return;
    var dt = Math.min(0.05, Math.max(0, (ts - last) / 1000));
    last = ts;
    follow();
    acc += dt;
    var n = 0;
    while (acc >= DT && n < 8) { step(); acc -= DT; n++; }
    if (n === 8) acc = 0;
    render();
    if (!drag && !intro && lastMove < 0.02) {
      if (++still > 45) { running = false; return; }
    } else {
      still = 0;
    }
    requestAnimationFrame(frame);
  }

  function wake() {
    if (!started) return;
    still = 0;
    if (running) return;
    running = true;
    last = performance.now();
    acc = 0;
    requestAnimationFrame(frame);
  }

  /* ---------- input ---------- */

  function flip() {
    psiBase += 180;
    badge.setAttribute('aria-pressed', (Math.round(psiBase / 180) % 2) ? 'true' : 'false');
    wake();
  }

  badge.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    try { badge.setPointerCapture(e.pointerId); } catch (err) {}
    var dx = C.x - P.x, dy = C.y - P.y;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var ux = dx / len, uy = dy / len;
    var rx = e.clientX - P.x, ry = e.clientY - P.y;
    drag = {
      id: e.pointerId,
      t: (rx * ux + ry * uy) / len,
      gx: rx * uy - ry * ux,
      rx: e.clientX, ry: e.clientY,
      tx: e.clientX, ty: e.clientY,
      sx: e.clientX, sy: e.clientY,
      at: performance.now(),
      moved: false
    };
    wake();
  });

  badge.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    drag.rx = e.clientX;
    drag.ry = e.clientY;
    if (!drag.moved && Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 6) {
      drag.moved = true;
      badge.classList.add('is-grabbing');
    }
    wake();
  });

  function release(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    var tap = !drag.moved && performance.now() - drag.at < 400;
    if (!tap) psiV += Math.max(-900, Math.min(900, -((C.x - C.px) / DT) * 0.12));
    drag = null;
    badge.classList.remove('is-grabbing');
    if (tap) flip();
    wake();
  }
  badge.addEventListener('pointerup', release);
  badge.addEventListener('pointercancel', release);
  badge.addEventListener('lostpointercapture', release);

  badge.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      flip();
    }
  });

  var resizeTimer = 0;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      measure();
      readRest();
      lastAx = G.ax; lastAy = G.ay;
      placeRest();
      if (started) render();
      wake();
    }, 120);
  });
  window.addEventListener('scroll', wake, { passive: true });
  sidebar.addEventListener('scroll', wake, { passive: true });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) running = false;
    else wake();
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { glyphW = {}; if (started) render(); });
  }

  /* ---------- start ---------- */

  measure();

  function start() {
    if (started) return;
    started = true;
    measure();
    readRest();
    lastAx = G.ax; lastAy = G.ay;
    var r = slot.getBoundingClientRect();
    var inView = r.bottom > 0 && r.top < window.innerHeight;
    if (reduceMotion || !inView) placeRest();
    else placeIntro();
    render();
    root.classList.add('is-ready');
    wake();
  }

  // wait for the greeting loader to finish so the drop is seen
  var body = document.body;
  if (!body.classList.contains('loading') || body.classList.contains('loaded')) {
    setTimeout(start, 200);
  } else {
    var mo = new MutationObserver(function () {
      if (body.classList.contains('loaded')) { mo.disconnect(); setTimeout(start, 350); }
    });
    mo.observe(body, { attributes: true, attributeFilter: ['class'] });
    setTimeout(function () { mo.disconnect(); start(); }, 9000);
  }

  // debugging handle
  window.irfanLanyard = { flip: flip, reset: function () { readRest(); placeRest(); wake(); } };
})();
