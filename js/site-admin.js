/* Super Admin > Landing page: edit the website's text and images. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var defaults = {}, loaded = false;
  function say(s) { $('lpMsg').textContent = s; }
  function el(tag, props) { return Object.assign(document.createElement(tag), props || {}); }
  async function load() {
    say('Loading…');
    try {
      var page = new DOMParser().parseFromString(await (await fetch('index.html', { cache: 'no-store' })).text(), 'text/html');
      var x = await dfClient.from('site_content').select('data').eq('id', 1).maybeSingle();
      if (x.error) return say('Could not load. Run supabase-site-content.sql in Supabase first.');
      var saved = (x.data && x.data.data) || {}, groups = {}, box = $('lpFields');
      box.textContent = '';
      SiteContent.fields.forEach(function (f) {
        defaults[f.key] = SiteContent.read(page, f);
        if (!groups[f.group]) { var d = el('details', { className: 'pc' }); d.appendChild(el('summary', { textContent: f.group })); box.appendChild(d); groups[f.group] = d; }
        var id = 'lp_' + f.key, value = saved[f.key] || defaults[f.key];
        groups[f.group].appendChild(el('label', { htmlFor: id, textContent: f.label }));
        var input = el(f.type === 'text' && value.length > 60 ? 'textarea' : 'input', { id: id, value: value, maxLength: 600 });
        input.dataset.key = f.key; groups[f.group].appendChild(input);
        if (f.type === 'image' || f.type === 'splashImg') {
          var up = el('input', { type: 'file', accept: 'image/*' });
          up.onchange = async function () {
            if (!up.files[0]) return; say('Uploading…');
            try { input.value = await dfUpload(up.files[0], 'site'); say('Uploaded. Press Save.'); } catch (e) { say('Upload failed: ' + e.message); }
          };
          groups[f.group].appendChild(up);
        }
      });
      loaded = true; $('lpSave').disabled = false; say('');
    } catch (e) { say('Could not load: ' + e.message); }
  }
  async function save() {
    var data = {};
    document.querySelectorAll('#lpFields [data-key]').forEach(function (i) { var v = i.value.trim(); if (v && v !== defaults[i.dataset.key]) data[i.dataset.key] = v; });
    say('Saving…'); $('lpSave').disabled = true;
    var x = await dfClient.from('site_content').upsert({ id: 1, data: data, updated_at: new Date().toISOString() }).select('id');
    $('lpSave').disabled = false;
    say(x.error ? 'Save failed: ' + x.error.message : '✓ Saved. Refresh the website to see it.');
  }
  document.querySelector('[data-tab="land"]').addEventListener('click', function () { if (!loaded) load(); });
  $('lpSave').addEventListener('click', save);
})();
