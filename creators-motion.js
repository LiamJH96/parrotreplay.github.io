/* Parrot Replay creator partner page: motion and interaction. No libraries, no audio.
   Two classes on <html>:
     cm-js         behaviour is bound (FAQ may collapse)
     motion-ready  scroll motion is on (only then is anything hidden; never under reduced motion)
   If this file fails to load, or throws, the page stays fully visible. */
(function () {
  'use strict';
  if (window.__cmInit) return;
  window.__cmInit = true;

  var html = document.documentElement;
  function mq(q) { return window.matchMedia ? window.matchMedia(q) : { matches: false }; }
  function onChange(m, fn) { if (m.addEventListener) m.addEventListener('change', fn); else if (m.addListener) m.addListener(fn); }
  var mqRM = mq('(prefers-reduced-motion: reduce)');
  var mqFine = mq('(hover: hover) and (pointer: fine)');
  var mqSmall = mq('(max-width: 900px)');
  function $(s, c) { return [].slice.call((c || document).querySelectorAll(s)); }
  /* each feature is isolated: one failing must not take the others down */
  function safe(fn) { try { fn(); } catch (e) { if (window.console) console.error(e); } }

  /* ================= behaviour (always on, including reduced motion) ================= */

  safe(function nav() {
    var bar = document.getElementById('nav');
    if (!bar) return;
    var tick = false;
    function upd() { tick = false; bar.classList.toggle('pin', window.pageYOffset > 50); }
    window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  });

  var closeMenu = function () { };
  safe(function menu() {
    var btn = document.getElementById('ham-btn'), list = document.getElementById('topnav');
    if (!btn || !list) return;
    function set(open) {
      list.classList.toggle('on', open);
      btn.classList.toggle('active', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    closeMenu = function () { set(false); };
    btn.addEventListener('click', function () { set(!list.classList.contains('on')); });
    document.addEventListener('keydown', function (e) {
      if ((e.key === 'Escape' || e.key === 'Esc') && list.classList.contains('on')) { set(false); btn.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (list.classList.contains('on') && !list.contains(e.target) && !btn.contains(e.target)) set(false);
    });
    list.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a')) set(false); });
    onChange(mqSmall, closeMenu);
  });

  safe(function anchors() {
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      var href = a.getAttribute('href');
      if (href.length < 2 || href === '#!') return;
      var t = null;
      try { t = document.getElementById(decodeURIComponent(href.slice(1))); } catch (err) { }
      if (!t) return;
      e.preventDefault();
      closeMenu();
      /* move keyboard focus with the view (skip link, screen readers) */
      if (!t.matches('a[href],button,input,select,textarea,[tabindex]')) {
        t.setAttribute('tabindex', '-1');
        t.classList.add('cm-target');
        t.addEventListener('blur', function () { t.removeAttribute('tabindex'); t.classList.remove('cm-target'); }, { once: true });
      }
      t.focus({ preventScroll: true });
      t.scrollIntoView({ behavior: mqRM.matches ? 'auto' : 'smooth', block: 'start' });
      if (history.pushState && location.hash !== href) history.pushState(null, '', href);
    });
  });

  safe(function faq() {
    var btns = $('.fq-q');
    if (!btns.length) return;
    function panel(b) { return document.getElementById(b.getAttribute('aria-controls')); }
    function set(b, open) {
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      var p = panel(b);
      if (p) p.classList.toggle('open', open);
    }
    var first = true;
    btns.forEach(function (b, i) {
      var open = first && b.getAttribute('aria-expanded') === 'true';
      if (open) first = false;
      set(b, open);
      b.addEventListener('click', function () {
        var was = b.getAttribute('aria-expanded') === 'true';
        var before = b.getBoundingClientRect().top;
        btns.forEach(function (o) { if (o !== b) set(o, false); });
        set(b, !was);
        /* if a long answer above collapses and would carry this question off the top, keep it in view */
        if (!was && before >= 0) setTimeout(function () {
          if (b.getBoundingClientRect().top < 70) b.scrollIntoView({ behavior: mqRM.matches ? 'auto' : 'smooth', block: 'center' });
        }, mqRM.matches ? 0 : 440);
      });
      b.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowDown') n = btns[(i + 1) % btns.length];
        else if (e.key === 'ArrowUp') n = btns[(i - 1 + btns.length) % btns.length];
        else if (e.key === 'Home') n = btns[0];
        else if (e.key === 'End') n = btns[btns.length - 1];
        if (n) { e.preventDefault(); n.focus(); }
      });
    });
    html.classList.add('cm-js');
    /* transitions are enabled a frame later so the initial collapse never animates */
    requestAnimationFrame(function () { requestAnimationFrame(function () { html.classList.add('cm-faq-anim'); }); });
  });

  safe(function year() {
    var el = document.getElementById('foot-year');
    if (el) el.textContent = String(new Date().getFullYear());
  });

  safe(function copy() {
    var timers = new WeakMap(), statusTimer = 0;
    function legacy(text) {
      var ta = document.createElement('textarea'), prev = document.activeElement, ok = false;
      ta.value = text; ta.setAttribute('readonly', ''); ta.setAttribute('aria-hidden', 'true');
      ta.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;font-size:16px';
      document.body.appendChild(ta);
      ta.select(); ta.setSelectionRange(0, text.length);
      try { ok = document.execCommand('copy'); } catch (e) { }
      document.body.removeChild(ta);
      if (prev && prev.focus) prev.focus({ preventScroll: true });
      return ok;
    }
    function statusFor(btn) {
      var n = btn.parentElement;
      while (n) { var s = n.querySelector('[data-copy-status]'); if (s) return s; n = n.parentElement; }
      return null;
    }
    function done(btn, text, ok) {
      var s = statusFor(btn);
      if (s) {
        clearTimeout(statusTimer);
        s.textContent = ok ? 'Copied to clipboard' : 'Could not copy. Please select and copy: ' + text;
        s.classList.add('is-shown');
        if (ok) statusTimer = setTimeout(function () { s.textContent = ''; s.classList.remove('is-shown'); }, 3500);
      } else if (!ok) window.prompt('Copy this:', text);
      if (ok) {
        clearTimeout(timers.get(btn));
        btn.classList.add('is-copied');
        timers.set(btn, setTimeout(function () { btn.classList.remove('is-copied'); }, 2000));
      }
    }
    document.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('button[data-copy]') : null;
      if (!btn) return;
      var text = btn.getAttribute('data-copy');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(btn, text, true); }, function () { done(btn, text, legacy(text)); });
      } else done(btn, text, legacy(text));
    });
  });

  /* ================= motion ================= */

  if (mqRM.matches || !('IntersectionObserver' in window) || !window.requestAnimationFrame) return;

  var items = [], counts = [], observers = [], extras = [], timeouts = [], dead = false;
  function later(fn, ms) { var id = setTimeout(fn, ms); timeouts.push(id); return id; }

  /* turn all motion off and leave the finished page (error, reduced motion switched on) */
  function kill() {
    if (dead) return;
    dead = true;
    html.classList.remove('motion-ready');
    observers.forEach(function (o) { o.disconnect(); });
    timeouts.forEach(clearTimeout);
    counts.forEach(function (c) { c.finish(); });
    extras.forEach(function (e) { if (e.parentNode) e.parentNode.removeChild(e); });
  }
  onChange(mqRM, function () { if (mqRM.matches) kill(); });

  function observe(cb, opts) { var o = new IntersectionObserver(cb, opts); observers.push(o); return o; }

  try {
    /* ---- headings: split into words that rise out of a mask ---- */
    var heads = $('h1[data-words], h2[data-words]');
    heads.forEach(function (h) {
      var i = 0;
      function mask(content, accent) {
        var w = document.createElement('span'), inner = document.createElement('span');
        w.className = 'cm-w'; inner.className = 'cm-wi' + (accent ? ' cm-u' : '');
        inner.style.setProperty('--i', i++);
        inner.appendChild(content); w.appendChild(inner);
        return w;
      }
      function walk(node, accent) {
        [].slice.call(node.childNodes).forEach(function (n) {
          if (n.nodeType === 3) {
            var frag = document.createDocumentFragment();
            n.textContent.split(/([ \t\r\n]+)/).forEach(function (p) {
              if (!p) return;
              if (/^[ \t\r\n]+$/.test(p)) frag.appendChild(document.createTextNode(' '));
              else frag.appendChild(mask(document.createTextNode(p), accent));
            });
            node.replaceChild(frag, n);
          } else if (n.nodeType === 1 && n.tagName !== 'BR') {
            walk(n, accent || n.classList.contains('accent'));
          }
        });
      }
      walk(h, false);
    });

    /* ---- reveals and staggered groups ---- */
    var seen = new Set();
    function addItem(el, cls) {
      if (seen.has(el)) return;
      seen.add(el); el.classList.add(cls); items.push(el);
    }
    $('[data-reveal-group]').forEach(function (g) {
      [].slice.call(g.children).forEach(function (c) {
        /* a wrapper whose own children reveal is left alone, so nothing animates twice */
        if (!/^(SCRIPT|STYLE|TEMPLATE|BR)$/.test(c.tagName) && c.getAttribute('aria-hidden') !== 'true' && !c.querySelector('[data-reveal]')) addItem(c, 'cm-item');
      });
    });
    $('[data-reveal]').forEach(function (el) { addItem(el, 'cm-item'); });
    heads.forEach(function (h) { addItem(h, 'cm-head'); });
    $('.sec-ghost').forEach(function (g) { addItem(g, 'cm-ghost'); });

    function show(el, delay) {
      if (el.classList.contains('cm-in')) return;
      el.style.setProperty('--cm-d', (delay || 0) + 'ms');
      el.classList.add('cm-in');
      /* once finished, drop the animation so hover transforms and layout are untouched */
      var words = el.classList.contains('cm-head') ? el.querySelectorAll('.cm-wi').length : 0;
      var ms = (delay || 0) + (words ? words * 70 + 1900 : el.classList.contains('cm-ghost') ? 1700 : 900);
      later(function () { el.classList.add('cm-done'); }, ms);
    }
    function instant(el) { el.classList.add('cm-in', 'cm-done'); }

    /* a late script must not blank content the visitor is already reading */
    var paint = window.performance && performance.getEntriesByName ? performance.getEntriesByName('first-contentful-paint')[0] : null;
    var late = !!window.performance && (performance.now() > 2500 || (!!paint && performance.now() - paint.startTime > 400));
    if (late) items.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top < innerHeight) instant(el); });

    html.classList.add('motion-ready');

    var fired = false;
    var step = mqSmall.matches ? 60 : 90;
    var io = observe(function (es) {
      fired = true;
      var batch = es.filter(function (e) { return e.isIntersecting; }).map(function (e) { return e.target; });
      batch.sort(function (a, b) { return a.compareDocumentPosition(b) & 4 ? -1 : 1; });
      var n = 0;
      batch.forEach(function (el) {
        io.unobserve(el);
        if (el.classList.contains('cm-item')) show(el, Math.min(n++, 6) * step);
        else show(el, 0);
      });
    }, { threshold: 0, rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { if (!el.classList.contains('cm-in')) io.observe(el); });

    function sweep() {
      items.forEach(function (el) {
        if (el.classList.contains('cm-in')) return;
        var r = el.getBoundingClientRect();
        if (r.top < innerHeight && r.bottom > 0) show(el, 0);
      });
    }
    /* safety nets: observer never reports, something on screen stays hidden, or the page bottom is inside the margin */
    if (items.length) later(function () { if (!fired && !document.hidden) kill(); }, 2500);
    later(sweep, 4000);
    var endTick = false;
    window.addEventListener('scroll', function () {
      if (endTick || dead) return;
      endTick = true;
      requestAnimationFrame(function () {
        endTick = false;
        if (window.pageYOffset + innerHeight >= html.scrollHeight - 4) sweep();
      });
    }, { passive: true });
    /* keyboard focus must never land on something invisible */
    document.addEventListener('focusin', function (e) {
      for (var n = e.target; n && n !== document.body; n = n.parentElement) if (seen.has(n) && !n.classList.contains('cm-in')) instant(n);
    });
  } catch (err) {
    kill();
    if (window.console) console.error(err);
    return;
  }

  /* ---- flow: steps light one after another, each with its progress bar ---- */
  safe(function flow() {
    $('[data-flow]').forEach(function (box) {
      var steps = $('[data-step]', box);
      if (!steps.length) return;
      var queue = [], busy = false;
      box.classList.add('cm-flow');
      steps.forEach(function (s) { s.classList.add('cm-step'); });
      function next() {
        if (!queue.length) { busy = false; return; }
        busy = true;
        var s = queue.shift(), n = steps.indexOf(s) + 1;
        s.classList.add('is-lit');
        box.style.setProperty('--flow', (n / steps.length).toFixed(3));
        later(next, 340);
      }
      var so = observe(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          /* light everything up to the furthest step now on screen, in order */
          var upto = steps.indexOf(e.target);
          for (var i = 0; i <= upto; i++) {
            if (!steps[i].cmQueued) { steps[i].cmQueued = true; queue.push(steps[i]); so.unobserve(steps[i]); }
          }
          if (!busy) { busy = true; later(next, 250); }
        });
      }, { threshold: 0.35, rootMargin: '0px 0px -10% 0px' });
      steps.forEach(function (s) { so.observe(s); });
    });
  });

  /* ---- numbers: gentle count-in, always ending on the exact original text ---- */
  safe(function count() {
    var re = /\d+(?:\.\d+)?/g;
    var co = observe(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        co.unobserve(e.target);
        counts.forEach(function (c) { if (c.el === e.target) c.run(); });
      });
    }, { threshold: 0.6 });
    $('[data-count]').forEach(function (el) {
      var nodes = [];
      (function walk(n) {
        [].slice.call(n.childNodes).forEach(function (k) {
          if (k.nodeType === 3) { if (/\d/.test(k.nodeValue)) nodes.push({ n: k, v: k.nodeValue }); }
          else if (k.nodeType === 1) walk(k);
        });
      })(el);
      if (!nodes.length) return;
      var raf = 0, over = false;
      var c = {
        el: el,
        finish: function () {
          if (over) return;
          over = true; cancelAnimationFrame(raf);
          nodes.forEach(function (o) { o.n.nodeValue = o.v; });
          el.style.minWidth = '';
          el.classList.remove('cm-counting');
        },
        run: function () {
          if (over) return;
          var t0 = null, dur = 1100;
          var w = el.getBoundingClientRect().width;
          el.classList.add('cm-counting');
          if (getComputedStyle(el).display !== 'inline') el.style.minWidth = w + 'px';
          function frame(p) {
            nodes.forEach(function (o) {
              o.n.nodeValue = o.v.replace(re, function (m) {
                var dec = (m.split('.')[1] || '').length;
                return (parseFloat(m) * p).toFixed(dec);
              });
            });
          }
          function tickF(now) {
            if (t0 === null) t0 = now;
            var p = Math.min(1, (now - t0) / dur);
            if (p >= 1) { c.finish(); return; }
            frame(1 - Math.pow(1 - p, 3));
            raf = requestAnimationFrame(tickF);
          }
          frame(0);
          raf = requestAnimationFrame(tickF);
          later(c.finish, dur + 600);
        }
      };
      counts.push(c);
      co.observe(el);
    });
    window.addEventListener('beforeprint', function () { counts.forEach(function (c) { c.finish(); }); });
  });

  /* ---- drifting pixel squares down the page edges, paused while offscreen ---- */
  safe(function pixels() {
    var secs = [];
    $('.sec-ghost').forEach(function (g) {
      var s = g.closest('section') || g.parentElement;
      if (s && secs.indexOf(s) < 0 && !s.querySelector('.sec-px, .cm-px')) secs.push(s);
    });
    if (!secs.length) return;
    var small = mqSmall.matches, n = small ? 4 : 10;
    function rnd(a, b) { return a + Math.random() * (b - a); }
    var vis = observe(function (es) {
      es.forEach(function (e) { e.target.classList.toggle('cm-live', e.isIntersecting); });
    }, { threshold: 0 });
    secs.forEach(function (s) {
      if (getComputedStyle(s).position === 'static') s.classList.add('cm-rel');
      var box = document.createElement('div');
      box.className = 'cm-px'; box.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < n; i++) {
        var e = document.createElement('i');
        var sz = Math.round(small ? rnd(4, 7) : rnd(5, 12));
        var edge = (small ? rnd(0.5, 2.5) : rnd(1, 6)).toFixed(1) + '%';
        e.style.cssText = (i % 2 ? 'left:' : 'right:') + edge + ';top:' + rnd(14, 90).toFixed(0) + '%;width:' + sz + 'px;height:' + sz + 'px;--dur:' + rnd(9, 15).toFixed(1) + 's;--dl:-' + rnd(0, 12).toFixed(1) + 's';
        if (Math.random() < 0.4) e.className = 'h';
        box.appendChild(e);
      }
      s.appendChild(box);
      extras.push(box);
      vis.observe(s);
    });
  });

  /* ---- page-provided edge squares (.px): drift only while visible ---- */
  safe(function heroPixels() {
    var boxes = $('.px');
    if (!boxes.length) return;
    var po = observe(function (es) {
      es.forEach(function (e) { e.target.classList.toggle('cm-live', e.isIntersecting); });
    }, { threshold: 0 });
    boxes.forEach(function (b) { po.observe(b); });
  });

  /* ---- soft pointer spotlight on cards (mouse / trackpad only) ---- */
  safe(function spot() {
    if (!mqFine.matches) return;
    $('[data-spot]').forEach(function (card) {
      if (getComputedStyle(card).position === 'static') card.classList.add('cm-rel');
      var wrap = document.createElement('span'), glow = document.createElement('i');
      wrap.className = 'cm-spot'; wrap.setAttribute('aria-hidden', 'true');
      wrap.appendChild(glow); card.appendChild(wrap);
      extras.push(wrap);
      var x = 0, y = 0, raf = 0;
      function paint() {
        raf = 0;
        glow.style.transform = 'translate3d(' + x.toFixed(0) + 'px,' + y.toFixed(0) + 'px,0)';
      }
      function move(e) {
        if (e.pointerType === 'touch') return;
        var r = card.getBoundingClientRect();
        x = e.clientX - r.left - card.clientLeft; y = e.clientY - r.top - card.clientTop;
        if (!raf) raf = requestAnimationFrame(paint);
        wrap.classList.add('on');
      }
      card.addEventListener('pointerenter', move, { passive: true });
      card.addEventListener('pointermove', move, { passive: true });
      card.addEventListener('pointerleave', function () { wrap.classList.remove('on'); });
    });
  });
})();

/* Phones only (CSS decides): long sections fold behind a Show/Hide button. The text stays in the page, so
   search, screen readers and the no-JS page are unaffected. Without this script nothing is ever folded. */
(function () {
  'use strict';
  try {
    var ids = ['benefits', 'expectations', 'who'];
    var secs = [];
    ids.forEach(function (id) {
      var s = document.getElementById(id);
      var head = s && s.querySelector('.sec-head');
      if (!s || !head || !head.parentNode) return;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'm-more';
      b.setAttribute('aria-expanded', 'false');
      b.textContent = 'Show details';
      b.addEventListener('click', function () {
        var open = s.classList.toggle('m-open');
        b.setAttribute('aria-expanded', open ? 'true' : 'false');
        b.textContent = open ? 'Hide details' : 'Show details';
      });
      head.parentNode.insertBefore(b, head.nextSibling);
      s.classList.add('m-fold');
      secs.push([s, b]);
    });
    function openFor(hash) {
      if (!hash || hash.length < 2) return;
      var t = null;
      try { t = document.getElementById(decodeURIComponent(hash.slice(1))); } catch (e) { return; }
      if (!t) return;
      secs.forEach(function (p) {
        if (p[0] !== t && p[0].contains(t) && !p[0].classList.contains('m-open')) { p[1].click(); t.scrollIntoView(); }
      });
    }
    openFor(location.hash);
    window.addEventListener('hashchange', function () { openFor(location.hash); });
  } catch (e) { /* page stays fully visible */ }
})();
