/* CaffCrew: service worker + floating buttons (WhatsApp, Install app). Nothing is added to the header. */
(function () {
  if ('serviceWorker' in navigator) addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  var path = location.pathname, dp = null, box, inst, wa;
  var standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  var guest = /order(\.html)?$/.test(path) || !!document.querySelector('script[data-guest]');   // restaurant's guests: no CaffCrew buttons
  var isPublic = /(\/|index|login|register|join|reset|cafe-os|restaurant-os|qr-menu|digital-menu-for-[a-z]+)(\.html)?$/.test(path);
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  addEventListener('beforeinstallprompt', function (e) { if (guest) return; e.preventDefault(); dp = e; });
  addEventListener('appinstalled', function () { dp = null; if (inst) inst.remove(); });
  function toast(m) {
    var old = document.querySelector('.dftoast'); if (old) old.remove();
    var t = document.createElement('div'); t.className = 'dftoast'; t.setAttribute('role', 'status'); t.textContent = m; document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 6000);
  }
  function make(tag, cls, label, svg) {
    var el = document.createElement(tag); el.className = 'dffab ' + cls; el.setAttribute('aria-label', label); el.title = label; el.innerHTML = svg; box.appendChild(el); return el;
  }
  function place() {   // stay above a bottom navigation bar when one is showing
    var d = document.getElementById('dock'), r = d && d.getBoundingClientRect();
    box.style.bottom = r && r.height ? (innerHeight - r.top + 12) + 'px' : '';
  }
  function mount() {
    if (guest || box || (standalone && !isPublic)) return;
    box = document.createElement('div'); box.className = 'dffabs'; document.body.appendChild(box);
    if (!standalone) {
      inst = make('button', 'dffab-install', 'Install app', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0-4.5-4.5M12 15l4.5-4.5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>');
      inst.type = 'button';
      inst.onclick = function () {
        if (dp) { dp.prompt(); dp.userChoice.then(function () { dp = null; }); }
        else if (ios) toast('Tap the Share button, then "Add to Home Screen".');
        else toast('Open the browser menu (⋮) and tap "Install app" or "Add to Home screen". If you are inside another app, open this page in Chrome first.');
      };
    }
    if (isPublic) {
      wa = make('a', 'dffab-wa', 'Chat on WhatsApp', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21l1.65-4.9A9 9 0 1 1 8 19.4z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a5 5 0 0 1-1.8-1.8l.8-1-1-2z"/></svg>');
      wa.href = 'https://wa.me/917897383084?text=' + encodeURIComponent('Hi, I want CaffCrew for my restaurant');
      wa.target = '_blank'; wa.rel = 'noopener';
    }
    place(); addEventListener('resize', place); addEventListener('load', function () { place(); number(); });
    if (document.readyState === 'complete') number();
  }
  function number() {   // use the number saved by the Super Admin
    var C = window.DF_CONFIG; if (!wa || !C || !C.SUPABASE_URL) return;
    fetch(C.SUPABASE_URL + '/rest/v1/site_content?select=data&id=eq.1', { headers: { apikey: C.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + C.SUPABASE_ANON_KEY } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (x) { var n = x && x[0] && String((x[0].data || {}).phone || '').replace(/\D/g, ''); if (n && n.length >= 8) wa.href = wa.href.replace(/wa\.me\/\d+/, 'wa.me/' + n); })
      .catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
