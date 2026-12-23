/* Landing page text/images editable by Super Admin. Shared by index.html and super-admin.html.
   Only plain text, contact number and image URLs are applied: no HTML from the database. */
(function () {
  var F = [];
  function add(group, key, label, sel, type) { F.push({ group: group, key: key, label: label, sel: sel, type: type || 'text' }); }
  function each(group, n, parts) { for (var i = 0; i < n; i++) parts.forEach(function (p) { add(group, p[0] + i, p[1] + ' ' + (i + 1), [p[2], i, p[3]]); }); }
  add('Landing page splash', 'splashBg', 'Background image (mobile 9:16)', null, 'splashImg'); add('Landing page splash', 'splashTag', 'Tagline (black text)', null, 'splashText');
  add('Login page splash', 'loginSplashBg', 'Background image (mobile 9:16)', null, 'splashImg'); add('Login page splash', 'loginSplashTag', 'Tagline (black text)', null, 'splashText');
  add('Top section', 'kick', 'Small label', '.hero .kick'); add('Top section', 'h1', 'Main heading', '.hero h1'); add('Top section', 'lead', 'Description', '.hero .lead');
  add('Top section', 'cta1', 'Button 1', '.hero .cta a:not(.line)'); add('Top section', 'cta2', 'Button 2', '.hero .cta a.line');
  add('Images', 'img1', 'Devices image', 'img[alt^="CaffCrew on a laptop"]', 'image'); add('Images', 'img2', 'Waiter image', 'img[alt^="Waiter taking"]', 'image'); add('Images', 'img3', 'Cafe image', 'img[alt="CaffCrew cafe storefront"]', 'image');
  add('About', 'aboutH', 'Heading', '#about .head h2'); add('About', 'aboutT', 'Box title', '#about .big h3'); add('About', 'aboutP', 'Box text', '#about .big p');
  each('About', 3, [['tileT', 'Point title', '#about .tile', 'b'], ['tileP', 'Point text', '#about .tile', 'span']]);
  add('Services', 'svH', 'Heading', '#services .head h2');
  each('Services', 6, [['svT', 'Service', '#services .svc', 'h3'], ['svP', 'Service text', '#services .svc', 'p']]);
  add('Free demo', 'demoH', 'Heading', '#demo h2'); add('Free demo', 'demoP', 'Text', '#demo .demo > p');
  add('Reviews', 'rvH', 'Heading', '#reviews .head h2');
  each('Reviews', 3, [['rvP', 'Review', '#reviews .rc', 'p'], ['rvB', 'Reviewer name', '#reviews .rc', '.by b']]);
  add('Team', 'teamH', 'Heading', '#team .head h2'); add('Team', 'teamP', 'Sub heading', '#team .cf-tsub');
  each('Questions', 7, [['faqQ', 'Question', '#faq details', 'summary'], ['faqA', 'Answer', '#faq details', 'p']]);
  add('Contact', 'ctH', 'Heading', '#contact .head h2'); add('Contact', 'ctP', 'Text', '#contact .head p');
  add('Contact', 'phone', 'WhatsApp / call number with country code (e.g. 917897383084)', null, 'phone');
  add('Footer', 'foot', 'Footer line', null, 'footer');

  function find(doc, f) {
    if (Array.isArray(f.sel)) { var box = doc.querySelectorAll(f.sel[0])[f.sel[1]]; return box && box.querySelector(f.sel[2]); }
    return doc.querySelector(f.sel);
  }
  function setText(el, v) {  // keeps icons, replaces the words
    var n = [].filter.call(el.childNodes, function (c) { return c.nodeType === 3 && c.textContent.trim(); });
    if (el.children.length && n.length) n[n.length - 1].textContent = v; else el.textContent = v;
  }
  function footerNode(doc) { var s = doc.querySelector('footer span'); return s && s.lastChild; }
  function read(doc, f) {
    if (f.type === 'splashImg') return '';
    if (f.type === 'splashText') return 'Scan. Order. Enjoy.';
    if (f.type === 'phone') return '917897383084';
    if (f.type === 'footer') { var t = footerNode(doc); return t ? t.textContent.replace(/^\s*CaffCrew\.\s*/, '').trim() : ''; }
    var el = find(doc, f); if (!el) return '';
    return f.type === 'image' ? el.getAttribute('src') : el.textContent.trim();
  }
  function apply(doc, data) {
    F.forEach(function (f) {
      if (f.type === 'splashImg' || f.type === 'splashText') return;   // applied by splash.js
      var v = data[f.key]; if (typeof v !== 'string' || !v.trim()) return;
      if (f.type === 'phone') {
        var d = v.replace(/\D/g, ''); if (d.length < 8) return;
        var shown = '+' + d.replace(/^91(\d{5})(\d{5})$/, '91 $1 $2');
        doc.querySelectorAll('a[href*="wa.me/"]').forEach(function (a) { a.href = a.getAttribute('href').replace(/wa\.me\/\d+/, 'wa.me/' + d); });
        doc.querySelectorAll('a[href^="tel:"]').forEach(function (a) { a.href = 'tel:+' + d; });
        doc.querySelectorAll('#contact .cc span:not(.ib), footer span').forEach(function (s) { s.childNodes.forEach(function (c) { if (c.nodeType === 3) c.textContent = c.textContent.replace(/\+91[\d ]{10,12}/, shown); }); });
        return;
      }
      if (f.type === 'footer') { var t = footerNode(doc); if (t) t.textContent = ' CaffCrew. ' + v; return; }
      var el = find(doc, f); if (!el) return;
      if (f.type === 'image') { if (/^(https:\/\/|assets\/)/.test(v)) el.src = v; } else setText(el, v);
    });
  }
  window.SiteContent = { fields: F, read: read, apply: apply };
})();
