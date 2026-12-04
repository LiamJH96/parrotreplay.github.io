/* Parrot Replay hero: punchy "fly-in + glitch" sequence. No libraries, no audio.
   One clock (t, seconds). Logo punches in, headline words fly at the viewer and slam down (RGB split, tiny shake,
   glitch slices and pixel sparks on every landing), the "No ..." lines follow, CTAs land. Then it idles with
   periodic glitch bursts, drifting pixel artifacts and a faint scan sweep. DOM = transform/opacity/filter; canvas = artifacts. */
(function () {
  'use strict';
  var hero = document.getElementById('hx'), cv = document.getElementById('hx-fx');
  if (!hero || !cv || !cv.getContext) return;
  var ctx = cv.getContext('2d'); if (!ctx) return;
  var html = document.documentElement;
  var mqRM = window.matchMedia('(prefers-reduced-motion: reduce)');
  var mqLite = window.matchMedia('(max-width: 900px)');
  var mqFine = window.matchMedia('(hover: hover) and (pointer: fine)');

  var inner = hero.querySelector('.hx-in');
  var h1 = hero.querySelector('.hx-h1');
  var logoWrap = hero.querySelector('.hx-logo-wrap');
  var words = [].slice.call(hero.querySelectorAll('.hx-w'));
  var nos = [].slice.call(hero.querySelectorAll('.hx-noword'));
  var ctas = hero.querySelector('.hx-ctas');
  var meta = hero.querySelector('.hx-meta');

  var FLY = 0.5, END = 3.0, PEAK = 1.12;
  var WS = [0.4, 0.7, 0.98, 1.24, 1.6];     // headline word start (lands at +FLY)
  var NS = [2.0, 2.12, 2.24];               // "No ..." phrases (fly 0.3)
  var LOGO_FLY = 0.45;
  var VX = 0, VY = 0, wc = [], nc = [];     // vanishing point (logo centre) and final element centres
  var intro = html.classList.contains('hx-anim') && !mqRM.matches;
  var phone = mqLite.matches;
  var SPEED = 1;
  var t = intro ? 0 : END + 1;

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function seg(a, b) { return clamp((t - a) / (b - a)); }
  function easeOut(p) { return 1 - Math.pow(1 - p, 3); }
  function easeQ(p) { return 1 - Math.pow(1 - p, 4); }

  var cw = 0, ch = 0, S = 1, lite = false, cx = 0, cy = 0, px = 0, py = 0;
  function measure() {
    var r = hero.getBoundingClientRect();
    cw = r.width; ch = r.height; lite = mqLite.matches;
    if (!cw || !ch) return false;
    S = Math.max(1, Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 2));
    cv.width = Math.round(cw * S); cv.height = Math.round(ch * S);
    var lr = logoWrap.getBoundingClientRect();
    cx = r.width / 2; cy = lr.top - r.top + lr.height / 2;
    VX = cx; VY = cy;
    if (intro) {                                   // final centres, read with transforms cleared
      var els = words.concat(nos), sv = els.map(function (e) { var s = e.style.transform; e.style.transform = 'none'; return s; });
      var cs = els.map(function (e) { return rectOf(e); });
      els.forEach(function (e, i) { e.style.transform = sv[i]; });
      wc = cs.slice(0, words.length); nc = cs.slice(words.length);
    }
    return true;
  }

  /* ---------- artifacts ---------- */
  var slices = [], sparks = [], blocks = [];
  var COLS = ['57,255,20', '57,255,20', '0,229,255', '255,45,110'];
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function initBlocks() {
    blocks = [];
    var n = lite ? 8 : 30;
    for (var i = 0; i < n; i++) blocks.push({ x: Math.random(), y: Math.random(), s: rnd(5, 13), v: rnd(0.004, 0.012), ph: rnd(0, 6.28), fr: rnd(0.4, 1.4), hollow: Math.random() < 0.4 });
  }
  function burstSlices(rect, n, power) {
    if (lite) n = Math.ceil(n / 2);
    for (var i = 0; i < n; i++) {
      slices.push({ x: rnd(-0.05, 0.75) * cw, y: rect.cy + rnd(-1, 1) * rect.h * 0.9, w: rnd(0.12, 0.45) * cw * power, h: rnd(2, 9), c: COLS[(Math.random() * COLS.length) | 0], t0: t, life: rnd(0.12, 0.28), dx: rnd(-18, 18) });
    }
  }
  function burstSparks(rect, n) {
    if (lite) n = Math.ceil(n / 3);
    for (var i = 0; i < n; i++) {
      var a = rnd(0, 6.283), v = rnd(60, 340);
      sparks.push({ x: rect.cx + rnd(-0.5, 0.5) * rect.w, y: rect.cy + rnd(-0.4, 0.4) * rect.h, vx: Math.cos(a) * v * 1.4, vy: Math.sin(a) * v * 0.7, s: rnd(2, 6), t0: t, life: rnd(0.35, 0.8), c: COLS[(Math.random() * COLS.length) | 0] });
    }
  }
  function rectOf(el) {
    var r = el.getBoundingClientRect(), h = hero.getBoundingClientRect();
    return { cx: r.left - h.left + r.width / 2, cy: r.top - h.top + r.height / 2, w: r.width, h: r.height };
  }

  /* kick: shake + RGB split + artifacts */
  var kickT = -9, kickA = 0, glitchT = -9, glitchA = 0;
  function kick(a) { if (mqLite.matches) a *= 0.4; kickA = Math.max(kickA * Math.exp(-(t - kickT) * 10), a); kickT = t; }
  /* slice-tear glitch: for a few quick frames the title is rebuilt from horizontal slices that slide sideways by
     different amounts, with a red and a cyan colour ghost offset behind it (classic digital tear / chromatic split) */
  var gl = null, tear = null;
  function ensureGl() {
    if (gl) return gl;
    gl = document.createElement('div'); gl.className = 'hx-gl'; gl.setAttribute('aria-hidden', 'true');
    h1.parentNode.insertBefore(gl, h1.nextSibling);
    return gl;
  }
  function cloneH(cls, dx, a, b) {
    var c = h1.cloneNode(true);
    c.removeAttribute('id'); c.className = h1.className + ' ' + cls;
    c.style.cssText = 'position:absolute;left:0;top:0;width:100%;margin:0;transform:translate3d(calc(var(--px,0)*-6px + ' + dx.toFixed(1) + 'px),calc(var(--py,0)*-4px),0)' +
      (a !== undefined ? ';clip-path:inset(' + Math.max(0, a - 0.25).toFixed(2) + '% 0 ' + Math.max(0, b - 0.25).toFixed(2) + '% 0)' : '');
    return c;
  }
  function renderTear(clean) {
    var host = ensureGl();
    host.textContent = '';
    if (clean) { h1.style.visibility = ''; return; }
    host.style.cssText = 'left:' + h1.offsetLeft + 'px;top:' + h1.offsetTop + 'px;width:' + h1.offsetWidth + 'px;height:' + h1.offsetHeight + 'px';
    host.appendChild(cloneH('hx-gl-r', -(2 + Math.random() * 4)));
    host.appendChild(cloneH('hx-gl-c', 2 + Math.random() * 4));
    var n = 2 + ((Math.random() * 2) | 0), cuts = [0, 100], i;
    for (i = 0; i < n - 1; i++) cuts.push(Math.random() * 100);
    cuts.sort(function (p, q) { return p - q; });
    for (i = 0; i < cuts.length - 1; i++) {
      var a = cuts[i], b = cuts[i + 1];
      if (b - a < 2) continue;
      var dx = Math.random() < 0.5 ? 0 : (Math.random() * 2 - 1) * (5 + Math.random() * 13);
      host.appendChild(cloneH('hx-gl-s', dx, a, 100 - b));
    }
    h1.style.visibility = 'hidden';
  }
  function endTear() { if (tear) { renderTear(true); tear = null; } }
  function glitch(a, short) {
    glitchT = t; glitchA = a;
    var n = short ? 2 : 3 + ((Math.random() * 2) | 0);
    tear = { t0: t, dt: 0.045, n: n, end: n * 0.045, cur: -1 };
  }

  var events = [];
  function buildEvents() {
    events = [{ at: LOGO_FLY, f: function () { kick(4); ring(cx, cy, 1); burstSlices({ cx: cx, cy: cy, w: 200, h: 120 }, 5, 0.8); burstSparks({ cx: cx, cy: cy, w: 120, h: 120 }, 20); } }];
    words.forEach(function (w, i) {
      events.push({ at: WS[i] + FLY, f: function () { var r = rectOf(w); kick(i === 4 ? 7 : 5); ring(r.cx, r.cy, i === 4 ? 1.3 : 0.9); burstSlices(r, i === 4 ? 7 : 4, 1); burstSparks(r, i === 4 ? 30 : 16); } });
    });
    nos.forEach(function (n, i) { events.push({ at: NS[i] + 0.3, f: function () { var r = rectOf(n); kick(1.4); burstSlices(r, 2, 0.5); burstSparks(r, 6); } }); });
    events.sort(function (a, b) { return a.at - b.at; });
  }
  var evI = 0, nextIdle = 0, beat = 0;
  var rings = [], streaks = [];
  function ring(x, y, k) { rings.push({ x: x, y: y, t0: t, k: k }); }
  (function () { for (var i = 0; i < 46; i++) streaks.push({ a: rnd(0, 6.283), r0: rnd(0.05, 0.3), l: rnd(0.3, 1), w: rnd(0.6, 1.8), c: Math.random() < 0.25 ? '255,255,255' : '57,255,20' }); })();
  var warp = 0;   // 0..1 flight intensity, drives the speed streaks

  function drawArtifacts(dt) {
    ctx.setTransform(S, 0, 0, S, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    var vis = intro ? easeOut(seg(0, 0.6)) : 1;
    // drifting pixel artifacts
    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i];
      b.y -= b.v * dt; if (b.y < -0.05) { b.y = 1.05; b.x = Math.random(); }
      var fl = 0.5 + 0.5 * Math.sin(t * b.fr * 3 + b.ph); fl = fl > 0.55 ? 1 : 0.25;
      var edge = Math.abs(b.x - 0.5) * 2;                    // stronger at the sides, calm behind the text
      var a = (0.05 + 0.2 * edge) * fl * vis;
      ctx.fillStyle = ctx.strokeStyle = 'rgba(57,255,20,' + a.toFixed(3) + ')';
      var bx = Math.round(b.x * cw + px * 10 * (b.s / 8)), by = Math.round(b.y * ch);
      if (b.hollow) { ctx.lineWidth = 1; ctx.strokeRect(bx + 0.5, by + 0.5, b.s, b.s); } else ctx.fillRect(bx, by, b.s, b.s);
    }
    // speed streaks rushing out from the vanishing point while things fly in
    if (warp > 0.02) {
      var R = Math.hypot(cw, ch) * 0.6;
      ctx.lineCap = 'round';
      for (var m = 0, mn = lite ? 16 : streaks.length; m < mn; m++) {
        var st = streaks[m], r1 = R * (st.r0 + warp * 0.55 * st.l), r0 = R * st.r0 * (0.4 + warp * 0.6);
        var ca = Math.cos(st.a), sa2 = Math.sin(st.a);
        var lg = ctx.createLinearGradient(VX + ca * r0, VY + sa2 * r0, VX + ca * r1, VY + sa2 * r1);
        lg.addColorStop(0, 'rgba(' + st.c + ',0)'); lg.addColorStop(1, 'rgba(' + st.c + ',' + (warp * 0.5).toFixed(3) + ')');
        ctx.strokeStyle = lg; ctx.lineWidth = st.w;
        ctx.beginPath(); ctx.moveTo(VX + ca * r0, VY + sa2 * r0); ctx.lineTo(VX + ca * r1, VY + sa2 * r1); ctx.stroke();
      }
    }
    // landing shockwaves (thin, quick)
    for (var q2 = rings.length - 1; q2 >= 0; q2--) {
      var rg = rings[q2], rp = (t - rg.t0) / 0.45;
      if (rp >= 1) { rings.splice(q2, 1); continue; }
      ctx.strokeStyle = 'rgba(160,255,140,' + ((1 - rp) * 0.5).toFixed(3) + ')'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(rg.x, rg.y, 20 + easeOut(rp) * cw * 0.16 * rg.k, 10 + easeOut(rp) * cw * 0.06 * rg.k, 0, 0, 6.283); ctx.stroke();
    }
    // glitch slices
    for (var s = slices.length - 1; s >= 0; s--) {
      var sl = slices[s], p = (t - sl.t0) / sl.life;
      if (p >= 1) { slices.splice(s, 1); continue; }
      ctx.fillStyle = 'rgba(' + sl.c + ',' + ((1 - p) * 0.4).toFixed(3) + ')';
      ctx.fillRect(Math.round(sl.x + sl.dx * p), Math.round(sl.y), sl.w, sl.h);
    }
    // sparks
    for (var k = sparks.length - 1; k >= 0; k--) {
      var sp = sparks[k], q = (t - sp.t0) / sp.life;
      if (q >= 1) { sparks.splice(k, 1); continue; }
      var e = 1 - Math.pow(1 - q, 2);
      ctx.fillStyle = 'rgba(' + sp.c + ',' + ((1 - q) * 0.9).toFixed(3) + ')';
      var s2 = Math.max(1, sp.s * (1 - q * 0.6));
      ctx.fillRect(Math.round(sp.x + sp.vx * e * sp.life), Math.round(sp.y + sp.vy * e * sp.life), s2, s2);
    }
  }

  /* ---------- DOM ---------- */
  function split(a) { return a > 0.4 ? 'drop-shadow(' + a.toFixed(1) + 'px 0 0 rgba(255,45,110,.85)) drop-shadow(' + (-a).toFixed(1) + 'px 0 0 rgba(0,229,255,.85))' : ''; }
  function fade(el, a, b, dy) { var p = easeOut(seg(a, b)); el.style.opacity = p.toFixed(3); el.style.transform = 'translate3d(0,' + ((1 - p) * dy).toFixed(1) + 'px,0)'; }
  /* an element flying from the vanishing point (small, far) to its place, overshooting then settling */
  function fly(el, c, a, dur, peak, blurMax, splitMax) {
    var p = seg(a, a + dur), land = a + dur, s, bl = 0, sp = 0;
    if (p < 1) { s = 0.04 + (peak - 0.04) * Math.pow(p, 2.3); bl = Math.pow(1 - p, 2) * blurMax; sp = splitMax * 0.5 * p; }
    else { s = 1 + (peak - 1) * (1 - easeOut(seg(land, land + 0.2))); sp = splitMax * Math.exp(-(t - land) * 9); }
    var dx = c ? (VX - c.cx) * (1 - s) : 0, dy = c ? (VY - c.cy) * (1 - s) : 0;
    el.style.opacity = clamp(p * 2.5).toFixed(3);
    el.style.transform = 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0) scale(' + s.toFixed(4) + ')';
    if (!phone) el.style.filter = (bl > 0.3 ? 'blur(' + bl.toFixed(1) + 'px) ' : '') + split(sp);   // filters are too costly on phones
    return p;
  }
  function applyDom() {
    var wsum = 0;
    fly(logoWrap, null, 0, LOGO_FLY, 1.12, 6, 7);
    wsum = Math.max(wsum, seg(0, LOGO_FLY) < 1 ? seg(0, LOGO_FLY) : 0);
    for (var i = 0; i < words.length; i++) {
      var p = fly(words[i], wc[i], WS[i], FLY, PEAK, 9, i === 4 ? 10 : 8);
      if (p > 0 && p < 1) wsum = Math.max(wsum, p);
    }
    warp += ((wsum > 0 ? 0.35 + 0.65 * wsum : 0) - warp) * 0.25;
    for (var n = 0; n < nos.length; n++) fly(nos[n], nc[n], NS[n], 0.3, 1, 3, 3);
    fade(ctas, 2.3, 2.7, 22); fade(meta, 2.4, 2.8, 16);
  }

  var lastG = '';
  function applyFx() {
    var sh = kickA * Math.exp(-(t - kickT) * 10);
    if (sh > 0.1) inner.style.transform = 'translate3d(' + (Math.sin(t * 97) * sh).toFixed(2) + 'px,' + (Math.cos(t * 83) * sh * 0.7).toFixed(2) + 'px,0)';
    else if (inner.style.transform) inner.style.transform = '';
    if (!intro && tear) {
      var el = t - tear.t0;
      if (el >= tear.end) endTear();
      else {
        var idx = Math.floor(el / tear.dt);
        if (idx !== tear.cur) { tear.cur = idx; renderTear(idx === tear.n - 1 && Math.random() < 0.5); }
      }
    }
  }

  function finishIntro() {
    if (!intro) return;
    intro = false; warp = 0; if (t < END) t = END; evI = events.length;
    inner.style.transform = '';
    [logoWrap, ctas, meta].forEach(function (e) { e.style.cssText = ''; });
    words.concat(nos).forEach(function (w) { w.style.cssText = ''; });
    html.classList.remove('hx-anim');
    if (window.__HX_ONCE) { try { sessionStorage.setItem('pr-hero-seen', '1'); } catch (e) { } }
    nextIdle = t + 1.2;
  }

  var raf = 0, last = 0, running = false, visible = true;
  function step(dt) {
    t += dt * (intro ? SPEED : 1);
    while (evI < events.length && t >= events[evI].at) { events[evI].f(); evI++; }
    if (intro && t >= END) finishIntro();
    if (!intro && t >= nextIdle) {            // rhythm: glitch, glitch, pause, repeat
      glitch(0.5 + Math.random() * 0.45); kick(0.5);
      burstSlices(rectOf(h1), 2, 0.6);
      if (Math.random() < 0.2) burstSparks(rectOf(h1), 4);
      beat = (beat + 1) % 2;
      nextIdle = t + (beat === 1 ? rnd(0.32, 0.45) : rnd(5.1, 7.8));   // short beat before the second hit, then a long rest (3x the earlier gap)
    }
    if (intro) applyDom();
    applyFx();
    drawArtifacts(dt);
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    var dt = last ? Math.min((now - last) / 1000, phone ? 0.05 : 0.1) : 0; last = now;   // a slow frame slows the motion instead of jumping
    step(dt);
  }
  function sync() {
    if (phone) return;                          // phones: no per-frame loop at all (see runPhone)
    var want = visible && !document.hidden && !mqRM.matches;
    hero.classList.toggle('hx-paused', !visible || document.hidden);
    if (want && !running) { running = true; last = 0; raf = requestAnimationFrame(frame); }
    else if (!want && running) { running = false; cancelAnimationFrame(raf); endTear(); }
  }

  /* any interaction jumps to the finished state (passive: never blocks the action) */
  ['wheel', 'touchstart', 'pointerdown', 'keydown', 'scroll'].forEach(function (ev) {
    window.addEventListener(ev, function () {
      if (!intro || t < 0.8) return;                              // ignore anything in the first moments (reload scroll restore etc.)
      if (ev === 'scroll' && window.scrollY < 30) return;         // real scrolling only
      finishIntro(); if (!running) measureAndRender();
    }, { passive: true });
  });
  function measureAndRender() { if (phone) { var keep = t; t = END + 1; if (measure()) drawArtifacts(0); t = keep; return; } if (measure()) { drawArtifacts(0); } }

  if (window.ResizeObserver) new ResizeObserver(function () { measureAndRender(); }).observe(hero);
  else window.addEventListener('resize', measureAndRender);
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; sync(); }, { threshold: 0 }).observe(hero);
  document.addEventListener('visibilitychange', sync);
  if (mqRM.addEventListener) mqRM.addEventListener('change', function () { if (mqRM.matches) finishIntro(); measureAndRender(); sync(); });
  if (document.fonts && document.fonts.load) document.fonts.load('800 100px "DM Sans"').then(measureAndRender, function () { });

  /* ---------- phones ----------
     Same intro as desktop (same timings, same flight from the logo, same maths), but worked out once up front and handed
     to the browser as transform/opacity animations, so the graphics chip plays it and nothing is redrawn per frame. */
  var STEPT = 1 / 40;
  var PEND = 3.4;      // phones: a little longer than desktop so the "No ..." phrases wait for the headline to finish
  function sample(fn) {                              // keyframes over the whole 0..END timeline
    var frames = [], n = Math.ceil(PEND / STEPT);
    for (var i = 0; i <= n; i++) { t = Math.min(PEND, i * STEPT); var k = fn(); k.offset = i === n ? 1 : t / PEND; frames.push(k); }
    return frames;
  }
  function flyState(c, at, dur, peak) {              // identical to fly() above, returned as a keyframe
    var p = seg(at, at + dur), sc = p < 1 ? 0.04 + (peak - 0.04) * Math.pow(p, 2.3) : 1 + (peak - 1) * (1 - easeOut(seg(at + dur, at + dur + 0.2)));
    var dx = c ? (VX - c.cx) * (1 - sc) : 0, dy = c ? (VY - c.cy) * (1 - sc) : 0;
    return { opacity: clamp(p * 2.5), transform: 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0) scale(' + sc.toFixed(4) + ')' };
  }
  function playPhoneIntro(done) {
    var anims = [], extras = [], over = false;
    intro = true; measure(); intro = false;          // measure() records each element's final centre
    var run = function (el, frames) { anims.push(el.animate(frames, { duration: PEND * 1000, fill: 'both', easing: 'linear' })); };
    html.classList.add('hx-live');

    run(logoWrap, sample(function () { return flyState(null, 0, LOGO_FLY, 1.12); }));
    words.forEach(function (el, i) { run(el, sample(function () { return flyState(wc[i], WS[i], FLY, PEAK); })); });
    [[ctas, 2.75, 3.15, 22], [meta, 2.88, 3.28, 16]].forEach(function (f) {
      run(f[0], sample(function () { var q = easeOut(seg(f[1], f[2])); return { opacity: q, transform: 'translate3d(0,' + ((1 - q) * f[3]).toFixed(1) + 'px,0)' }; }));
    });

    /* red/cyan split: two coloured copies that sit behind each word */
    words.forEach(function (el, i) {
      var land = WS[i] + FLY, max = i === 4 ? 10 : 8;
      [['#ff2d6e', 1], ['#00e5ff', -1]].forEach(function (g) {
        var copy = document.createElement('span');
        copy.className = 'hx-pg'; copy.setAttribute('aria-hidden', 'true'); copy.textContent = el.getAttribute('data-t') || el.textContent;
        copy.style.color = g[0]; copy.style.webkitTextFillColor = g[0];
        el.style.position = 'relative'; el.appendChild(copy); extras.push(copy);
        run(copy, sample(function () {
          var p = seg(WS[i], land), sp = p < 1 ? max * 0.5 * p : max * Math.exp(-(t - land) * 9);
          return { opacity: sp > 0.4 ? 0.85 : 0, transform: 'translate3d(' + (sp * g[1]).toFixed(1) + 'px,0,0)' };
        }));
      });
    });

    var layer = document.createElement('div'); layer.className = 'hx-pfx'; layer.setAttribute('aria-hidden', 'true');
    cv.parentNode.appendChild(layer); extras.push(layer);

    /* speed streaks: drawn once, then scaled and faded with the same "warp" curve as desktop */
    var sc = document.createElement('canvas'), k = Math.min(window.devicePixelRatio || 1, 1.5);
    sc.width = Math.round(cw * k); sc.height = Math.round(ch * k);
    sc.style.width = cw + 'px'; sc.style.height = ch + 'px'; sc.style.transformOrigin = VX + 'px ' + VY + 'px';
    var x = sc.getContext('2d'), R = Math.hypot(cw, ch) * 0.6;
    x.scale(k, k); x.lineCap = 'round';
    streaks.forEach(function (st) {
      var r0 = R * st.r0, r1 = R * (st.r0 + 0.55 * st.l), co = Math.cos(st.a), si = Math.sin(st.a);
      var g = x.createLinearGradient(VX + co * r0, VY + si * r0, VX + co * r1, VY + si * r1);
      g.addColorStop(0, 'rgba(' + st.c + ',0)'); g.addColorStop(1, 'rgba(' + st.c + ',0.5)');
      x.strokeStyle = g; x.lineWidth = st.w; x.beginPath(); x.moveTo(VX + co * r0, VY + si * r0); x.lineTo(VX + co * r1, VY + si * r1); x.stroke();
    });
    layer.appendChild(sc);
    var w = 0;
    run(sc, sample(function () {
      var m = 0;
      if (t < LOGO_FLY) m = t / LOGO_FLY;
      for (var i = 0; i < words.length; i++) { var q = seg(WS[i], WS[i] + FLY); if (q > 0 && q < 1) m = Math.max(m, q); }
      w += ((m > 0 ? 0.35 + 0.65 * m : 0) - w) * 0.32;
      return { opacity: w, transform: 'scale(' + (0.5 + 0.55 * w).toFixed(3) + ')' };
    }));

    /* landing effects: shockwave ring, glitch slices, pixel sparks (same moments as desktop, fewer pieces) */
    function piece(css, frames, at, life) {
      var el = document.createElement('i'); el.style.cssText = css; layer.appendChild(el);
      anims.push(el.animate(frames, { duration: life * 1000, delay: at * 1000, easing: 'cubic-bezier(.25,.6,.35,1)', fill: 'none' }));
    }
    function burst(at, rect, ringK, nSlices, nSparks) {
      var rw = (20 + cw * 0.32 * ringK) * 2, rh = (10 + cw * 0.12 * ringK) * 2;
      if (ringK) piece('width:' + rw + 'px;height:' + rh + 'px;border:1.5px solid rgb(160,255,140);border-radius:50%;margin:' + (rect.cy - rh / 2) + 'px 0 0 ' + (rect.cx - rw / 2) + 'px',
        [{ opacity: 0.5, transform: 'scale(.2)' }, { opacity: 0, transform: 'scale(1)' }], at, 0.45);
      var i, col;
      for (i = 0; i < nSlices; i++) {
        col = COLS[(Math.random() * COLS.length) | 0];
        var sw = rnd(0.15, 0.45) * cw, sx = rnd(-0.05, 0.7) * cw, sy = rect.cy + rnd(-1, 1) * rect.h * 0.9, dx = rnd(-18, 18);
        piece('width:' + sw + 'px;height:' + rnd(2, 7) + 'px;background:rgb(' + col + ');margin:' + sy + 'px 0 0 ' + sx + 'px',
          [{ opacity: 0.4, transform: 'translate3d(0,0,0)' }, { opacity: 0, transform: 'translate3d(' + dx + 'px,0,0)' }], at, rnd(0.12, 0.28));
      }
      for (i = 0; i < nSparks; i++) {
        col = COLS[(Math.random() * COLS.length) | 0];
        var an = rnd(0, 6.283), v = rnd(60, 300), life = rnd(0.35, 0.8), size = rnd(2, 5);
        piece('width:' + size + 'px;height:' + size + 'px;background:rgb(' + col + ');margin:' + (rect.cy + rnd(-0.4, 0.4) * rect.h) + 'px 0 0 ' + (rect.cx + rnd(-0.5, 0.5) * rect.w) + 'px',
          [{ opacity: 0.9, transform: 'translate3d(0,0,0)' }, { opacity: 0, transform: 'translate3d(' + (Math.cos(an) * v * 0.9 * life).toFixed(0) + 'px,' + (Math.sin(an) * v * 0.55 * life).toFixed(0) + 'px,0) scale(.4)' }], at, life);
      }
    }
    burst(LOGO_FLY, { cx: cx, cy: cy, w: 100, h: 100 }, 1, 3, 9);
    words.forEach(function (el, i) { burst(WS[i] + FLY, wc[i], i === 4 ? 1.3 : 0.9, i === 4 ? 4 : 2, i === 4 ? 12 : 7); });

    /* the "No ..." phrases slam in one after another: from large, past their size, settle; colour split, sparks and a jolt on impact.
       The big movement is spread over the first half so a phone has plenty of frames to show it. */
    nos.forEach(function (el, i) {
      var at = 2.3 + i * 0.17, dur = 0.46, side = i === 1 ? 0 : i === 0 ? -1 : 1;
      var from = 'translate3d(' + (side * 46) + 'px,' + (i === 1 ? 34 : 6) + 'px,0) scale(2.3)';
      anims.push(el.animate([
        { opacity: 0, transform: from, offset: 0 },
        { opacity: 1, offset: 0.22 },
        { opacity: 1, transform: 'translate3d(0,0,0) scale(.9)', offset: 0.55 },
        { transform: 'translate3d(0,0,0) scale(1.09)', offset: 0.76 },
        { opacity: 1, transform: 'translate3d(0,0,0) scale(1)', offset: 1 }
      ], { duration: dur * 1000, delay: at * 1000, fill: 'both', easing: 'linear' }));
      [['#ff2d6e', 1], ['#00e5ff', -1]].forEach(function (g) {
        var copy = document.createElement('span');
        copy.className = 'hx-pg hx-pg-no'; copy.setAttribute('aria-hidden', 'true'); copy.innerHTML = el.innerHTML;
        copy.style.color = g[0]; copy.style.webkitTextFillColor = g[0];
        el.appendChild(copy); extras.push(copy);
        anims.push(copy.animate([
          { opacity: 0.9, transform: 'translate3d(' + (g[1] * 9) + 'px,0,0)' },
          { opacity: 0.8, transform: 'translate3d(' + (g[1] * -3) + 'px,0,0)', offset: 0.6 },
          { opacity: 0, transform: 'translate3d(0,0,0)' }
        ], { duration: 340, delay: (at + dur * 0.5) * 1000, fill: 'none' }));
      });
      burst(at + dur * 0.55, nc[i], 0, 1, 6);
      anims.push(el.parentNode.animate([
        { transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(-4px,2px,0)' }, { transform: 'translate3d(3px,-1px,0)' }, { transform: 'translate3d(0,0,0)' }
      ], { duration: 140, delay: (at + dur * 0.55) * 1000, fill: 'none' }));
    });

    /* the jolt on each landing */
    var kicks = [[LOGO_FLY, 1.6]].concat(WS.map(function (a, i) { return [a + FLY, i === 4 ? 2.8 : 2]; }));
    run(inner, sample(function () {
      var sh = 0;
      for (var i = 0; i < kicks.length; i++) if (t >= kicks[i][0]) sh = Math.max(sh, kicks[i][1] * 1.4 * Math.exp(-(t - kicks[i][0]) * 10));
      return { transform: 'translate3d(' + (Math.sin(t * 97) * sh).toFixed(1) + 'px,' + (Math.cos(t * 83) * sh * 0.7).toFixed(1) + 'px,0)' };
    }));
    t = END + 1;

    function finish() {
      if (over) return;
      over = true;
      html.classList.remove('hx-anim');
      anims.forEach(function (an) { an.cancel(); });
      extras.forEach(function (el) { if (el.parentNode) el.parentNode.removeChild(el); });
      words.forEach(function (el) { el.style.position = ''; });
      done();
    }
    var born = performance.now();
    ['touchstart', 'wheel', 'scroll', 'keydown'].forEach(function (ev) {
      window.addEventListener(ev, function () {
        if (performance.now() - born < 800) return;
        if (ev === 'scroll' && window.scrollY < 30) return;
        finish();
      }, { passive: true });
    });
    setTimeout(finish, PEND * 1000 + 80);
  }
  function runPhone() {
    var playing = intro;
    intro = false;
    function tearOnce() {
      var n = 0;
      (function frame() { if (n++ < 3) { renderTear(false); setTimeout(frame, 50); } else renderTear(true); })();
    }
    function idle(first) {
      if (mqRM.matches) return;
      (function again(wait) {
        setTimeout(function () {
          if (!document.hidden && window.scrollY < hero.offsetHeight * 0.5) { tearOnce(); setTimeout(tearOnce, 400); }
          again(5100 + Math.random() * 2700);
        }, wait);
      })(first);
    }
    initBlocks();
    if (!playing || !logoWrap.animate) { html.classList.remove('hx-anim'); t = END + 1; measure(); drawArtifacts(0); idle(1500); return; }
    var started = false;
    function start() {                               // wait for the web font so the flight targets are right
      if (started) return;
      started = true;
      measure(); t = END + 1; drawArtifacts(0);
      playPhoneIntro(function () { idle(1200); });
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { requestAnimationFrame(start); });
    setTimeout(start, 700);
  }
  if (phone) { runPhone(); return; }

  html.classList.add('hx-live');                 // script is running: cancel the CSS failsafe reveal
  initBlocks(); measure(); buildEvents();
  if (!intro) { try { sessionStorage.setItem('pr-hero-seen', '1'); } catch (e) { } nextIdle = 1; }
  sync();
})();
;
/* Parrot Replay site polish: scroll progress + cursor-follow card spotlight. No libraries. */
(function () {
  'use strict';
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (!rm) {
    var bar = document.createElement('div');
    bar.className = 'pr-prog'; bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    var tick = false;
    var upd = function () {
      tick = false;
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, window.scrollY / h) : 0).toFixed(4) + ')';
    };
    window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
    window.addEventListener('resize', upd, { passive: true });
    upd();
  }

  if (fine && !rm) {
    var cards = [].slice.call(document.querySelectorAll('.cinema-stat, .more-card'));
    cards.forEach(function (c) { c.setAttribute('data-spot', ''); });
    document.addEventListener('pointermove', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-spot]') : null;
      if (!t) return;
      var r = t.getBoundingClientRect();
      t.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      t.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
  }
})();
;
/* v2 section treatment: ghost words, edge pixel artifacts, word fly-in headings, staggered cards, hover tilt. No libraries. */
(function () {
  'use strict';
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var html = document.documentElement;
  var GHOST = { demo: 'GUIDE', whatis: 'OVERVIEW', interface: 'INTERFACE', setup: 'SETUP', pricing: 'PRICING', download: 'DOWNLOAD', faq: 'FAQ' };
  function rnd(a, b) { return a + Math.random() * (b - a); }

  var secs = [].slice.call(document.querySelectorAll('.sec, .dl-sec')).filter(function (s) { return s.id && GHOST[s.id]; });
  secs.forEach(function (s, n) {
    var g = document.createElement('div'); g.className = 'sec-ghost'; g.setAttribute('aria-hidden', 'true'); g.textContent = GHOST[s.id];
    var l = document.createElement('div'); l.className = 'sec-glow ' + (n % 2 ? 'r' : 'l'); l.setAttribute('aria-hidden', 'true');
    s.insertBefore(l, s.firstChild); s.insertBefore(g, s.firstChild);
    if (!rm) {
      var px = document.createElement('div'); px.className = 'sec-px'; px.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < 12; i++) {
        var e = document.createElement('i'), left = i % 2 ? rnd(1, 6.5) : rnd(93.5, 99), sz = Math.round(rnd(5, 12));
        e.style.cssText = 'left:' + left.toFixed(1) + '%;top:' + rnd(8, 96).toFixed(0) + '%;width:' + sz + 'px;height:' + sz + 'px;--dur:' + rnd(7, 13).toFixed(1) + 's;--dl:-' + rnd(0, 10).toFixed(1) + 's';
        if (Math.random() < 0.4) e.className = 'h';
        px.appendChild(e);
      }
      s.appendChild(px);
    }
  });

  if (rm) return;
  html.classList.add('pr-js');

  function wrapWord(node, i) {
    var w = document.createElement('span'); w.className = 'pw';
    node.classList.add('pwi'); node.style.setProperty('--i', i);
    return w;
  }
  function splitH(h) {
    var i = 0;
    [].slice.call(h.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (p) {
          if (!p) return;
          if (/^\s+$/.test(p)) frag.appendChild(document.createTextNode(' '));
          else {
            var inner = document.createElement('span'); inner.textContent = p;
            var w = wrapWord(inner, i++); w.appendChild(inner); frag.appendChild(w);
          }
        });
        h.replaceChild(frag, n);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') {
        var w2 = wrapWord(n, i++); h.replaceChild(w2, n); w2.appendChild(n);
      }
    });
  }
  var heads = [].slice.call(document.querySelectorAll('.sec-head h2, .what-headline, .dl-sec h2')).filter(function (h) { return !h.querySelector('.dw'); });
  heads.forEach(splitH);

  var cards = [].slice.call(document.querySelectorAll('.su, .mode-card, .pc-grid > *, .faq-term, .more-card'));
  var byParent = new Map();
  cards.forEach(function (c) {
    c.classList.add('pr-c');
    var k = c.parentNode, n = byParent.get(k) || 0; byParent.set(k, n + 1);
    c.style.setProperty('--d', (n * 0.09).toFixed(2) + 's');
  });

  var all = heads.concat(cards);
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('pr-go'); var hd = e.target.closest ? e.target.closest('.sec-head') : null; if (hd) hd.classList.add('pr-in'); io.unobserve(e.target); } });
  }, { threshold: 0.3, rootMargin: '0px 0px -6% 0px' });
  all.forEach(function (el) { io.observe(el); });
  setTimeout(function () { all.forEach(function (el) { if (!el.classList.contains('pr-go') && el.getBoundingClientRect().top < innerHeight) { el.classList.add('pr-go'); var hd2 = el.closest ? el.closest('.sec-head') : null; if (hd2) hd2.classList.add('pr-in'); } }); }, 4000);

  var live = new Set(), tick = false;
  var sio = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) live.add(e.target); else live.delete(e.target); e.target.classList.toggle('pr-live', e.isIntersecting); });
    upd();
  }, { threshold: 0 });
  secs.forEach(function (s) { sio.observe(s); });
  function upd() {
    tick = false;
    live.forEach(function (s) {
      var r = s.getBoundingClientRect(), p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      s.style.setProperty('--gp', Math.max(-1.2, Math.min(1.2, p)).toFixed(3));
    });
  }
  window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });

  if (fine) {
    [].slice.call(document.querySelectorAll('.pc, .pro-wrap, .mode-card, .more-card')).forEach(function (c) {
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        c.classList.add('pr-tilt');
        c.style.transform = 'perspective(900px) rotateX(' + (-y * 5).toFixed(2) + 'deg) rotateY(' + (x * 6).toFixed(2) + 'deg) translateY(-4px)';
      }, { passive: true });
      c.addEventListener('pointerleave', function () { c.style.transform = ''; setTimeout(function () { c.classList.remove('pr-tilt'); }, 200); });
    });
  }
})();
;
/* Parrot Replay: mobile-only behaviour (comparison toggle, swipe dots, one shared feature list per pricing tier).
   Everything is progressive: without JS the page falls back to the stacked layout. Original content stays in the DOM. */
(function(){
  var root=document.documentElement;
  root.classList.add('m-js');
  var mq=matchMedia('(max-width:900px)');

  /* 1. Without / With toggle (both sides stay in the DOM, one tap to switch) */
  var split=document.querySelector('.cinema-split');
  if(split&&split.parentNode){
    var seg=document.createElement('div');
    seg.className='m-seg';seg.setAttribute('role','tablist');seg.setAttribute('aria-label','Compare');
    var sides=[['without','Without Parrot Replay'],['with','With Parrot Replay']];
    sides.forEach(function(s){
      var b=document.createElement('button');b.type='button';b.dataset.side=s[0];b.textContent=s[1];
      b.setAttribute('role','tab');
      b.addEventListener('click',function(){show(s[0]);});
      seg.appendChild(b);
    });
    split.parentNode.insertBefore(seg,split);
    var show=function(side){
      split.dataset.show=side;
      Array.prototype.forEach.call(seg.children,function(b){b.setAttribute('aria-selected',String(b.dataset.side===side));b.tabIndex=b.dataset.side===side?0:-1;});
      /* the list rows fade in on .in; make sure the switched side is never stuck invisible */
      split.classList.add('in');
    };
    show('with');
  }

  /* 2. dots under a swipe row */
  function dots(track,label){
    if(!track)return;
    var cards=Array.prototype.slice.call(track.children).filter(function(c){return c.nodeType===1;});
    var wrap=document.createElement('div');wrap.className='m-dots';wrap.setAttribute('role','group');wrap.setAttribute('aria-label',label);
    var btns=cards.map(function(c,i){
      var b=document.createElement('button');b.type='button';b.setAttribute('aria-label',label+' '+(i+1)+' of '+cards.length);
      b.addEventListener('click',function(){track.scrollTo({left:track.scrollLeft+c.getBoundingClientRect().left-track.getBoundingClientRect().left-parseFloat(getComputedStyle(track).paddingLeft||0),behavior:'auto'});});
      wrap.appendChild(b);return b;
    });
    track.after(wrap);
    var pend=false;
    function upd(){
      pend=false;
      var tl=track.getBoundingClientRect().left+parseFloat(getComputedStyle(track).paddingLeft||0);
      var best=0,bd=1e9;
      cards.forEach(function(c,i){var d=Math.abs(c.getBoundingClientRect().left-tl);if(d<bd){bd=d;best=i;}});
      if(track.scrollLeft>=track.scrollWidth-track.clientWidth-2)best=cards.length-1;
      btns.forEach(function(b,i){if(i===best)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');});
    }
    track.addEventListener('scroll',function(){if(!pend){pend=true;requestAnimationFrame(upd);}},{passive:true});
    upd();
  }
  dots(document.getElementById('what-cards'),'Feature');

  /* 3. pricing: one shared feature list per tier (the three term cards repeat the same list; originals stay in the DOM) */
  Array.prototype.forEach.call(document.querySelectorAll('.pricing-tier-group'),function(g){
    var src=g.querySelector('.pc-ul'),grid=g.querySelector('.pc-grid');
    if(!src||!grid||g.querySelector('.m-feat'))return;
    var ul=document.createElement('ul');ul.className='m-feat';ul.setAttribute('aria-label',g.classList.contains('pro')?'PRO includes':'Standard includes');
    Array.prototype.forEach.call(src.children,function(li){var n=document.createElement('li');n.textContent=li.textContent;ul.appendChild(n);});
    grid.before(ul);
  });
})();
;
/* Ambilight-style glow around the setup guide video (desktop only).
   A browser cannot read pixels from a YouTube player, so the edge colours were measured from the original video in advance
   (ambilight.json: 16 zones, 4 samples a second). While the video plays, the player reports its time over postMessage
   (no extra YouTube script is loaded) and the glow is drawn to match. If anything fails, the normal glow stays.
   NOTE: if the YouTube video is replaced or re-edited, ambilight.json must be regenerated from the new file. */
(function () {
  'use strict';
  if (!window.matchMedia('(min-width: 901px)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var wrap = document.getElementById('demo-screen-wrap');
  if (!wrap || !window.MutationObserver) return;

  var ORIGIN = 'https://www.youtube-nocookie.com';
  var SPREAD = 72;        // how far the light reaches past the frame, in screen px (must match ambilight.css)
  var STEP = 5;           // canvas resolution: one canvas pixel per 5 screen px; the upscaling softens it
  var CW = 0, CH = 0, M = SPREAD / STEP, img = null;
  var frame = null, meta = null, bytes = null, cv = null, ctx = null, zones = 0, cur = null;
  var time = 0, stamp = 0, rate = 1, playing = false, heard = false, visible = true;
  var raf = 0, last = 0, hello = 0;

  new MutationObserver(function () {
    var f = wrap.querySelector('iframe');
    if (f && f !== frame) { frame = f; start(); }
  }).observe(wrap, { childList: true, subtree: true });

  function start() {
    fetch('ambilight.json?v=1').then(function (r) { return r.json(); }).then(function (j) {
      var raw = atob(j.data);
      bytes = new Uint8Array(raw.length);
      for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
      meta = j; zones = (j.top + j.side) * 2; cur = new Float32Array(zones * 3);
      cv = document.createElement('canvas');
      cv.className = 'pr-ambi'; cv.setAttribute('aria-hidden', 'true');
      wrap.insertBefore(cv, wrap.firstChild);
      ctx = cv.getContext('2d');
      size();
      if (window.ResizeObserver) new ResizeObserver(function () { size(); wake(); }).observe(wrap);
      wake();
    }).catch(function () { });
    frame.addEventListener('load', handshake);
    handshake();
  }

  /* ask the player to start reporting its time */
  function handshake() {
    clearInterval(hello);
    var tries = 0;
    hello = setInterval(function () {
      if (heard || tries++ > 80) { clearInterval(hello); return; }
      if (frame.contentWindow) frame.contentWindow.postMessage('{"event":"listening","id":"pr-ambi","channel":"widget"}', ORIGIN);
    }, 250);
  }

  window.addEventListener('message', function (e) {
    if (!frame || e.origin !== ORIGIN || e.source !== frame.contentWindow) return;
    var m;
    try { m = JSON.parse(e.data); } catch (x) { return; }
    var info = m && m.info;
    if (!info || typeof info !== 'object') return;
    heard = true;
    if (typeof info.playbackRate === 'number') rate = info.playbackRate;
    if (typeof info.currentTime === 'number') { time = info.currentTime; stamp = performance.now(); }
    if (typeof info.playerState === 'number') {
      if (playing && info.playerState !== 1 && typeof info.currentTime !== 'number') { time = position(); stamp = performance.now(); }
      playing = info.playerState === 1;
    }
    wake();
  });

  function position() { return playing ? time + Math.min(1, (performance.now() - stamp) / 1000) * rate : time; }

  /* a modest lift and richer colour; dark footage gives dim light, as a real backlight would */
  function tune(r, g, b, out, k) {
    r = 255 * Math.pow(r / 255, 0.78); g = 255 * Math.pow(g / 255, 0.78); b = 255 * Math.pow(b / 255, 0.78);
    var avg = (r + g + b) / 3;
    r = avg + (r - avg) * 1.45; g = avg + (g - avg) * 1.45; b = avg + (b - avg) * 1.45;
    var floor = Math.max(0, (22 - avg) / 22) * 0.6;          // just a hint of brand green on pure black
    r += (10 - r) * floor; g += (46 - g) * floor; b += (6 - b) * floor;
    out[k] = Math.max(0, Math.min(255, r)); out[k + 1] = Math.max(0, Math.min(255, g)); out[k + 2] = Math.max(0, Math.min(255, b));
  }

  var target = [];
  function frameStep(now) {
    raf = 0;
    if (!ctx || !heard || !visible || document.hidden) return;
    if (now - last < 32) { raf = requestAnimationFrame(frameStep); return; }     // about 30 updates a second is plenty
    var dt = last ? Math.min(0.2, (now - last) / 1000) : 0.2;
    last = now;
    wrap.classList.add('pr-ambi-on');
    var idx = Math.max(0, Math.min(meta.frames - 1, Math.round(position() * meta.fps)));
    var base = idx * zones * 3, ease = 1 - Math.exp(-dt * 9), moving = 0, z, k;
    for (z = 0; z < zones; z++) {
      k = z * 3;
      tune(bytes[base + k], bytes[base + k + 1], bytes[base + k + 2], target, k);
      for (var c = 0; c < 3; c++) { var d = target[k + c] - cur[k + c]; cur[k + c] += d * ease; moving = Math.max(moving, Math.abs(d)); }
    }
    paint();
    if (playing || moving > 1.5) raf = requestAnimationFrame(frameStep);
  }

  function size() {
    var w = wrap.offsetWidth, h = wrap.offsetHeight;
    CW = Math.round((w + SPREAD * 2) / STEP); CH = Math.round((h + SPREAD * 2) / STEP);
    cv.width = CW; cv.height = CH;
    img = ctx.createImageData(CW, CH);
  }

  var A = [0, 0, 0], B = [0, 0, 0];
  /* colour at position u (0..1) along an edge made of n zones starting at zone "first" */
  function along(first, n, u, out) {
    var f = Math.max(0, Math.min(n - 1, u * n - 0.5)), i = Math.floor(f), j = Math.min(n - 1, i + 1), t = f - i;
    var p = (first + i) * 3, q = (first + j) * 3;
    out[0] = cur[p] + (cur[q] - cur[p]) * t; out[1] = cur[p + 1] + (cur[q + 1] - cur[p + 1]) * t; out[2] = cur[p + 2] + (cur[q + 2] - cur[p + 2]) * t;
  }

  function paint() {
    var top = meta.top, side = meta.side, d = img.data;
    var x0 = M, x1 = CW - M, y0 = M, y1 = CH - M, vw = x1 - x0, vh = y1 - y0;
    for (var y = 0; y < CH; y++) {
      for (var x = 0; x < CW; x++) {
        var o = (y * CW + x) * 4, cx = x + 0.5, cy = y + 0.5;
        var dx = cx < x0 ? x0 - cx : cx > x1 ? cx - x1 : 0;
        var dy = cy < y0 ? y0 - cy : cy > y1 ? cy - y1 : 0;
        if (!dx && !dy) {                                    // under the video: only the rim matters
          if (cx > x0 + 3 && cx < x1 - 3 && cy > y0 + 3 && cy < y1 - 3) { d[o + 3] = 0; continue; }
        }
        var u = (cx - x0) / vw, v = (cy - y0) / vh, r, g, b;
        var horiz = dy > dx || (!dx && !dy && Math.min(cy - y0, y1 - cy) < Math.min(cx - x0, x1 - cx));
        if (dx && dy) {                                      // corner: blend the two edges that meet there
          along(cy < y0 ? 0 : top + side, top, u, A);
          along(cx > x1 ? top : top * 2 + side, side, v, B);
          var w = dy / (dx + dy);
          r = A[0] * w + B[0] * (1 - w); g = A[1] * w + B[1] * (1 - w); b = A[2] * w + B[2] * (1 - w);
        } else {
          if (horiz) along(cy < CH / 2 ? 0 : top + side, top, u, A);
          else along(cx > CW / 2 ? top : top * 2 + side, side, v, A);
          r = A[0]; g = A[1]; b = A[2];
        }
        var dist = Math.sqrt(dx * dx + dy * dy) / M;
        var k = dist >= 1 ? 0 : Math.pow(1 - dist, 2.1);     // bright at the frame, quickly gone
        d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255 * 0.58 * k;   // 0.58 = overall strength of the light
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  function wake() { if (!raf && ctx && heard) raf = requestAnimationFrame(frameStep); }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) wake(); }).observe(wrap);
  document.addEventListener('visibilitychange', wake);
})();
;