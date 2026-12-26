// Creator form, and opening a shared link.
(() => {
  const $ = s => document.querySelector(s), form = $('#form'), photos = [];
  const API = (window.API || '').replace(/\/+$/, '');
  const person = (who, label, name, gender, color) => `<h2 data-t="${label}"></h2>
    <div class="row"><label><span data-t="name"></span><input name="${who}_name" maxlength="20" required data-ph="${name}"></label>
    <label><span data-t="sub"></span><input name="${who}_title" maxlength="24" data-ph="optional"></label></div>
    <div class="row"><label><span data-t="character"></span><select name="${who}_gender"><option value="male" data-t="male"${gender === 'male' ? ' selected' : ''}></option><option value="female" data-t="female"${gender === 'female' ? ' selected' : ''}></option></select></label>
    <label><span data-t="outfit"></span><input type="color" name="${who}_color" value="${color}"></label></div>`;
  $('#people').innerHTML = person('host', 'you', 'yourName', 'male', '#1f4f4a') + person('partner', 'partner', 'theirName', 'female', '#a52a37');
  let ui = LANG;
  function setUI(lang) {
    ui = LANG = lang; translate(); list();
    document.title = t('pageTitle');
    document.querySelectorAll('[data-lang]').forEach(b => b.classList.toggle('on', b.dataset.lang === lang));
  }
  document.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => setUI(b.dataset.lang));

  const data = () => {
    const f = new FormData(form), p = who => ({ name: f.get(who + '_name').trim(), title: f.get(who + '_title').trim(), gender: f.get(who + '_gender'), color: f.get(who + '_color') });
    return { lang: f.get('lang'), title: f.get('title').trim(), message: f.get('message').trim(), theme: f.get('theme'), host: p('host'), partner: p('partner') };
  };

  // shrink photos in the browser so uploads stay small
  function shrink(file) {
    return new Promise((ok, no) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const k = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width*k); c.height = Math.round(img.height*k);
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        let q = .84, d = c.toDataURL('image/jpeg', q);
        while (d.length > 900000 && q > .45) d = c.toDataURL('image/jpeg', q -= .1);
        ok(d);
      };
      img.onerror = () => { URL.revokeObjectURL(url); no(new Error(t('badFile', { file: file.name }))); };
      img.src = url;
    });
  }
  function list() {
    $('#count').textContent = `${photos.length} / 12`;
    $('#thumbs').replaceChildren(...photos.map((p, i) => {
      const li = document.createElement('li'), img = new Image(), input = document.createElement('input'), x = document.createElement('button');
      img.src = p.data; input.value = p.caption; input.placeholder = t('captionPh'); input.maxLength = 60;
      input.oninput = () => p.caption = input.value;
      x.type = 'button'; x.textContent = '✕'; x.onclick = () => { photos.splice(i, 1); list(); };
      li.append(img, input, x); return li;
    }));
  }
  $('#files').onchange = async e => {
    $('#err').textContent = '';
    for (const file of [...e.target.files]) {
      if (photos.length >= 12) { $('#err').textContent = t('maxPhotos'); break; }
      try { photos.push({ data: await shrink(file), caption: '' }); list(); } catch (x) { $('#err').textContent = x.message; }
    }
    e.target.value = '';
  };

  const fail = x => { $('#err').textContent = x.message; };
  const needPhoto = () => { if (photos.length) { $('#err').textContent = ''; return false; } $('#err').textContent = t('needPhoto'); return true; };
  const show = () => { $('#create').hidden = false; setUI(ui); };
  $('#preview').onclick = () => {
    if (needPhoto()) return;
    $('#create').hidden = true;
    Museum.open({ ...data(), photos: photos.map(p => ({ url: p.data, caption: p.caption })) }, { onClose: show }).catch(x => { Museum.close(); show(); fail(x); });
  };
  form.onsubmit = async e => {
    e.preventDefault();
    if (needPhoto()) return;
    if (window.DEMO) return fail(new Error(t('demo')));
    $('#make').disabled = true; $('#make').textContent = t('uploading');
    try {
      const res = await fetch(API + '/api/rooms', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...data(), photos }) });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(t(res.status === 429 ? 'tooMany' : 'uploadFail'));
      $('#plink').value = `${location.origin}/m/${out.id}`;
      $('#hlink').value = `${location.origin}/m/${out.id}#me=${out.key}&lang=${ui}`;
      form.hidden = true; $('#done').hidden = false; scrollTo(0, 0);
    } catch (x) { fail(x); }
    $('#make').disabled = false; $('#make').textContent = t('create');
  };
  document.querySelectorAll('[data-copy]').forEach(b => b.onclick = async () => {
    const i = $('#' + b.dataset.copy); i.select();
    try { await navigator.clipboard.writeText(i.value); } catch { document.execCommand('copy'); }
    b.textContent = t('copied');
  });

  // opened from a shared link
  setUI(ui);
  $('[name=lang]').value = ui;
  const m = /^\/m\/([\w-]{12})$/.exec(location.pathname);
  if (m && !window.DEMO) {
    $('#create').hidden = true;
    const hash = new URLSearchParams(location.hash.slice(1));
    fetch(API + '/api/rooms/' + m[1]).then(async r => {
      if (!r.ok) throw new Error(t('notFound'));
      const room = await r.json(), key = hash.get('me');
      for (const p of room.photos) p.url = API + p.url;
      // the host may keep their own language; the partner gets the one the host chose
      await Museum.open(room, { key, lang: (key && STRINGS[hash.get('lang')] && hash.get('lang')) || room.lang });
    }).catch(x => { Museum.close(); show(); form.hidden = false; fail(x); });
  }
})();
