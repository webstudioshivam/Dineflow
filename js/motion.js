/* CaffCrew motion layer (see css/motion.css). Visual only: never reads or changes app data. */
(function () {
  'use strict';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var d = document, T0 = performance.now(), FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
  function all(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  function ready(f) { d.readyState === 'loading' ? d.addEventListener('DOMContentLoaded', f) : f(); }

  ready(function () {
    var body = d.body; if (!body) return;
    /* aurora + progress */
    var au = d.createElement('div'); au.className = 'mo-aurora'; au.setAttribute('aria-hidden', 'true'); au.innerHTML = '<i></i><i></i><i></i>'; body.appendChild(au);
    var pr = d.createElement('div'); pr.className = 'mo-prog'; pr.setAttribute('aria-hidden', 'true'); body.appendChild(pr);
    var st = false;
    function sp() { st = false; var h = d.documentElement.scrollHeight - innerHeight; pr.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, scrollY / h) : 0) + ')'; }
    addEventListener('scroll', function () { if (!st) { st = true; requestAnimationFrame(sp); } }, { passive: true }); sp();
    if (FINE) { var pq = 0, px = 0, py = 0;
      addEventListener('pointermove', function (e) { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; if (!pq) pq = requestAnimationFrame(function () { pq = 0; au.style.setProperty('--px', px.toFixed(3)); au.style.setProperty('--py', py.toFixed(3)); }); }, { passive: true }); }

    /* 3D headline letters (re-applied whenever the language system rewrites a heading) */
    var HSEL = '.df-entry .box h1, .df-entry .brand h2';
    function split(el) {
      if (el.querySelector('*')) return; var txt = el.textContent; if (!txt.trim() || txt.length > 90) return;
      el.setAttribute('aria-label', txt.trim()); el.textContent = ''; var k = 0;
      txt.split(/(\s+)/).forEach(function (w) {
        if (!w) return; if (/^\s+$/.test(w)) { el.appendChild(d.createTextNode(' ')); return; }
        var ws = d.createElement('span'); ws.className = 'mo-w'; ws.setAttribute('aria-hidden', 'true');
        w.split('').forEach(function (ch) { var s = d.createElement('span'); s.className = 'mo-c'; s.textContent = ch; s.style.setProperty('--ci', k++); ws.appendChild(s); });
        el.appendChild(ws);
      });
    }
    all(HSEL).forEach(split);

    /* entrance: initial render + first data load only (so live re-renders never flicker) */
    var SEL = '.top,.nav a,.stat,.panel,.item,.o,.col,.row,.qrcard,.box>*:not(form),.box form>*,.brand li,.brand small,.side .mlogo';
    function tag(scope) {
      var list = (scope.matches && scope.matches(SEL) ? [scope] : []).concat(all(SEL, scope));
      list.forEach(function (el) {
        if (el.classList.contains('mo-in') || (el.parentElement && el.parentElement.closest('.mo-in')) || el.closest('[hidden]')) return;
        var i = el.parentNode ? Array.prototype.indexOf.call(el.parentNode.children, el) : 0;
        el.style.setProperty('--mi', Math.min(i, 12)); el.classList.add('mo-in');
        var done = function () { el.classList.remove('mo-in'); el.style.removeProperty('--mi'); };
        el.addEventListener('animationend', function f(e) { if (e.target === el) { el.removeEventListener('animationend', f); done(); } });
        setTimeout(done, 1800);
      });
    }
    tag(body);

    /* live number count-up on stat cards, badge pop on column counts */
    function count(el) {
      var txt = el.textContent.trim(), m = txt.match(/^([^\d\-]*)(-?[\d,]*\.?\d+)(.*)$/); if (!m) return;
      var to = parseFloat(m[2].replace(/,/g, '')); if (isNaN(to)) return;
      var from = el._mv === undefined ? 0 : el._mv; el._mv = to; if (from === to) return;
      var gen = el._mg = (el._mg || 0) + 1, dec = (m[2].split('.')[1] || '').length, comma = m[2].indexOf(',') > -1, t0 = performance.now();
      function fmt(v) { var s = v.toFixed(dec); return comma ? Number(s).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : s; }
      (function f(n) {
        if (gen !== el._mg) return;
        var u = Math.min(1, (n - t0) / 750), e = 1 - Math.pow(1 - u, 4), s = u < 1 ? m[1] + fmt(from + (to - from) * e) + m[3] : txt;
        el._own = s; el.textContent = s; if (u < 1) requestAnimationFrame(f);
      })(t0);
    }
    function pop(el) {
      if (el._pt === el.textContent) return; var first = el._pt === undefined; el._pt = el.textContent; if (first) return;
      el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.7,.7)', offset: .3 }, { transform: 'scale(.85,1.2)', offset: .6 }, { transform: 'scale(1)' }], { duration: 480, easing: 'cubic-bezier(.2,.9,.3,1)' });
    }
    all('.col h3 span').forEach(function (e) { e._pt = e.textContent; });
    var mo = new MutationObserver(function (ms) {
      var early = performance.now() - T0 < 5000;
      ms.forEach(function (m) {
        if (early) m.addedNodes.forEach(function (n) { if (n.nodeType === 1) tag(n); });
        var el = m.target.nodeType === 3 ? m.target.parentElement : m.target; if (!el || !el.closest) return;
        var hd = el.closest('.df-entry .box h1, .df-entry .brand h2'); if (hd && !hd.querySelector('.mo-w')) split(hd);
        var sb = el.closest('.stat b'); if (sb && sb._own !== sb.textContent) count(sb);
        var bs = el.closest('.col h3 span'); if (bs) pop(bs);
        if (m.addedNodes.length) m.addedNodes.forEach(function (n) { if (n.nodeType === 1) { all('.stat b', n).forEach(count); if (n.matches && n.matches('.stat b')) count(n); } });
      });
    });
    mo.observe(body, { childList: true, characterData: true, subtree: true });
    all('.stat b').forEach(count);

    /* buttons: ripple + sheen host */
    function host(b) { if (b._mh) return; b._mh = 1; if (getComputedStyle(b).position === 'static') b.classList.add('mo-rel'); b.classList.add('mo-host'); }
    d.addEventListener('pointerover', function (e) { var b = e.target.closest && e.target.closest('.btn'); if (b) host(b); }, { passive: true });
    d.addEventListener('pointerdown', function (e) {
      var b = e.target.closest && e.target.closest('.btn,.dfinstall'); if (!b || b.disabled) return; host(b);
      var r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2, i = d.createElement('span'); i.className = 'mo-rip';
      i.style.cssText = 'width:' + s + 'px;height:' + s + 'px;left:' + (e.clientX - r.left - s / 2) + 'px;top:' + (e.clientY - r.top - s / 2) + 'px';
      b.appendChild(i); setTimeout(function () { i.remove(); }, 650);
    }, { passive: true });

    /* pointer tilt + glare on cards (desktop only; never on cards holding form fields) */
    if (FINE) {
      var TS = '.stat,.o,.qrcard,.item,.panel', cur = null, rect = null, raf = 0, lx = 0, ly = 0;
      function rel(el) { el.classList.remove('mo-live'); el.style.setProperty('--mrx', '0deg'); el.style.setProperty('--mry', '0deg'); clearTimeout(el._mt); el._mt = setTimeout(function () { if (el !== cur) el.classList.remove('mo-tilt', 'mo-rel'); }, 520); }
      function grab(el) { clearTimeout(el._mt); rect = el.getBoundingClientRect(); if (getComputedStyle(el).position === 'static') el.classList.add('mo-rel'); el.classList.add('mo-tilt', 'mo-live'); }
      function upd() {
        raf = 0; if (!cur || !rect) return;
        var x = (lx - rect.left) / rect.width, y = (ly - rect.top) / rect.height, amp = Math.max(1.2, Math.min(7, 1800 / rect.width));
        cur.style.setProperty('--mrx', ((.5 - y) * amp * 2).toFixed(2) + 'deg'); cur.style.setProperty('--mry', ((x - .5) * amp * 2).toFixed(2) + 'deg');
        cur.style.setProperty('--mgx', (x * 100).toFixed(1) + '%'); cur.style.setProperty('--mgy', (y * 100).toFixed(1) + '%');
      }
      d.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        var el = e.target.closest && e.target.closest(TS); if (el && el.querySelector('input,select,textarea')) el = null;
        if (el !== cur) { if (cur) rel(cur); cur = el; if (cur) grab(cur); }
        if (cur) { lx = e.clientX; ly = e.clientY; if (!raf) raf = requestAnimationFrame(upd); }
      }, { passive: true });
      d.documentElement.addEventListener('mouseleave', function () { if (cur) { var c = cur; cur = null; rel(c); } });
      addEventListener('scroll', function () { if (cur) { var c = cur; cur = null; rel(c); } }, { passive: true });
    }
  });
})();
