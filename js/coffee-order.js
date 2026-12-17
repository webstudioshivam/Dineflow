/* CaffCrew coffee layer for order.html: floating beans + parallax, coffee dust, first-view entrance animations.
   VISUAL ONLY. Never reads/edits menu data, cart, orders or handlers. order.html re-renders #app on every cart/status
   change, so each animated element gets a stable key and animates only the FIRST time that key is seen. */
(function () {
  'use strict';
  var d = document, RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $$(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  function ready(f) { d.readyState === 'loading' ? d.addEventListener('DOMContentLoaded', f) : f(); }
  var phone = function () { return matchMedia('(max-width:700px)').matches; };
  var lite = (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
  if (lite) d.documentElement.classList.add('co-lite');

  /* ---------- scene: beans + parallax + dust ---------- */
  function initScene() {
    var scene = d.querySelector('.co-scene'); if (!scene || RM) return;
    var edge, free, mx = 0, my = 0, sy = scrollY, raf = 0, k = phone() ? .6 : 1;
    function collect() {
      k = phone() ? .6 : 1;
      edge = $$('.co-eb').filter(function (e) { return e.offsetParent !== null; }).map(function (el, i) {
        return { el: el, amp: +(el.dataset.amp || 12), rot: +(el.dataset.rot || 0), ra: +(el.dataset.ra || 4), ph: +(el.dataset.ph || i * 1.3), dp: +(el.dataset.d || .5), fx: +(el.dataset.fx || 1) };
      });
      free = lite ? [] : $$('.co-fb').filter(function (e) { return e.offsetParent !== null; }).map(function (el, i) {
        return { el: el, amp: +(el.dataset.amp || 30), ph: +(el.dataset.ph || i * 1.7), dp: +(el.dataset.d || .8), k: +(el.dataset.k || 1) };
      });
    }
    function frame() {
      raf = 0;
      edge.forEach(function (b) {
        var s = Math.sin(sy / 520 * b.dp + b.ph);
        b.el.style.transform = 'translate3d(' + (mx * 18 * b.dp).toFixed(1) + 'px,' + (s * b.amp * k + my * 10 * b.dp).toFixed(1) + 'px,0) rotate(' + (b.rot + s * b.ra * k).toFixed(2) + 'deg) scaleX(' + b.fx + ')';
      });
      free.forEach(function (b) {
        var s = Math.sin(sy / 380 * b.k + b.ph), c = Math.cos(sy / 560 * b.k + b.ph);
        b.el.style.transform = 'translate3d(' + (c * b.amp * .5 * k + mx * 26 * b.dp).toFixed(1) + 'px,' + (s * b.amp * k + my * 18 * b.dp).toFixed(1) + 'px,0)';
      });
    }
    function req() { if (!raf) raf = requestAnimationFrame(frame); }
    collect(); frame();
    addEventListener('scroll', function () { sy = scrollY; req(); }, { passive: true });
    var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { collect(); req(); initDustSize(); }, 200); });
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
      addEventListener('pointermove', function (e) { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; req(); }, { passive: true });
    }
    initDust();
  }

  var dustSize = function () {};
  function initDustSize() { dustSize(); }
  function initDust() {
    var c = d.getElementById('co-dust'); if (!c) return;
    var ctx = c.getContext('2d'); if (!ctx) return;
    var mob = phone(), DPR = mob ? 1 : Math.min(devicePixelRatio || 1, 1.5), W = 0, H = 0, P = [], vis = true, last = 0;
    var N = lite ? 8 : mob ? 14 : 44, gap = mob ? 33 : 16, lastY = scrollY;
    dustSize = function () { W = c.width = Math.round(innerWidth * DPR); H = c.height = Math.round(innerHeight * DPR); };
    function mk(init) {
      var r = (Math.random() * 1.7 + .6) * DPR;
      return { x: Math.random() * W, y: init ? Math.random() * H : H + 10, r: r, vy: -(Math.random() * .26 + .07) * DPR, vx: (Math.random() - .5) * .14 * DPR,
        a: Math.random() * .45 + .2, ph: Math.random() * 6.28, tw: Math.random() * .03 + .01, col: Math.random() < .35 ? '255,222,176' : '205,128,66' };
    }
    dustSize(); for (var i = 0; i < N; i++) P.push(mk(true));
    d.addEventListener('visibilitychange', function () { vis = !d.hidden; if (vis) requestAnimationFrame(tick); });
    function tick(t) {
      if (!vis) return;
      requestAnimationFrame(tick);
      if (t - last < gap) return; last = t;
      var y = scrollY, dy = y - lastY; lastY = y;
      ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter';
      for (var i = 0; i < P.length; i++) {
        var p = P[i]; p.ph += p.tw; p.x += p.vx + Math.sin(p.ph) * .16 * DPR; p.y += p.vy - dy * p.r * .04;
        if (p.y < -12) { P[i] = mk(false); continue; } if (p.y > H + 40) p.y = -8; if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10;
        var al = p.a * (.55 + .45 * Math.sin(p.ph * 3));
        ctx.beginPath(); ctx.fillStyle = 'rgba(' + p.col + ',' + al.toFixed(3) + ')'; ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
      }
    }
    requestAnimationFrame(tick);
  }

  /* ---------- first-view entrance animations ---------- */
  if (RM || !('IntersectionObserver' in window) || !('MutationObserver' in window)) { ready(initScene); return; }

  var seen = Object.create(null);    /* key -> true once that element has been shown/animated */
  var pending = [];                   /* hidden elements waiting to scroll into view */
  var dataOf = function (el, n) { return el.getAttribute('data-' + n) || ''; };
  var txt = function (el) { return (el.textContent || '').trim().slice(0, 40); };
  /* [selector, animation, step ms, key(el)] */
  var T = [
    ['#app > header', 'up', 0, function () { return 'hdr'; }],
    ['#app > .topbar', 'pop', 0, function () { return 'top'; }],
    ['#app > .otype', 'up', 0, function () { return 'otype'; }],
    ['#app > #banner', 'zoom', 0, function () { return 'banner'; }],
    ['#app > .chips .cico', 'pop', 45, function (e) { return 'cico:' + dataOf(e, 'cat'); }],
    ['#app > .vegf', 'up', 0, function () { return 'veg'; }],
    ['#list .sec', 'up', 60, function (e) { var b = e.querySelector('[data-cat]'); return 'sec:' + (b ? dataOf(b, 'cat') : txt(e)); }],
    ['#list > .cat', 'up', 60, function (e) { return 'cat:' + txt(e); }],
    ['#list .pc', 'card', 75, function (e) { var b = e.querySelector('[data-open]'); return 'pc:' + (b ? dataOf(b, 'open') : txt(e)); }],
    ['#list .dish', 'card', 75, function (e) { return 'dish:' + dataOf(e, 'id'); }],
    ['#list > .offer', 'zoom', 80, function (e) { return 'offer:' + dataOf(e, 'bn'); }],
    ['#app > .wrap:not(#list) > .hero', 'pop', 0, function () { return 'st-hero'; }],
    ['#app > .wrap:not(#list) > .steps', 'up', 0, function () { return 'st-steps'; }],
    ['#app > .wrap:not(#list) > .card:not(.billbox)', 'card', 90, function (e) {
      var i = $$('#app > .wrap:not(#list) > .card:not(.billbox)').indexOf(e); return i < 2 ? 'st-card' + i : ''; }],
    ['#app > .wrap:not(#list) > .billbox', 'up', 0, function () { return 'st-bill'; }]
  ];
  var ANIM = { up: 'coUp', card: 'coCard', pop: 'coPop', zoom: 'coZoom' };
  var DUR = { up: '.7s', card: '.75s', pop: '.6s', zoom: '.8s' };
  var EASE = { pop: 'cubic-bezier(.34,1.3,.64,1)' };

  function clean(el) {
    el.classList.remove('co-r', 'co-in');
    ['--a', '--t', '--e', '--d'].forEach(function (p) { el.style.removeProperty(p); });
  }
  function play(el, anim, delay) {
    el.style.setProperty('--a', ANIM[anim]); el.style.setProperty('--t', DUR[anim]);
    if (EASE[anim]) el.style.setProperty('--e', EASE[anim]);
    el.style.setProperty('--d', Math.round(delay) + 'ms');
    el.classList.add('co-in');
    var done = false, fin = function () { if (!done) { done = true; clean(el); } };
    el.addEventListener('animationend', function f(ev) { if (ev.target === el) { el.removeEventListener('animationend', f); fin(); } });
    setTimeout(fin, parseFloat(DUR[anim]) * 1000 + delay + 600);
  }

  var io = new IntersectionObserver(function (entries) {
    var vis = entries.filter(function (e) { return e.isIntersecting && e.target.isConnected; });
    entries.forEach(function (e) { if (!e.target.isConnected) io.unobserve(e.target); });
    vis.sort(function (a, b) { var A = a.boundingClientRect, B = b.boundingClientRect; return (Math.round(A.top / 12) - Math.round(B.top / 12)) || (A.left - B.left); });
    vis.forEach(function (e, i) {
      var el = e.target, m = el.__co; io.unobserve(el); if (!m) return;
      seen[m.key] = true;
      pending = pending.filter(function (x) { return x !== el; });
      play(el, m.anim, Math.min(i * (m.step || 70), 420));
    });
  }, { rootMargin: '0px 0px -4% 0px', threshold: 0 });

  function prepare(el, cfg) {
    if (el.__co) return;
    var key; try { key = cfg[3](el); } catch (e) { key = ''; }
    if (!key) return;
    el.__co = { key: key, anim: cfg[1], step: cfg[2] };
    if (seen[key]) return;            /* already shown once: render it plainly, no hide, no replay */
    el.classList.add('co-r'); pending.push(el); io.observe(el);
  }
  function scan(root) {
    T.forEach(function (cfg) {
      var list = [];
      if (root.nodeType === 1 && root.matches && root.matches(cfg[0])) list.push(root);
      if (root.querySelectorAll) list = list.concat($$(cfg[0], root));
      list.forEach(function (el) { prepare(el, cfg); });
    });
  }

  /* cart rows animate in place the first time each row is seen (old per-render animation is disabled in css) */
  function scanCart(root) {
    var rows = root.nodeType === 1 && root.matches('.cl') ? [root] : $$('.cl', root.nodeType === 1 ? root : d);
    var n = 0;
    rows.forEach(function (el) {
      var key = 'cl:' + dataOf(el, 'row'); if (seen[key]) return;
      seen[key] = true; el.__co = { key: key }; play(el, 'card', n++ * 55);
    });
  }

  function watch(target, fn) {
    if (!target) return;
    new MutationObserver(function (recs) {
      pending = pending.filter(function (el) { if (el.isConnected) return true; io.unobserve(el); return false; });
      recs.forEach(function (r) { Array.prototype.forEach.call(r.addedNodes, function (n) { if (n.nodeType === 1) fn(n); }); });
    }).observe(target, { childList: true, subtree: true });
  }

  ready(function () {
    initScene();
    var app = d.getElementById('app'); scan(app);
    watch(app, scan);
    watch(d.getElementById('sheetIn'), scanCart);
    /* safety net: never leave something in view invisible */
    setTimeout(function () {
      pending.forEach(function (el) {
        if (!el.isConnected) return; var r = el.getBoundingClientRect();
        if (r.top < innerHeight && r.bottom > 0 && r.right > 0 && r.left < innerWidth && r.width && el.classList.contains('co-r') && !el.classList.contains('co-in')) { io.unobserve(el); seen[el.__co.key] = true; clean(el); }
      });
    }, 4500);
  });
})();
