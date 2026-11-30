/* Phone upload -> Supabase Storage bucket "menu-images" (run supabase-storage.sql once). Images are shrunk on the phone first. */
(function () {
  var MAX = 1280;
  async function shrink(file) {
    var bmp = await (window.createImageBitmap ? createImageBitmap(file) : new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = URL.createObjectURL(file); }));
    var w = bmp.width || bmp.naturalWidth, h = bmp.height || bmp.naturalHeight, k = Math.min(1, MAX / Math.max(w, h));
    var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', .82); });
  }
  window.dfUpload = async function (file, folder) {
    if (!file || !/^image\//.test(file.type)) throw new Error('Please choose an image file');
    if (file.size > 20 * 1024 * 1024) throw new Error('Image is too large (max 20 MB)');
    var blob = await shrink(file);
    var path = (folder || 'misc') + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg';
    var r = await dfClient.storage.from('menu-images').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
    if (r.error) throw r.error;
    return dfClient.storage.from('menu-images').getPublicUrl(path).data.publicUrl;
  };
  window.dfAttachUpload = function (input, folder) {
    var box = document.createElement('div');
    box.style.cssText = 'display:flex;align-items:center;gap:10px;margin:8px 0 4px;flex-wrap:wrap';
    box.innerHTML = '<button type="button" class="btn sm ghost" style="flex:none">📷 Upload from phone</button><input type="file" accept="image/*" hidden><img alt="" hidden style="width:52px;height:52px;border-radius:10px;object-fit:cover"><small style="color:var(--muted)"></small>';
    input.insertAdjacentElement('afterend', box);
    var btn = box.children[0], file = box.children[1], img = box.children[2], msg = box.children[3];
    function sync() { var v = input.value.trim(); img.hidden = !v; if (v) img.src = v; }
    btn.onclick = function () { file.click(); };
    file.onchange = async function () {
      var f = file.files[0]; if (!f) return;
      btn.disabled = true; msg.style.color = ''; msg.textContent = 'Uploading…';
      try { input.value = await dfUpload(f, folder); sync(); msg.textContent = '✓ Uploaded'; }
      catch (e) { msg.style.color = '#C0392B'; msg.textContent = (e && e.message) || 'Upload failed'; }
      btn.disabled = false; file.value = '';
    };
    input.addEventListener('input', sync);
    if (input.form) input.form.addEventListener('reset', function () { setTimeout(sync, 0); });
    sync(); return { sync: sync };
  };
})();
