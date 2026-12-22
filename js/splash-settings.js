/* Admin settings: order page splash (9:16 background + welcome text). */
function splashSettings(R) {
  var $ = function (id) { return document.getElementById(id); };
  var url = null;
  function say(s) { $('spMsg').textContent = s; }
  function preview() { $('spPv').hidden = !url; $('spDel').hidden = !url; if (url) $('spPv').src = url; }
  preview();
  $('spSave').disabled = true;
  dfClient.from('restaurants').select('splash_bg_url,splash_welcome').eq('id', R.id).single().then(function (x) {
    if (x.error) return say('Could not load. Run supabase-splash.sql in Supabase first.');
    url = x.data.splash_bg_url; $('spText').value = x.data.splash_welcome || ''; $('spSave').disabled = false; preview();
  });
  $('spDel').onclick = function () { url = null; $('spBg').value = ''; preview(); say('Press Save splash to apply.'); };
  $('spBg').onchange = async function () {
    var f = this.files[0]; if (!f) return;
    $('spSave').disabled = true; say('Uploading…');
    try {
      var b = await createImageBitmap(f);
      var w = Math.min(b.width, b.height * 9 / 16), h = w * 16 / 9;
      var c = document.createElement('canvas'); c.width = 720; c.height = 1280;
      c.getContext('2d').drawImage(b, (b.width - w) / 2, (b.height - h) / 2, w, h, 0, 0, 720, 1280);
      var blob = await new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', .9); });
      url = await dfUpload(new File([blob], 'splash.jpg', { type: 'image/jpeg' }), R.id);
      preview(); say('Uploaded. Press Save splash to apply.');
    } catch (e) { say('Upload failed: ' + e.message); }
    $('spSave').disabled = false;
  };
  $('spForm').onsubmit = async function (e) {
    e.preventDefault(); say('Saving…');
    var x = await dfClient.from('restaurants').update({ splash_bg_url: url, splash_welcome: $('spText').value.trim() || null }).eq('id', R.id).select('id');
    say(x.error ? 'Save failed: ' + x.error.message : x.data.length ? '✓ Saved' : 'Not saved: only the owner can change this.');
  };
}
