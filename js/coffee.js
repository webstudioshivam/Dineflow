/* CaffCrew coffee layer (index.html): scroll-triggered entrances, floating beans, parallax and coffee dust.
   Visual only. It never reads, removes or edits page content, links or data. */
(function () {
  'use strict';
  var d = document, RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.__cfOK = true;
  function $$(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  function ready(f) { d.readyState === 'loading' ? d.addEventListener('DOMContentLoaded', f) : f(); }
  function wide() { return matchMedia('(min-width:921px)').matches; }

  /* animation name -> [keyframes, duration, easing] */
  var A = {
    up:    ['cfUp', '.9s'],
    head:  ['cfHead', '1s'],
    pop:   ['cfPop', '.75s', 'cubic-bezier(.34,1.3,.64,1)'],
    left:  ['cfLeft', '1s'],
    right: ['cfRight', '1s'],
    card:  ['cfCard', '.95s'],
    plan:  ['cfPlan', '1.05s'],
    flip:  ['cfFlip', '1.1s'],
    stage: ['cfStage', '1.4s'],
    zoom:  ['cfZoom', '1.1s'],
    star:  ['cfStar', '.6s', 'cubic-bezier(.34,1.56,.64,1)'],
    word:  ['cfWord', '.9s'],
    tl:    ['cfTL', '1.15s'],
    tr:    ['cfTR', '1.15s'],
    photo: ['cfPhoto', '1.6s'],
    foot:  ['cfFoot', '1.1s'],
    swap:  ['cfSwap', '.6s']
  };

  /* [selector inside the group root, animation, base delay ms, step ms, (per-parent selector, per-parent step)] */
  var CFG = [
    { root: '#top', hero: true, items: [
      ['.kick', 'pop', 0, 0], ['h1', 'words', 150, 0], ['p.lead', 'up', 700, 0],
      ['.cta .btn', 'pop', 900, 140], ['.chips span', 'pop', 1150, 120], ['.stage', 'stage', 350, 0] ] },
    { root: '#about', items: [
      ['.head .kick', 'pop', 0, 0], ['.head h2', 'head', 120, 0], ['.abt .big', 'left', 320, 0], ['.tile', 'tile', 480, 150] ] },
    { root: '#services', items: [
      ['.head .kick', 'pop', 0, 0], ['.head h2', 'head', 120, 0], ['.svc', 'card', 320, 130] ] },
    { root: '#roles', margin: '-6%', items: [
      [':scope > h3', 'head', 0, 0], [':scope > p', 'up', 160, 0], ['.tabs', 'pop', 300, 0],
      ['.panel.on > :first-child', 'left', 480, 0], ['.panel.on > .mock', 'flip', 600, 0] ] },
    { root: '#demo', items: [
      ['.demo', 'zoom', 0, 0], ['.demo h2', 'head', 380, 0], ['.demo > p', 'up', 560, 0],
      ['.st', 'left', 700, 150], ['.demo .cta .btn', 'pop', 1200, 130] ] },
    { root: '#pricing', items: [
      ['.head .kick', 'pop', 0, 0], ['.head h2', 'head', 120, 0], ['.head p', 'up', 280, 0],
      ['.plan', 'plan', 460, 200], ['.note', 'up', 1150, 0] ] },
    { root: '#reviews', items: [
      ['.head .kick', 'pop', 0, 0], ['.head h2', 'head', 120, 0], ['.rc', 'card', 340, 170],
      ['.stars .ico', 'star', 760, 80, '.rc', 170] ] },
    { root: '#team', items: [
      ['.head h2', 'head', 0, 0], ['.head p', 'up', 260, 0], ['.tmc', 'tcard', 420, 280], ['.tmc .tp', 'photo', 700, 280] ] },
    { root: '#faq', items: [
      ['.head h2', 'head', 0, 0], ['.faq', 'up', 160, 0], ['details', 'alt', 420, 120] ] },
    { root: '#contact', items: [
      ['.head .kick', 'pop', 0, 0], ['.head h2', 'head', 120, 0], ['.head p', 'up', 280, 0],
      ['.cc', 'alt', 450, 150], ['.cc .ib', 'pop', 750, 150] ] },
    { root: 'footer', margin: '0%', items: [ ['.wrap', 'foot', 0, 0], ['.wrap > span', 'up', 450, 160] ] }
  ];

  function after(el, cb) {
    var done = false;
    function fin() { if (done) return; done = true; el.classList.remove('cf-r', 'cf-in'); ['--a', '--t', '--e', '--d'].forEach(function (p) { el.style.removeProperty(p); }); }
    el.addEventListener('animationend', function f(e) { if (e.target === el) { el.removeEventListener('animationend', f); fin(); } });
    return fin;
  }
  function play(el, name, delay) {
    var a = A[name]; if (!a) return;
    el.style.setProperty('--a', a[0]); el.style.setProperty('--t', a[1]);
    if (a[2]) el.style.setProperty('--e', a[2]);
    el.style.setProperty('--d', Math.round(delay) + 'ms');
    var fin = after(el);
    el.classList.add('cf-r');
    void el.offsetWidth;
    el.classList.add('cf-in');
    setTimeout(fin, parseFloat(a[1]) * 1000 + delay + 700);
  }
  function show(el) { el.classList.remove('cf-r', 'cf-in'); }

  /* hero headline: split into words for a cinematic word-by-word entrance */
  function splitWords(h) {
    if (h.__cfw) return h.__cfw;
    var txt = h.textContent.replace(/\s+/g, ' ').trim(); h.setAttribute('aria-label', txt); h.textContent = '';
    var out = [];
    txt.split(' ').forEach(function (w, i, arr) {
      var s = d.createElement('span'); s.className = 'cf-wd cf-r'; s.setAttribute('aria-hidden', 'true'); s.textContent = w; h.appendChild(s); out.push(s);
      if (i < arr.length - 1) h.appendChild(d.createTextNode(' '));
    });
    h.classList.remove('cf-r'); return (h.__cfw = out);
  }

  function resolve(g) {
    var root = d.querySelector(g.root); if (!root) return [];
    var list = [];
    g.items.forEach(function (it) {
      var sel = it[0], anim = it[1], base = it[2] || 0, step = it[3] || 0, per = it[4], pstep = it[5] || 0;
      var els = $$(sel, root); if (sel.indexOf(':scope') === 0) els = $$(sel, root);
      if (anim === 'words') {
        els.forEach(function (h) { splitWords(h).forEach(function (w, i) { list.push({ el: w, anim: 'word', delay: base + i * 95 }); }); });
        return;
      }
      var parents = per ? $$(per, root) : null;
      els.forEach(function (el, i) {
        var n = anim, dl = base + i * step;
        if (per) { var p = el.closest(per), pi = parents.indexOf(p); dl = base + pi * pstep + $$(sel, p).indexOf(el) * step; }
        if (n === 'tile') n = wide() ? 'right' : 'pop';
        if (n === 'alt') n = i % 2 ? 'right' : 'left';
        if (n === 'tcard') n = i % 2 ? 'tr' : 'tl';
        list.push({ el: el, anim: n, delay: dl });
      });
    });
    return list;
  }

  function prepare(g) {              /* hide the items right away so nothing flashes before its turn */
    g.list = resolve(g);
    g.list.forEach(function (x) { x.el.classList.add('cf-r'); });
  }
  function reveal(g, instant) {
    if (g.done) return; g.done = true;
    g.list.forEach(function (x) { instant ? show(x.el) : play(x.el, x.anim, x.delay); });
  }

  /* ---------- scroll reveal ---------- */
  function initReveal() {
    if (RM || !('IntersectionObserver' in window)) { $$('.cf-r').forEach(show); return; }
    var groups = [];
    CFG.forEach(function (g) {
      var root = d.querySelector(g.root); if (!root) return;
      g.node = root; prepare(g); groups.push(g);
    });
    function start(g) {
      var go = function () { reveal(g, false); };
      if (g.hero) waitSplash(go); else go();
    }
    groups.forEach(function (g) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (g.done) return;
          if (e.isIntersecting) { io.disconnect(); start(g); }
          else if (e.boundingClientRect.top < 0) { io.disconnect(); reveal(g, true); }   /* already scrolled past */
        });
      }, { rootMargin: '0px 0px ' + (g.margin || '-10%') + ' 0px', threshold: 0 });
      io.observe(g.node);
    });
    /* page bottom reached: make sure nothing is left hidden */
    addEventListener('scroll', function () {
      if (innerHeight + scrollY >= d.documentElement.scrollHeight - 4) groups.forEach(function (g) { if (!g.done) start(g); });
    }, { passive: true });
    /* safety net: never leave content invisible */
    setTimeout(function () { groups.forEach(function (g) { if (!g.done && g.node.getBoundingClientRect().top < innerHeight) start(g); }); }, 4500);
  }
  function waitSplash(cb) {
    var t0 = Date.now();
    (function chk() { if (!d.getElementById('dfsplash') || Date.now() - t0 > 5200) { setTimeout(cb, 120); return; } setTimeout(chk, 80); })();
  }

  /* tab switch: the freshly shown panel animates in again */
  function initTabs() {
    $$('.tab').forEach(function (b) {
      b.addEventListener('click', function () {
        if (RM) return;
        setTimeout(function () {
          var p = d.querySelector('.panel.on'); if (!p) return;
          $$(':scope > *', p).forEach(function (c, i) { c.classList.remove('cf-r', 'cf-in'); play(c, i ? 'flip' : 'left', i * 120); });
        }, 0);
      });
    });
  }

  /* ---------- floating beans + parallax ---------- */
  function initBeans() {
    var edge = $$('.cf-eb').map(function (el, i) {
      return { el: el, amp: +(el.dataset.amp || 14), rot: +(el.dataset.rot || 0), ra: +(el.dataset.ra || 4), ph: +(el.dataset.ph || i * 1.3), dp: +(el.dataset.d || .5), fx: +(el.dataset.fx || 1) };
    });
    var free = $$('.cf-fb').map(function (el, i) {
      return { el: el, amp: +(el.dataset.amp || 40), ph: +(el.dataset.ph || i * 1.7), dp: +(el.dataset.d || .8), k: +(el.dataset.k || 1) };
    });
    var mx = 0, my = 0, sy = 0, raf = 0;
    function frame() {
      raf = 0;
      var y = sy;
      edge.forEach(function (b) {
        var s = Math.sin(y / 520 * b.dp + b.ph);
        b.el.style.transform = 'translate3d(' + (mx * 22 * b.dp).toFixed(1) + 'px,' + (s * b.amp + my * 12 * b.dp).toFixed(1) + 'px,0) rotate(' + (b.rot + s * b.ra).toFixed(2) + 'deg) scaleX(' + b.fx + ')';
      });
      free.forEach(function (b) {
        var s = Math.sin(y / 380 * b.k + b.ph), c = Math.cos(y / 560 * b.k + b.ph);
        b.el.style.transform = 'translate3d(' + (c * b.amp * .6 + mx * 34 * b.dp).toFixed(1) + 'px,' + (s * b.amp + my * 24 * b.dp).toFixed(1) + 'px,0)';
      });
    }
    function req() { if (!raf) raf = requestAnimationFrame(frame); }
    addEventListener('scroll', function () { sy = scrollY; req(); }, { passive: true });
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
      addEventListener('pointermove', function (e) { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; req(); }, { passive: true });
    }
    sy = scrollY; frame();
    return function () { return sy; };
  }

  /* ---------- coffee dust (tiny drifting particles) ---------- */
  function initDust(getY) {
    var c = d.getElementById('cf-dust'); if (!c || RM) return;
    var ctx = c.getContext('2d'); if (!ctx) return;
    var DPR = Math.min(devicePixelRatio || 1, 1.5), W = 0, H = 0, P = [], N = innerWidth < 700 ? 24 : 54, lastY = scrollY, vis = true;
    function size() { W = c.width = Math.round(innerWidth * DPR); H = c.height = Math.round(innerHeight * DPR); }
    function mk(init) {
      var r = (Math.random() * 1.9 + .6) * DPR;
      return { x: Math.random() * W, y: init ? Math.random() * H : H + 12, r: r, vy: -(Math.random() * .28 + .07) * DPR, vx: (Math.random() - .5) * .14 * DPR,
        a: Math.random() * .5 + .2, ph: Math.random() * 6.28, tw: Math.random() * .03 + .01, col: Math.random() < .35 ? '255,222,176' : '205,128,66' };
    }
    size(); for (var i = 0; i < N; i++) P.push(mk(true));
    addEventListener('resize', function () { size(); });
    d.addEventListener('visibilitychange', function () { vis = !d.hidden; if (vis) tick(); });
    function tick() {
      if (!vis) return;
      var y = scrollY, dy = y - lastY; lastY = y;
      ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter';
      for (var i = 0; i < P.length; i++) {
        var p = P[i]; p.ph += p.tw; p.x += p.vx + Math.sin(p.ph) * .16 * DPR; p.y += p.vy - dy * p.r * .05;
        if (p.y < -12) { P[i] = mk(false); continue; } if (p.y > H + 40) p.y = -8; if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10;
        var al = p.a * (.55 + .45 * Math.sin(p.ph * 3));
        ctx.beginPath(); ctx.fillStyle = 'rgba(' + p.col + ',' + al.toFixed(3) + ')'; ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
        if (p.r > 1.9 * DPR) { ctx.beginPath(); ctx.fillStyle = 'rgba(' + p.col + ',' + (al * .18).toFixed(3) + ')'; ctx.arc(p.x, p.y, p.r * 3.2, 0, 6.2832); ctx.fill(); }
      }
      requestAnimationFrame(tick);
    }
    tick();
  }

  ready(function () {
    initReveal();
    initTabs();
    if (!RM) { var gy = initBeans(); initDust(gy); } else { initBeans(); }
  });
})();
