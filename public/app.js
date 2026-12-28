// Creator form, and opening a shared link.
(() => {
  const $ = s => document.querySelector(s), form = $('#form'), photos = [], chocs = [];
  const WORDS = ['leg1', 'leg2', 'leg3', 'after', 'welcome', 'love', 'forYou'];
  let editing = null;   // { id, key } when changing a saved museum
  let track = null;     // the uploaded song: { data, name } when new, { id, url, name } when saved
  const API = (window.API || '').replace(/\/+$/, '');
  const person = (who, label, name, gender, color) => `<h2 data-t="${label}"></h2>
    <div class="row"><label><span data-t="name"></span><input name="${who}_name" maxlength="20" required data-ph="${name}"></label>
    <label><span data-t="sub"></span><input name="${who}_title" maxlength="24" data-ph="optional"></label></div>
    <div class="row"><label><span data-t="character"></span><select name="${who}_gender"><option value="male" data-t="male"${gender === 'male' ? ' selected' : ''}></option><option value="female" data-t="female"${gender === 'female' ? ' selected' : ''}></option></select></label>
    <label><span data-t="outfit"></span><input type="color" name="${who}_color" value="${color}"></label></div>`;
  $('#people').innerHTML = person('host', 'you', 'yourName', 'male', '#1f4f4a') + person('partner', 'partner', 'theirName', 'female', '#a52a37');
  $('#lines').innerHTML = WORDS.map(w => `<label><span data-t="w_${w}"></span><input name="line_${w}" maxlength="${w === 'forYou' ? 16 : w === 'after' || w === 'love' ? 80 : 140}"></label>`).join('');
  // grey example words, in the language the partner will see
  function examples() {
    for (const w of WORDS) { const s = STRINGS[form.elements.lang.value][w]; form.elements['line_' + w].placeholder = s; }
    form.elements.letter.placeholder = STRINGS[form.elements.lang.value].letterText;
  }
  let ui = LANG;
  function setUI(lang) {
    ui = LANG = lang; translate(); list(); listChocs(); examples();
    document.title = t('pageTitle');
    document.querySelectorAll('[data-lang]').forEach(b => b.classList.toggle('on', b.dataset.lang === lang));
  }
  document.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => setUI(b.dataset.lang));

  const data = () => {
    const f = new FormData(form), p = who => ({ name: f.get(who + '_name').trim(), title: f.get(who + '_title').trim(), gender: f.get(who + '_gender'), color: f.get(who + '_color') });
    return { lang: f.get('lang'), title: f.get('title').trim(), message: f.get('message').trim(), letter: f.get('letter').trim(), since: f.get('since'), theme: f.get('theme'), host: p('host'), partner: p('partner'), lines: Object.fromEntries(WORDS.map(w => [w, f.get('line_' + w).trim()])) };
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
      const li = document.createElement('li'), img = new Image(), input = document.createElement('input');
      const button = (label, fn, off) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = label; x.onclick = fn; x.disabled = !!off; return x; };
      const move = to => { photos.splice(to, 0, ...photos.splice(i, 1)); list(); };
      img.src = p.data; img.onclick = () => { swapping = p; $('#swap').click(); };
      input.value = p.caption; input.placeholder = t('captionPh'); input.maxLength = 60;
      input.oninput = () => p.caption = input.value;
      li.append(img, input, button('↑', () => move(i - 1), !i), button('↓', () => move(i + 1), i === photos.length - 1), button('✕', () => { photos.splice(i, 1); list(); }));
      return li;
    }));
  }
  // the host's own chocolate photos for the basket
  function listChocs() {
    $('#chocs').replaceChildren(...chocs.map((p, i) => {
      const li = document.createElement('li'), img = new Image(), input = document.createElement('input'), x = document.createElement('button');
      img.src = p.data; input.value = p.caption; input.placeholder = t('chocPh'); input.maxLength = 40; input.oninput = () => p.caption = input.value;
      x.type = 'button'; x.textContent = '✕'; x.onclick = () => { chocs.splice(i, 1); listChocs(); }; li.append(img, input, x); return li;
    }));
  }
  $('#chocfiles').onchange = async e => {
    $('#err').textContent = '';
    for (const file of [...e.target.files]) {
      if (chocs.length >= 8) { fail(new Error(t('maxChocs'))); break; }
      try { chocs.push({ data: await shrink(file), caption: '' }); listChocs(); } catch (x) { fail(x); }
    }
    e.target.value = '';
  };
  const audio = $('#track audio');
  function showTrack() {
    $('#track').hidden = !track;
    $('#track p').textContent = track ? '🎵 ' + track.name : '';
    if (track) audio.src = track.data || track.url; else { audio.pause(); audio.removeAttribute('src'); }
  }
  $('#song').onchange = e => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) return fail(new Error(t('bigMusic')));
    const reader = new FileReader();
    reader.onload = () => { track = { data: reader.result, name: file.name.slice(0, 60) }; $('#err').textContent = ''; showTrack(); };
    reader.onerror = () => fail(new Error(t('badFile', { file: file.name })));
    reader.readAsDataURL(file);
  };
  audio.onerror = () => { if (track && track.data) { track = null; showTrack(); fail(new Error(t('badMusic'))); } };
  $('#track button').onclick = () => { track = null; showTrack(); };
  let swapping = null;
  $('#swap').onchange = async e => {
    const file = e.target.files[0], p = swapping; e.target.value = '';
    if (!file || !p) return;
    try { p.data = await shrink(file); delete p.id; $('#err').textContent = ''; list(); } catch (x) { $('#err').textContent = x.message; }
  };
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
    $('#create').hidden = true; audio.pause();
    Museum.open({ ...data(), music: track && { url: track.data || track.url }, photos: photos.map(p => ({ url: p.data, caption: p.caption })), chocs: chocs.map(p => ({ url: p.data, caption: p.caption })) }, { onClose: show }).catch(x => { Museum.close(); show(); fail(x); });
  };
  form.onsubmit = async e => {
    e.preventDefault();
    if (needPhoto()) return;
    if (window.DEMO) return fail(new Error(t('demo')));
    $('#make').disabled = true; $('#make').textContent = t('uploading'); audio.pause();
    try {
      const path = editing ? `/api/rooms/${editing.id}?key=${encodeURIComponent(editing.key)}` : '/api/rooms';
      // photos already saved are only referred to, not uploaded again
      const slim = l => l.map(p => p.id !== undefined ? { keep: p.id, caption: p.caption } : { data: p.data, caption: p.caption });
      const sent = slim(photos);
      const res = await fetch(API + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...data(), photos: sent, chocs: slim(chocs), music: track ? (track.data ? { data: track.data, name: track.name } : { keep: track.id, name: track.name }) : null }) })
        .catch(() => { throw new Error(t('offline')); });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(t(res.status === 429 ? 'tooMany' : 'uploadFail'));
      try { localStorage.setItem('lang', ui); } catch {}
      // a server that has not updated yet would save everything except the song
      if (track && !out.music) document.querySelectorAll('.warn').forEach(w => w.hidden = false);
      if (editing) { form.hidden = true; $('#saved').hidden = false; }
      else {
        $('#plink').value = `${location.origin}/${out.id}`;
        $('#hlink').value = `${location.origin}/${out.id}#${out.key}`;
        form.hidden = true; $('#done').hidden = false;
      }
      scrollTo(0, 0);
    } catch (x) { fail(x); }
    $('#make').disabled = false; $('#make').textContent = t(editing ? 'save' : 'create');
  };
  $('#view').onclick = () => location.reload();

  // your own link: fill the form with what is saved
  function edit(room, key, lang) {
    editing = { id: room.id, key };
    const set = (name, value) => { form.elements[name].value = value || (name === 'theme' ? 'ruby' : ''); };
    for (const name of ['lang', 'title', 'message', 'theme', 'letter', 'since']) set(name, room[name]);
    for (const who of ['host', 'partner']) for (const k of ['name', 'title', 'gender', 'color']) set(`${who}_${k}`, room[who][k]);
    for (const w of WORDS) set('line_' + w, room.lines && room.lines[w]);
    track = room.music ? { id: room.music.id, name: room.music.name, url: room.music.url } : null; showTrack();
    chocs.length = 0; chocs.push(...(room.chocs || []).map(p => ({ id: p.id, data: p.url, caption: p.caption })));
    photos.length = 0; photos.push(...room.photos.map(p => ({ id: p.id, data: p.url, caption: p.caption })));
    $('#make').dataset.t = 'save'; $('[data-t=photosHint]').dataset.t = 'swap';
    show(); setUI(lang);
  }
  document.querySelectorAll('[data-copy]').forEach(b => b.onclick = async () => {
    const i = $('#' + b.dataset.copy); i.select();
    try { await navigator.clipboard.writeText(i.value); } catch { document.execCommand('copy'); }
    b.textContent = t('copied');
  });

  // opened from a shared link
  setUI(ui);
  form.elements.lang.value = ui; examples();
  form.elements.lang.onchange = examples;
  const m = /^\/(?:m\/([\w-]{12})|([\w-]{8}|[\w-]{12}))$/.exec(location.pathname);
  if (m && !window.DEMO) {
    $('#create').hidden = true;
    const hash = new URLSearchParams(location.hash.slice(1));
    fetch(API + '/api/rooms/' + (m[1] || m[2])).then(async r => {
      if (!r.ok) throw new Error(t('notFound'));
      // your own link ends in #<key>; older ones in #me=<key>&lang=xx
      const room = await r.json(), key = hash.get('me') || (/^#[\w-]+$/.test(location.hash) ? location.hash.slice(1) : null);
      let own = hash.get('lang');
      try { own = own || localStorage.getItem('lang'); } catch {}
      for (const p of [...room.photos, ...(room.chocs || [])]) p.url = API + p.url;
      if (room.music) room.music.url = API + room.music.url;
      // the host may keep their own language; the partner gets the one the host chose
      const lang = (key && STRINGS[own] && own) || room.lang;
      await Museum.open(room, { key, lang, onEdit: key ? () => edit(room, key, lang) : null });
    }).catch(x => { Museum.close(); show(); form.hidden = false; fail(x); });
  }
})();
