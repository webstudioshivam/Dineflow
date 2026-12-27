/* CaffCrew launch splash: emerald 3D wordmark. Once per session; ?splash=1 forces it; tap to skip. */
(function () {
  var rm = false;
  try {
    var force = location.search.indexOf('splash=1') > -1;
    if (!force) {
      var nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
      var always = !!window.DF_SPLASH_ALWAYS;   // order.html (menu): show on every fresh open and refresh
      if (nav.type === 'back_forward' || (nav.type === 'reload' && !always)) return;
      var interrupted = sessionStorage.getItem('df_splash_pending') === '1';   // previous page redirected away mid-splash
      var entry = true;                                                         // app launch / outside link = no same-site referrer
      try { entry = !document.referrer || new URL(document.referrer).origin !== location.origin; } catch (e) {}
      if (!interrupted && !entry && !always) return;
    }
    sessionStorage.setItem('df_splash_pending', '1');
    rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) { return; }
  var css = '#dfsplash{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:#FFF;transition:opacity .5s;overflow:hidden;perspective:900px}' +
  '#dfsplash.out{opacity:0;pointer-events:none}' +
  '#dfsplash .dfbg{position:absolute;inset:0;background:center/cover no-repeat}' +
  '#dfsplash .dfbg:not([style*=url]){display:none}' +
  '#dfsplash .dfc{position:relative;display:flex;flex-direction:column;align-items:center;gap:14px;max-width:92%;text-align:center}' +
  '#dfsplash.pic .dfc{background:rgba(255,255,255,.9);padding:18px 22px;border-radius:20px}' +
  '#dfsplash .dft{font:400 18px/1.35 "Times New Roman",Times,serif;color:#065F46}' +
  '#dfsplash.land .dft{color:#000;font:700 18px/1.4 Lato,sans-serif}' +
  '#dfsplash .dfw{display:flex;transform-style:preserve-3d;font:700 clamp(32px,10.5vw,68px)/1.2 "Times New Roman",Times,serif;transform:rotateX(10deg) rotateY(-12deg);filter:drop-shadow(0 18px 14px rgba(6,70,50,.28))}' +
  '#dfsplash.go .dfw{animation:dfsway 3.4s ease-in-out both}' +
  '@keyframes dfsway{from{transform:rotateX(16deg) rotateY(-22deg) scale(.92)}to{transform:rotateX(6deg) rotateY(8deg) scale(1)}}' +
  '#dfsplash .dfl{position:relative;transform-style:preserve-3d;opacity:0}' +
  '#dfsplash.go .dfl{animation:dfin .8s cubic-bezier(.2,.9,.3,1.2) both;animation-delay:calc(var(--i)*80ms)}' +
  '@keyframes dfin{from{opacity:0;transform:translateY(50px) rotateX(-90deg)}to{opacity:1;transform:none}}' +
  '#dfsplash .dfl i{font-style:normal;position:absolute;left:0;top:0}' +
  '#dfsplash .dfl b{display:block;font:inherit;color:transparent;background:linear-gradient(to top,#0E7A55 50%,#D5F0E4 50%) 0 0/100% 200%;-webkit-background-clip:text;background-clip:text}' +
  '#dfsplash.go .dfl b{animation:dffill 1.2s ease-in-out both;animation-delay:calc(.9s + var(--i)*110ms)}' +
  '@keyframes dffill{from{background-position:0 0}to{background-position:0 100%}}' +
  '#dfsplash.rm *{animation:none!important;opacity:1!important}#dfsplash.rm .dfl b{background-position:0 100%}';
  css += '@media(min-aspect-ratio:1/1){#dfsplash .dfbg{background-size:contain}}';   // desktop: show the whole 9:16 image
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var box = document.createElement('div'); box.id = 'dfsplash'; if (rm) box.className = 'rm'; box.setAttribute('role', 'presentation');
  var word = document.createElement('div'); word.className = 'dfw'; word.setAttribute('aria-label', 'CaffCrew');
  'CaffCrew'.split('').forEach(function (ch, n) {
    var l = document.createElement('span'); l.className = 'dfl'; l.style.setProperty('--i', n);
    for (var d = 9; d >= 1; d--) {
      var y = document.createElement('i'); y.textContent = ch; y.setAttribute('aria-hidden', 'true');
      y.style.transform = 'translateZ(' + (-d * 2) + 'px)'; y.style.color = 'rgb(' + (8 - d / 2) + ',' + (84 - d * 4) + ',' + (60 - d * 3) + ')'; l.appendChild(y);
    }
    var f = document.createElement('b'); f.textContent = ch; l.appendChild(f); word.appendChild(l);
  });
  var bg = document.createElement('div'); bg.className = 'dfbg';
  var wrap = document.createElement('div'); wrap.className = 'dfc';
  var hello = document.createElement('div'); hello.className = 'dft';
  wrap.appendChild(word); wrap.appendChild(hello); box.appendChild(bg); box.appendChild(wrap); document.documentElement.appendChild(box);
  function paint(c) {
    var u = c && /^https:\/\//.test(c.url || '') ? c.url : '';
    bg.style.backgroundImage = u ? 'url(' + JSON.stringify(u) + ')' : '';
    box.classList.toggle('pic', !!u); hello.textContent = (c && c.text) || '';
  }
  // Menu page only: each cafe's own background and welcome text (cached for the next visit).
  if (window.DF_SPLASH_ALWAYS) {
    var key = 'df_splash_cfg_' + new URLSearchParams(location.search).get('r');
    try { paint(JSON.parse(localStorage.getItem(key))); } catch (e) {}
    window.dfSplashSet = function (url, text) { var c = { url: url, text: text }; paint(c); try { localStorage.setItem(key, JSON.stringify(c)); } catch (e) {} };
  }
  // Landing and login pages: background and black tagline set by the Super Admin (cached for the next visit).
  var kind = window.DF_SPLASH_LANDING ? 'land' : window.DF_SPLASH_LOGIN ? 'login' : '';
  if (kind) {
    box.classList.add('land');
    var tag = 'Scan. Order. Enjoy.';
    var show = function (c) { paint({ url: c.url, text: c.text || tag }); };
    try { show(JSON.parse(localStorage.getItem('df_splash_' + kind)) || {}); } catch (e) { show({}); }
    window.dfSplashSet = function (url, text) {
      var c = { url: url, text: text };
      try { localStorage.setItem('df_splash_' + kind, JSON.stringify(c)); } catch (e) {}
      function ready() { show(c); go(); }
      if (!/^https:\/\//.test(url || '')) return ready();
      var img = new Image(); img.onload = img.onerror = ready; img.src = url;   // start only once the picture is downloaded
    };
  }
  var done = false, started = false;
  function close() { if (done) return; done = true; try { sessionStorage.removeItem('df_splash_pending'); } catch (e) {} box.classList.add('out'); setTimeout(function () { box.remove(); st.remove(); }, 600); }
  box.addEventListener('click', close);
  function go() { if (started) return; started = true; box.classList.add('go'); setTimeout(close, rm ? 1800 : 3400); }
  // First visit on a device: nothing cached yet, so wait (max 5s) for the background to arrive.
  var cached = true;
  if (kind) { try { cached = !!localStorage.getItem('df_splash_' + kind); } catch (e) {} }
  setTimeout(go, cached ? 30 : 5000);
})();
