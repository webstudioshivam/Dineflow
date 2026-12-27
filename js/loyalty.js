/* CaffCrew Loyalty & Rewards — customer side (order.html).
   Failure-tolerant by design: if anything here throws or the backend is not installed, the menu / cart / order tracking keep working.
   The server decides eligibility, stamps and rewards. This file only shows state and sends the member token. */
(function () {
  'use strict';
  if (window.Loyalty) return;

  var S = { R: null, info: null, me: null, loadErr: false, mode: 'sheet', force: null, igOpened: false, busy: false, err: '', poll: null,
            open: false, anim: {}, toasted: {}, first: true, lastFocus: null, qrTried: false };
  var IG_RE = /^https:\/\/(www\.)?instagram\.com\/[A-Za-z0-9._]{1,30}\/?$/;

  function tt(k, v) { return typeof window.t === 'function' ? window.t(k, v) : k; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function q(id) { return document.getElementById(id); }
  function calm() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function K(n) { return 'df_loy_' + n + '_' + (S.R ? S.R.id : ''); }
  function lget(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lset(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function ldel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function jget(k) { try { return JSON.parse(lget(k) || 'null'); } catch (e) { return null; } }
  function rpc(fn, args) {
    try { return Promise.resolve(dfClient.rpc(fn, args)).then(function (r) { return r || { data: null, error: { message: 'empty' } }; }, function (e) { return { data: null, error: e || { message: 'network' } }; }); }
    catch (e) { return Promise.resolve({ data: null, error: e }); }
  }
  function missingFn(e) { var m = ((e && (e.code || '')) + ' ' + (e && (e.message || '')) + ' ' + (e && (e.details || ''))).toLowerCase(); return /pgrst202|could not find the function|schema cache/.test(m); }
  function normUser(v) {
    var s = String(v || '').trim().toLowerCase().replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/[\/?#].*$/, '').replace(/^@/, '');
    return /^[a-z0-9._]{1,30}$/.test(s) ? s : null;
  }
  function dDate(iso) { var p = String(iso).slice(0, 10).split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2]); return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); }
  function tDate(ts) { return new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); }
  function handle() { return S.info && S.info.instagram_handle ? '@' + S.info.instagram_handle : (S.R ? S.R.name : ''); }

  /* ---------- token (identity of THIS browser; server stores only its hash) ---------- */
  function getTok() { var j = S.R ? jget(K('tok')) : null; return j && j.t ? j : null; }
  function token() { try { if (!S.R) return null; var j = getTok(); return j ? j.t : null; } catch (e) { return null; } }
  function saveTok(t, c) { lset(K('tok'), JSON.stringify({ t: t, c: c })); }
  function clearTok() { ldel(K('tok')); }

  /* ---------- checkout helpers: send the token when we have one, fall back to the old call shape if the backend is older ---------- */
  function placeOrder(args) {
    var tok = token();
    if (!tok) return dfClient.rpc('place_order', args);
    var a = {}; for (var k in args) a[k] = args[k]; a.p_member_token = tok;
    return Promise.resolve(dfClient.rpc('place_order', a)).then(function (r) { return (r && r.error && missingFn(r.error)) ? dfClient.rpc('place_order', args) : r; });
  }
  function validateCoupon(restaurant, code, sub, items) {
    var base = { p_restaurant: restaurant, p_code: code, p_subtotal: sub }, tok = token();
    if (!tok) return dfClient.rpc('validate_coupon', base);
    var a = { p_restaurant: restaurant, p_code: code, p_subtotal: sub, p_member_token: tok, p_items: items || null };
    return Promise.resolve(dfClient.rpc('validate_coupon', a)).then(function (r) { return (r && r.error && missingFn(r.error)) ? dfClient.rpc('validate_coupon', base) : r; });
  }

  /* ---------- start ---------- */
  function start(R) {
    try {
      S.R = R;
      var slug = new URLSearchParams(location.search).get('r');
      observe();
      rpc('loyalty_public_info', { p_slug: slug }).then(function (r) {
        var d = r.data;
        if (r.error || !d || !d.enabled) return;                 // not installed / disabled: stay invisible
        S.info = d; ensurePill();
        if (getTok()) refresh().then(function () { welcome(); startPoll(); });
      });
    } catch (e) { /* never break the menu */ }
  }
  function observe() {
    var app = q('app'); if (!app || !window.MutationObserver) return;
    new MutationObserver(function () { if (S.info) ensurePill(); }).observe(app, { childList: true });
  }
  function startPoll() {
    if (S.poll) return;
    S.poll = setInterval(function () { if (document.visibilityState === 'visible' && getTok()) refresh(); }, 20000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && getTok()) refresh(); });
  }
  function welcome() {
    try {
      if (!S.me || !S.me.ok || sessionStorage.getItem(K('wb'))) return;
      sessionStorage.setItem(K('wb'), '1');
      var c = S.me.campaigns && S.me.campaigns[0], extra = c ? ' · ' + tt('loy_stamps', { a: c.stamps, b: c.target }) : '';
      toast(tt('loy_welcome', { u: '@' + S.me.member.instagram }) + extra);
    } catch (e) {}
  }

  /* ---------- pill in the header (survives every re-render of #app) ---------- */
  function ensurePill() {
    var h = document.querySelector('header'); if (!h || q('loyPill')) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'loyPill'; b.className = 'tb loy-pill'; b.setAttribute('data-loy', 'open');
    b.setAttribute('aria-label', tt('loy_pill'));
    b.innerHTML = '<span aria-hidden="true">🎁</span> <span>' + esc(tt('loy_pill')) + '</span><i class="loy-dot" hidden></i>';
    var host = h.querySelector('.lgb'); if (host) host.insertAdjacentElement('afterend', b); else h.appendChild(b);
    updatePill();
  }
  function updatePill() {
    var b = q('loyPill'); if (!b) return; var dot = b.querySelector('.loy-dot'), n = S.me && S.me.ok ? (S.me.unread || 0) : 0;
    dot.hidden = !n; dot.textContent = n > 9 ? '9+' : n;
  }

  /* ---------- state refresh ---------- */
  function refresh() {
    var tok = getTok(); if (!tok) { S.me = null; return Promise.resolve(); }
    return rpc('loyalty_me', { p_restaurant: S.R.id, p_token: tok.t }).then(function (r) {
      var d = r.data;
      if (r.error || !d) { S.loadErr = true; if (S.open) render(); return; }
      if (!d.ok) { if (d.error === 'invalid_token') { clearTok(); S.me = null; if (S.open) render(); } return; }
      S.loadErr = false; var prev = S.me; S.me = d; detect(prev, d); updatePill(); if (S.open) render();
    });
  }
  function detect(prev, d) {
    var seen = jget(K('seen')) || [], changed = false;
    (d.campaigns || []).forEach(function (c) {
      var k = K('cnt_' + c.id), old = lget(k);
      if (old !== null && c.stamps > +old) { S.anim[c.id] = c.stamps; if (!S.open) { toast(tt('loy_stamp_toast', { a: c.stamps, b: c.target })); pulse(); } }
      lset(k, String(c.stamps));
    });
    var fresh = (d.rewards || []).filter(function (r) { return r.status === 'unlocked' && seen.indexOf(r.id) < 0; })[0];
    if (fresh) { seen.push(fresh.id); lset(K('seen'), JSON.stringify(seen.slice(-50))); celebrate(fresh); changed = true; }
    if (prev && !changed) {
      (d.notifications || []).filter(function (n) { return !n.read && !S.toasted[n.id]; }).slice(0, 1).forEach(function (n) {
        S.toasted[n.id] = 1;
        if (!S.open && n.event === 'verified') { toast(tt('loy_verified_toast')); pulse(); }
      });
    }
    (d.notifications || []).forEach(function (n) { S.toasted[n.id] = 1; });
  }
  function pulse() { var b = q('loyPill'); if (b && !calm()) { b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); } }

  /* ---------- overlay shell ---------- */
  function shell() {
    var ov = q('loyOv'); if (ov) return ov;
    ov = document.createElement('div'); ov.id = 'loyOv'; ov.className = 'loy-ov';
    ov.innerHTML = '<div class="loy-sheet" id="loySheet" role="dialog" aria-modal="true" aria-labelledby="loyTtl" tabindex="-1"></div>';
    document.body.appendChild(ov);
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); });
    ov.addEventListener('touchstart', function (e) { if (e.target === ov) close(); }, { passive: true });
    var t = document.createElement('div'); t.id = 'loyToast'; t.className = 'loy-toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.appendChild(t);
    return ov;
  }
  function openSheet(mode) {
    if (!S.info) return;
    S.mode = mode || 'sheet'; S.force = null; S.err = ''; S.lastFocus = document.activeElement;
    shell().classList.add('show'); S.open = true; document.body.style.overflow = 'hidden';
    render(); var sh = q('loySheet'); sh.scrollTop = 0; sh.focus();
    if (getTok()) refresh();
  }
  function close() {
    if (!S.open) return;
    if (S.mode === 'popup' && !getTok()) lset(K('skip'), String(Date.now()));
    S.open = false; var ov = q('loyOv'); if (ov) ov.classList.remove('show'); document.body.style.overflow = '';
    if (S.lastFocus && S.lastFocus.focus) try { S.lastFocus.focus(); } catch (e) {}
  }
  function pick() {
    if (S.force) return S.force;
    if (!getTok()) return 'join';
    if (!S.me) return S.loadErr ? 'error' : 'loading';
    var m = S.me.member;
    return m.status === 'suspended' ? 'susp' : m.status !== 'active' ? 'pending' : 'card';
  }
  function top() {
    var R = S.R || {};
    return '<div class="loy-top">' + (R.logo_url ? '<img src="' + esc(R.logo_url) + '" alt="">' : '') + '<b>' + esc(R.name || '') + '</b>' +
      '<button type="button" class="loy-x" data-loy="close" aria-label="' + esc(tt('loy_close')) + '">✕</button></div>';
  }
  function render() {
    var sh = q('loySheet'); if (!sh) return;
    var v = pick(), keep = sh.scrollTop, html;
    try { html = ({ join: vJoin, loading: vLoading, error: vError, pending: vPending, card: vCard, susp: vSusp, recover: vRecover })[v](); }
    catch (e) { html = vError(); }
    sh.innerHTML = top() + html; sh.scrollTop = keep;
    if (v === 'join') joinState();
    if (v === 'card') afterCard();
  }

  /* ---------- views ---------- */
  function vLoading() { return '<div class="loy-center"><div class="loy-spin"></div><h2 id="loyTtl" class="loy-empty">' + esc(tt('loy_loading')) + '</h2></div>'; }
  function vError() { return '<div class="loy-center"><h2 id="loyTtl">' + esc(tt('loy_err_gen')) + '</h2><button type="button" class="loy-btn" data-loy="retry">' + esc(tt('loy_retry')) + '</button></div>'; }
  function offers() {
    var cs = (S.info && S.info.campaigns) || [];
    return cs.map(function (c) {
      return '<div class="loy-offer"><b>' + esc(tt('loy_collect', { n: c.target_visits, r: c.reward_name })) + '</b>' +
        (c.reward_description ? '<small>' + esc(c.reward_description) + '</small>' : '') + (c.ends_on ? '<small>' + esc(tt('loy_valid_to', { d: dDate(c.ends_on) })) + '</small>' : '') + '</div>';
    }).join('');
  }
  function termsHtml() {
    var ts = ((S.info && S.info.campaigns) || []).filter(function (c) { return c.terms; });
    return ts.length ? '<details><summary>' + esc(tt('loy_terms')) + '</summary>' + ts.map(function (c) { return '<p><b>' + esc(c.name) + ':</b> ' + esc(c.terms) + '</p>'; }).join('') + '</details>' : '';
  }
  function lastOrder() {
    var j = jget(K('last')); if (j && j.id && Date.now() - j.at < 23 * 3600e3) return j.id;
    return S.R ? lget('df_order_' + S.R.id) : null;
  }
  function vJoin() {
    var I = S.info, igOk = I.instagram_url && IG_RE.test(I.instagram_url), h = handle(), hasOrder = !!lastOrder();
    return '<div class="loy-hero"><div class="loy-gift" aria-hidden="true">🎁</div><h2 id="loyTtl">' + esc(I.popup_title || tt('loy_title')) + '</h2><p>' + esc(I.popup_message || tt('loy_msg')) + '</p></div>' +
      offers() +
      '<ol class="loy-steps"><li>' + esc(tt('loy_s1', { h: h })) + '</li><li>' + esc(tt('loy_s2')) + '</li><li>' + esc(tt('loy_s3')) + '</li></ol>' +
      (igOk ? '<a class="loy-btn ig" id="loyIg" data-loy="ig" href="' + esc(I.instagram_url) + '" target="_blank" rel="noopener noreferrer">📷 ' + esc(tt('loy_open_ig')) + ' · ' + esc(h) + '</a>'
            : '<div class="loy-msg err">' + esc(tt('loy_noig')) + '</div>') +
      '<label class="loy-field"><span>' + esc(tt('loy_user')) + '</span><div class="loy-at"><input type="text" id="loyUser" maxlength="40" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" inputmode="text"></div></label>' +
      '<label class="loy-chk"><input type="checkbox" id="loyAlready"><span>' + esc(tt('loy_already', { h: h })) + '</span></label>' +
      '<label class="loy-field"><span>' + esc(tt('loy_wa')) + '</span><input type="tel" id="loyWa" maxlength="20" placeholder="+91…" autocomplete="tel" inputmode="tel"></label>' +
      '<label class="loy-chk off" id="loyWaRow"><input type="checkbox" id="loyWaC" disabled><span>' + esc(tt('loy_wa_c', { n: (S.R && S.R.name) || '' })) + '</span></label>' +
      (hasOrder ? '' : '<div class="loy-note">' + esc(tt('loy_needorder')) + '</div>') +
      '<div class="loy-msg err" id="loyErr" role="alert">' + esc(S.err) + '</div>' +
      '<button type="button" class="loy-btn" id="loyGo" data-loy="join" style="margin-top:12px" disabled>' + esc(tt('loy_followed')) + '</button>' +
      '<div class="loy-note"><a href="privacy.html" target="_blank" rel="noopener">Privacy Notice &amp; withdraw consent</a></div>' +
      '<div class="loy-note">' + esc(tt('loy_verify_note')) + '</div>' + termsHtml() +
      '<button type="button" class="loy-link" data-loy="recoverview">' + esc(tt('loy_recover_link')) + '</button>' +
      (S.mode === 'popup' ? '<button type="button" class="loy-link" data-loy="close" style="text-decoration:none;color:var(--muted)">' + esc(tt('loy_notnow')) + '</button>' : '');
  }
  function joinState() {
    var u = q('loyUser'), go = q('loyGo'); if (!u || !go) return;
    var ok = !!normUser(u.value) && (S.igOpened || q('loyAlready').checked) && !!lastOrder() && !S.busy;
    go.disabled = !ok;
    var wa = (q('loyWa').value || '').replace(/[\s-]/g, ''), c = q('loyWaC'), valid = /^\+[1-9]\d{7,14}$/.test(wa);
    c.disabled = !valid; if (!valid) c.checked = false; q('loyWaRow').classList.toggle('off', !valid);
  }
  function submitJoin() {
    if (S.busy) return; var u = normUser(q('loyUser').value), wa = (q('loyWa').value || '').replace(/[\s-]/g, ''), err = q('loyErr');
    if (!u) { err.textContent = tt('loy_err_user'); return; }
    if (wa && !/^\+[1-9]\d{7,14}$/.test(wa)) { err.textContent = tt('loy_err_wa'); return; }
    var oid = lastOrder(); if (!oid) { err.textContent = tt('loy_err_order'); return; }
    S.busy = true; S.err = ''; var go = q('loyGo'); go.classList.add('load'); go.disabled = true; err.textContent = '';
    rpc('loyalty_register', { p_restaurant: S.R.id, p_instagram: u, p_order: oid, p_whatsapp: wa || null, p_wa_consent: !!(wa && q('loyWaC').checked), p_device: 'browser' }).then(function (r) {
      S.busy = false; var d = r.data;
      if (r.error || !d || !d.ok) {
        var e = d && d.error, m = { username_taken: 'loy_err_taken', order_required: 'loy_err_order', order_already_used: 'loy_err_used', bad_username: 'loy_err_user', bad_whatsapp: 'loy_err_wa', disabled: 'loy_err_off', restaurant_unavailable: 'loy_err_off' }[e] || 'loy_err_gen';
        S.err = tt(m); render(); return;
      }
      saveTok(d.token, d.member_code); startPoll(); S.me = null; S.force = null; S.mode = 'sheet'; render();
      refresh();
    });
  }
  function vPending() {
    var m = S.me.member, rej = m.instagram_status === 'rejected', h = handle();
    return '<div class="loy-hero"><div class="loy-gift" aria-hidden="true">' + (rej ? '🔎' : '⏳') + '</div><h2 id="loyTtl">' + esc(tt('loy_pending_t')) + '</h2><p>' + esc(rej ? tt('loy_rejected_d', { h: h }) : tt('loy_pending_d')) + '</p></div>' +
      '<div class="loy-id"><small>' + esc(tt('loy_member_id')) + '</small><b>' + esc(m.code) + '</b><small>' + esc(tt('loy_show_staff')) + '</small></div>' +
      '<div class="loy-status" role="list">' +
        '<div class="loy-st done" role="listitem"><i>✓</i><span>' + esc(tt('loy_step_joined', { u: '@' + m.instagram })) + '</span></div>' +
        '<div class="loy-st ' + (m.instagram_status === 'verified' ? 'done' : 'cur') + '" role="listitem"><i>' + (m.instagram_status === 'verified' ? '✓' : '2') + '</i><span>' + esc(tt('loy_step_verify')) + '</span></div>' +
        '<div class="loy-st ' + (m.follow_back_status === 'done' ? 'done' : '') + '" role="listitem"><i>' + (m.follow_back_status === 'done' ? '✓' : '3') + '</i><span>' + esc(tt('loy_step_fb')) + '</span></div></div>' +
      (S.info.instagram_url && IG_RE.test(S.info.instagram_url) ? '<a class="loy-btn ig" href="' + esc(S.info.instagram_url) + '" target="_blank" rel="noopener noreferrer">📷 ' + esc(tt('loy_open_ig')) + ' · ' + esc(h) + '</a>' : '') +
      '<button type="button" class="loy-btn ghost" data-loy="refresh" style="margin-top:10px">' + esc(tt('loy_refresh')) + '</button>' + signOut();
  }
  function vSusp() {
    return '<div class="loy-center"><div class="loy-gift" aria-hidden="true">⏸️</div><h2 id="loyTtl">' + esc(tt('loy_susp')) + '</h2><p>' + esc(tt('loy_susp_d')) + '</p></div>' + signOut();
  }
  function signOut() { return '<button type="button" class="loy-link" data-loy="signout" style="color:var(--muted)">' + esc(tt('loy_signout')) + '</button>'; }
  function vRecover() {
    return '<div class="loy-hero"><div class="loy-gift" aria-hidden="true">🔑</div><h2 id="loyTtl">' + esc(tt('loy_recover_t')) + '</h2><p>' + esc(tt('loy_recover_d')) + '</p></div>' +
      '<label class="loy-field"><span>' + esc(tt('loy_user')) + '</span><div class="loy-at"><input type="text" id="loyRu" maxlength="40" autocomplete="off" autocapitalize="none" spellcheck="false"></div></label>' +
      '<label class="loy-field"><span>' + esc(tt('loy_code')) + '</span><input type="text" id="loyRc" maxlength="12" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" style="letter-spacing:.2em;text-transform:uppercase"></label>' +
      '<div class="loy-msg err" id="loyErr" role="alert">' + esc(S.err) + '</div>' +
      '<button type="button" class="loy-btn" id="loyRgo" data-loy="recover" style="margin-top:12px">' + esc(tt('loy_recover_btn')) + '</button>' +
      '<button type="button" class="loy-link" data-loy="joinview" style="color:var(--muted)">' + esc(tt('loy_close')) + '</button>';
  }
  function submitRecover() {
    if (S.busy) return; var u = normUser(q('loyRu').value), c = (q('loyRc').value || '').trim(), err = q('loyErr');
    if (!u || c.length < 6) { err.textContent = tt('loy_err_code'); return; }
    S.busy = true; q('loyRgo').classList.add('load');
    rpc('loyalty_recover', { p_restaurant: S.R.id, p_instagram: u, p_code: c, p_device: 'browser' }).then(function (r) {
      S.busy = false; var d = r.data;
      if (r.error || !d || !d.ok) { S.err = tt(d && d.error === 'invalid_code' ? 'loy_err_code' : 'loy_err_gen'); render(); return; }
      saveTok(d.token, d.member_code); startPoll(); S.force = null; S.err = ''; S.me = null; render(); refresh();
    });
  }

  function rewardCard(r) {
    var live = r.status === 'unlocked' || r.status === 'available', ok = live;
    var chip = '<span class="loy-chip ' + (ok ? 'ok' : '') + '">' + esc(tt('loy_st_' + r.status)) + '</span>';
    var h = '<div class="loy-rw ' + (live ? 'live' : 'dead') + '"><div class="h"><b>' + esc(r.name) + '</b>' + chip + '</div>' + (r.description ? '<div class="loy-exp">' + esc(r.description) + '</div>' : '');
    if (live) {
      h += '<div class="loy-code" aria-label="' + esc(r.code) + '">' + esc(r.code) + '</div><div class="loy-qr" data-qr="' + esc(r.code) + '" aria-hidden="true"></div>' +
        '<div class="loy-exp">' + esc(tt('loy_expires', { d: tDate(r.expires_at) })) + '</div><div class="loy-acts">' +
        '<button type="button" class="loy-btn ghost sm" data-loy="copy" data-code="' + esc(r.code) + '">' + esc(tt('loy_copy')) + '</button>' +
        (r.discount_kind === 'custom' ? '' : '<button type="button" class="loy-btn sm" data-loy="use" data-code="' + esc(r.code) + '">' + esc(tt('loy_use')) + '</button>') + '</div>' +
        (r.discount_kind === 'custom' ? '<div class="loy-note">' + esc(tt('loy_show_code')) + '</div>' : '');
    } else if (r.status === 'redeemed' && r.redeemed_at) h += '<div class="loy-exp">' + esc(tDate(r.redeemed_at)) + '</div>';
    else if (r.status === 'expired') h += '<div class="loy-exp">' + esc(tDate(r.expires_at)) + '</div>';
    return h + '</div>';
  }
  function vCard() {
    var d = S.me, m = d.member, out = '<div class="loy-hero"><div class="loy-gift" aria-hidden="true">🎁</div><h2 id="loyTtl">' + esc(tt('loy_welcome', { u: '@' + m.instagram })) + '</h2>' +
      '<p>' + esc(m.code) + (m.follow_back_status === 'done' ? ' · ' + esc(tt('loy_fb_done')) : '') + '</p></div>';
    (d.campaigns || []).forEach(function (c) {
      var left = Math.max(c.target - c.stamps, 0), grid = '';
      for (var i = 1; i <= c.target; i++) {
        var on = i <= c.stamps, isNew = on && S.anim[c.id] === i;
        grid += '<div class="loy-stamp ' + (on ? 'on' : i === c.target ? 'gift' : '') + (isNew ? ' new' : '') + '" role="img" aria-label="' + (on ? '✓ ' : '') + i + '">' + (on ? '✓' : i === c.target ? '🎁' : i) + '</div>';
      }
      out += '<div class="loy-card"><h3>' + esc(c.name) + '</h3>' + (c.description ? '<div class="d">' + esc(c.description) + '</div>' : '') +
        '<div class="loy-grid">' + grid + '</div><div class="loy-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + c.target + '" aria-valuenow="' + c.stamps + '"><i style="width:' + Math.min(100, c.stamps / c.target * 100) + '%"></i></div>' +
        '<div class="loy-prog"><b>' + esc(tt('loy_stamps', { a: c.stamps, b: c.target })) + '</b><span>' + esc(c.complete ? tt('loy_complete') : left === 1 ? tt('loy_one_more', { r: c.reward_name }) : tt('loy_more', { n: left, r: c.reward_name })) + '</span></div>' +
        (c.terms ? '<details><summary>' + esc(tt('loy_terms')) + '</summary><p>' + esc(c.terms) + '</p></details>' : '') + '</div>';
    });
    var rs = (d.rewards || []).slice().sort(function (a, b) { var la = a.status === 'available' || a.status === 'unlocked' ? 0 : 1, lb = b.status === 'available' || b.status === 'unlocked' ? 0 : 1; return la - lb; });
    out += '<div class="loy-sec">' + esc(tt('loy_rewards')) + '</div>' + (rs.length ? rs.map(rewardCard).join('') : '<div class="loy-empty">' + esc(tt('loy_norewards')) + '</div>');
    out += '<div class="loy-sec">' + esc(tt('loy_hist')) + '</div>' + ((d.history || []).length ? d.history.map(function (h) {
      return '<div class="loy-li ' + (h.status === 'reversed' ? 'rev' : '') + '"><span>' + esc(dDate(h.date)) + ' · ' + esc(h.campaign) + '</span><span>' + esc(tt('loy_st_' + h.status)) + '</span></div>'; }).join('') : '<div class="loy-empty">' + esc(tt('loy_nohist')) + '</div>');
    out += '<div class="loy-sec">' + esc(tt('loy_notifs')) + '</div>' + ((d.notifications || []).length ? d.notifications.slice(0, 8).map(function (n) {
      return '<div class="loy-nt ' + (n.read ? '' : 'unread') + '"><b>' + esc(n.title || '') + '</b>' + esc(n.body) + '<small>' + esc(tDate(n.at)) + '</small></div>'; }).join('') : '<div class="loy-empty">' + esc(tt('loy_notifs_none')) + '</div>');
    return out + signOut();
  }
  function afterCard() {
    var d = S.me; S.anim = {};
    var un = (d.rewards || []).filter(function (r) { return r.status === 'unlocked'; });
    if (un.length) un.forEach(function (r) { rpc('loyalty_ack_reward', { p_restaurant: S.R.id, p_token: token(), p_reward: r.id }); });
    if (d.unread > 0) rpc('loyalty_mark_read', { p_restaurant: S.R.id, p_token: token(), p_ids: null }).then(function () { if (S.me) { S.me.unread = 0; updatePill(); } });
    fillQR();
  }

  /* ---------- QR (optional enhancement; the code itself is always shown) ---------- */
  function fillQR() {
    var els = document.querySelectorAll('#loySheet [data-qr]'); if (!els.length) return;
    function paint() { els.forEach(function (el) { if (el.firstChild) return; try { var qr = window.qrcode(0, 'M'); qr.addData(el.getAttribute('data-qr')); qr.make(); el.innerHTML = qr.createSvgTag(4, 0); } catch (e) {} }); }
    if (window.qrcode) return paint();
    if (S.qrTried) return; S.qrTried = true;
    var s = document.createElement('script'); s.src = 'js/qrcode.min.js'; s.onload = function () { if (window.qrcode) { els = document.querySelectorAll('#loySheet [data-qr]'); paint(); } }; s.onerror = function () {};
    document.head.appendChild(s);
  }

  /* ---------- toast / celebration ---------- */
  var toastT;
  function toast(msg) { shell(); var t = q('loyToast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 4200); }
  function confetti() {
    if (calm()) return; var cols = ['#0F835C', '#ffd24d', '#5fd68a', '#f4efe8', '#13A977'];
    for (var i = 0; i < 36; i++) { var c = document.createElement('i'), a = Math.random() * Math.PI * 2, dist = 100 + Math.random() * 180; c.className = 'loy-cf'; c.style.background = cols[i % cols.length];
      c.style.setProperty('--dx', Math.cos(a) * dist + 'px'); c.style.setProperty('--dy', (Math.sin(a) * dist + 140) + 'px'); c.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg'); document.body.appendChild(c); (function (n) { setTimeout(function () { n.remove(); }, 1700); })(c); }
  }
  function celebrate(r) {
    var el = q('loyCel');
    if (!el) { el = document.createElement('div'); el.id = 'loyCel'; el.className = 'loy-cel'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'loyCelT'); document.body.appendChild(el); }
    el.innerHTML = '<div class="box"><div class="big" aria-hidden="true">🎉</div><h2 id="loyCelT">' + esc(tt('loy_unlocked_t')) + '</h2><p>' + esc(tt('loy_unlocked_d', { r: r.name })) + '</p>' +
      '<button type="button" class="loy-btn" id="loyCelGo" data-loy="celview">' + esc(tt('loy_view')) + '</button><button type="button" class="loy-link" data-loy="celclose" style="color:var(--muted)">' + esc(tt('loy_close')) + '</button></div>';
    el.classList.add('show'); confetti(); var b = q('loyCelGo'); if (b) b.focus();
  }
  function closeCel() { var el = q('loyCel'); if (el) el.classList.remove('show'); }

  /* ---------- actions ---------- */
  function copy(code, cb) {
    function fb() { try { var t = document.createElement('textarea'); t.value = code; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); } catch (e) {} cb && cb(); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(function () { cb && cb(); }, fb); else fb();
  }
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-loy]'); if (!el) return; var a = el.getAttribute('data-loy');
    try {
      if (a === 'open') { if (!S.info) return; openSheet('sheet'); }
      else if (a === 'close') close();
      else if (a === 'ig') { S.igOpened = true; setTimeout(joinState, 0); }
      else if (a === 'join') submitJoin();
      else if (a === 'recoverview') { S.force = 'recover'; S.err = ''; render(); }
      else if (a === 'joinview') { S.force = null; S.err = ''; render(); }
      else if (a === 'recover') submitRecover();
      else if (a === 'refresh' || a === 'retry') { S.loadErr = false; render(); refresh(); }
      else if (a === 'signout') { if (confirm(tt('loy_signout_q'))) { clearTok(); S.me = null; S.force = null; render(); updatePill(); } }
      else if (a === 'copy') copy(el.getAttribute('data-code'), function () { toast(tt('loy_copied')); });
      else if (a === 'use') { var code = el.getAttribute('data-code'), cp = q('cp'); copy(code, function () { if (cp) { cp.value = code; } close(); toast(tt('loy_use_hint')); }); }
      else if (a === 'celview') { closeCel(); openSheet('sheet'); }
      else if (a === 'celclose') closeCel();
    } catch (err) { /* ignore */ }
  });
  document.addEventListener('input', function (e) { if (e.target && /^loy(User|Wa|Already|WaC)$/.test(e.target.id)) joinState(); });
  document.addEventListener('change', function (e) { if (e.target && /^loy(Already|WaC)$/.test(e.target.id)) joinState(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (q('loyCel') && q('loyCel').classList.contains('show')) closeCel(); else close(); }
    if (e.key === 'Enter' && S.open && e.target && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox') { var go = q('loyGo') && !q('loyGo').disabled ? 'join' : q('loyRgo') ? 'recover' : ''; if (go === 'join') submitJoin(); else if (go === 'recover') submitRecover(); }
    if (e.key === 'Tab' && S.open) {
      var f = q('loySheet').querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),summary'); if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === q('loySheet'))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- hooks used by order.html ---------- */
  function afterOrder(orderId) {
    try {
      if (!S.R) return; lset(K('last'), JSON.stringify({ id: orderId, at: Date.now() }));
      if (getTok()) { rpc('loyalty_link_order', { p_restaurant: S.R.id, p_token: token(), p_order: orderId }).then(function () { setTimeout(refresh, 600); }); return; }
      var skipped = Date.now() - Number(lget(K('skip')) || 0) < 24 * 3600e3;
      if (S.info && S.info.enabled && !skipped) setTimeout(function () { if (!S.open) openSheet('popup'); }, 1700);
    } catch (e) {}
  }
  function nudge(status, pay) {
    try { if (status === 'served' && pay === 'paid' && getTok()) { setTimeout(refresh, 1500); setTimeout(refresh, 5000); } } catch (e) {}
  }

  window.Loyalty = { start: start, token: token, placeOrder: placeOrder, validateCoupon: validateCoupon, afterOrder: afterOrder, nudge: nudge, open: function () { openSheet('sheet'); } };
})();
