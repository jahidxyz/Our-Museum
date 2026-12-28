// The gallery itself: room, two characters, tour, actions, camera, live sync.
const Museum = (() => {
  const $ = s => document.querySelector(s);
  const W = 7.5, D = 11, H = 4.4;                       // half width, half depth, height
  const THEMES = { ruby:     { wall: '#7a1626', deep: '#4a0c17', panel: '#2a1712', marble: '#efe6d6', tile: '#3a2b28', carpet: '#8e0f22', dim: 1 },
                   emerald:  { wall: '#0f4f3f', deep: '#083027', panel: '#241a12', marble: '#ece7d8', tile: '#1f3a32', carpet: '#7d1326', dim: 1 },
                   sapphire: { wall: '#172c63', deep: '#0c1a40', panel: '#201a22', marble: '#e9e8ee', tile: '#232a47', carpet: '#7d1326', dim: 1 },
                   ivory:    { wall: '#e8dcc0', deep: '#cbbb94', panel: '#f4eee0', marble: '#f6f1e6', tile: '#b9a685', carpet: '#8e0f22', dim: 1 } };
  const BENCHES = [{ x: 2.9, z: .5, a: Math.PI/2 }, { x: -2.9, z: .5, a: -Math.PI/2 }];
  const GOLD = '#c9a045', LIGHT = '#efd58b';
  let film, G, scene = 'museum', story = null, waits = [], clock = 0, skyTime = 0, gate = 0, shot = null, orbit = 0, signTex;
  // where photos hang: wall position, facing angle, max width/height
  // in tour order: the grand wall first, then once around the hall
  const SLOTS = [
    [0, 2.3, -D+.02, 0, 3.6, 2.5],
    [4.6, 2.3, -D+.02, 0, 2.4, 2.3], [W-.02, 2.3, -5, -Math.PI/2, 2.4, 2.3], [W-.02, 2.3, 0, -Math.PI/2, 3.4, 2.4], [W-.02, 2.3, 5, -Math.PI/2, 2.4, 2.3],
    [4.4, 2.3, D-.02, Math.PI, 2.4, 2.3], [-4.4, 2.3, D-.02, Math.PI, 2.4, 2.3],
    [-W+.02, 2.3, 5, Math.PI/2, 2.4, 2.3], [-W+.02, 2.3, 0, Math.PI/2, 3.4, 2.4], [-W+.02, 2.3, -5, Math.PI/2, 2.4, 2.3], [-4.6, 2.3, -D+.02, 0, 2.4, 2.3],
    [0, 2.3, D-.02, Math.PI, 3, 2.4]
  ];
  let ride = null, hall = null, viewing = false;
  let pts_down = false, avatar;
  let E, room, theme, frames = [], actors = {}, me, other, key, live, es, raf, last, cam, keys = {}, goal, tour, pair, glowTex, shadowTex, plaqueTex, hooked;

  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const toward = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
  const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);

  function radial(inner, outer, sy) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), r = g.createRadialGradient(64, sy, 2, 64, sy, 64);
    r.addColorStop(0, inner); r.addColorStop(1, outer); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    return E.texture(c);
  }
  function plaque(title, sub) {
    const c = document.createElement('canvas'); c.width = 768; c.height = 160;
    const g = c.getContext('2d'); g.textAlign = 'center'; g.fillStyle = '#fff';
    g.fillStyle = '#1c100c'; g.fillRect(4, 4, 760, 152); g.strokeStyle = GOLD; g.lineWidth = 8; g.strokeRect(8, 8, 752, 144); g.lineWidth = 2; g.strokeRect(20, 20, 728, 120);
    g.fillStyle = LIGHT; g.font = '62px Georgia, serif'; g.fillText(title, 384, 80, 700);
    g.font = '30px Georgia, serif'; g.fillStyle = '#f4e9cf'; g.fillText(sub, 384, 126, 700);
    return E.texture(c);
  }
  const loadImage = src => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => no(new Error(t('photoFail'))); i.src = src; });

  // ---------- painted surfaces of the royal hall ----------
  function paint(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return E.texture(c, true); }
  function paintHall() {
    const th = theme;
    const wall = metres => paint(2048, 512, (g, w, h) => {
      const mx = w / metres, my = h / H, y = v => h - v*my;
      const shade = g.createLinearGradient(0, 0, 0, h); shade.addColorStop(0, th.deep); shade.addColorStop(.45, th.wall); shade.addColorStop(1, th.deep);
      g.fillStyle = shade; g.fillRect(0, 0, w, h);
      // damask pattern
      g.fillStyle = 'rgba(255,215,130,.13)';
      for (let j = 0; j < 9; j++) for (let i = 0; i < metres*2 + 1; i++) {
        g.save(); g.translate((i*.55 + (j % 2)*.27)*mx, y(1.1 + j*.4)); g.scale(mx*.1, my*.14);
        for (let k = 0; k < 4; k++) { g.rotate(Math.PI/2); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(.7, -.5, 0, -1.2); g.quadraticCurveTo(-.7, -.5, 0, 0); g.fill(); }
        g.restore();
      }
      const band = (from, to, col) => { g.fillStyle = col; g.fillRect(0, y(to), w, (to - from)*my); };
      band(0, .95, th.panel);
      g.strokeStyle = GOLD; g.lineWidth = 4;
      for (let x = .25; x < metres - .5; x += 1.4) { g.strokeRect(x*mx, y(.75), 1.1*mx, .55*my); g.strokeRect((x + .08)*mx, y(.67), .94*mx, .39*my); }
      band(.95, 1.02, GOLD); band(1.02, 1.05, LIGHT); band(0, .1, '#1b120d'); band(.1, .14, GOLD);
      band(H - .34, H, th.panel); band(H - .36, H - .31, GOLD); band(H - .1, H - .05, LIGHT);
      g.fillStyle = GOLD; for (let x = .1; x < metres; x += .22) g.fillRect(x*mx, y(H - .13), .1*mx, .08*my);
    });
    const floor = paint(1024, 2048, (g, w, h) => {
      const mx = w / (W*2), my = h / (D*2), n = 1.25;
      let s = 5; const r = () => (s = (s*16807) % 2147483647) / 2147483647;
      for (let i = 0; i < W*2/n; i++) for (let j = 0; j < D*2/n; j++) {
        const x = i*n*mx, z = j*n*my;
        g.fillStyle = (i + j) % 2 ? th.tile : th.marble; g.fillRect(x, z, n*mx + 1, n*my + 1);
        g.strokeStyle = (i + j) % 2 ? 'rgba(255,255,255,.16)' : 'rgba(110,90,70,.22)';
        for (let v = 0; v < 3; v++) { g.lineWidth = .5 + r()*2; g.beginPath(); g.moveTo(x + r()*n*mx, z); g.bezierCurveTo(x + r()*n*mx, z + r()*n*my, x + r()*n*mx, z + r()*n*my, x + r()*n*mx, z + n*my); g.stroke(); }
        g.strokeStyle = 'rgba(201,160,69,.55)'; g.lineWidth = 2; g.strokeRect(x, z, n*mx, n*my);
      }
      const frameLine = (inset, col, lw) => { g.strokeStyle = col; g.lineWidth = lw*mx; g.strokeRect(inset*mx, inset*my, w - 2*inset*mx, h - 2*inset*my); };
      frameLine(.2, '#2a1712', .4); frameLine(.45, GOLD, .08);
      // red carpet from the entrance to the grand wall
      const cw = 2.1*mx, cx = w/2 - cw/2, top = 1.6*my, len = h - top;
      g.fillStyle = th.carpet; g.fillRect(cx, top, cw, len);
      g.fillStyle = GOLD; for (const o of [.08, .26]) { g.fillRect(cx + o*mx, top, .05*mx, len); g.fillRect(cx + cw - (o + .05)*mx, top, .05*mx, len); }
      g.fillStyle = 'rgba(239,213,139,.35)';
      for (let z = .5; z < D*2 - 2; z += 1) { g.beginPath(); g.moveTo(w/2, top + (z - .3)*my); g.lineTo(w/2 + .3*mx, top + z*my); g.lineTo(w/2, top + (z + .3)*my); g.lineTo(w/2 - .3*mx, top + z*my); g.fill(); }
    });
    const ceil = paint(1024, 1024, (g, w, h) => {
      g.fillStyle = '#f1e6cf'; g.fillRect(0, 0, w, h);
      const cx = w/6, cy = h/8;
      for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) {
        g.strokeStyle = GOLD; g.lineWidth = 10; g.strokeRect(i*cx + 6, j*cy + 6, cx - 12, cy - 12);
        const gr = g.createRadialGradient((i + .5)*cx, (j + .5)*cy, 5, (i + .5)*cx, (j + .5)*cy, cx*.6); gr.addColorStop(0, '#fffaf0'); gr.addColorStop(1, '#d9c79f');
        g.fillStyle = gr; g.fillRect(i*cx + 20, j*cy + 20, cx - 40, cy - 40);
        g.fillStyle = GOLD; g.beginPath(); g.arc((i + .5)*cx, (j + .5)*cy, 9, 0, 7); g.fill();
      }
    });
    return { side: wall(D*2), end: wall(W*2), floor, ceil };
  }

  function makeActor(who, info) {
    return { who, info, x: 0, z: 8, a: Math.PI, phase: 0, speed: 0, path: [], pose: 'idle', t: 0, seat: null, el: null, bubble: null, sayT: 0 };
  }

  function tagFor(a) {
    const el = document.createElement('div'); el.className = 'tag'; el.textContent = a.info.name;
    if (a.info.title) { const s = document.createElement('small'); s.textContent = a.info.title; el.appendChild(s); }
    a.el = el; $('#tags').appendChild(el);
  }
  function speak(a, text, secs = 3.5) {
    if (a.bubble) a.bubble.remove();
    a.bubble = document.createElement('div'); a.bubble.className = 'bubble'; a.bubble.textContent = text; a.sayT = secs; $('#tags').appendChild(a.bubble);
  }

  // the host's own words for the tour, or the standard ones
  const words = (name, vars = {}) => {
    const own = room.lines && room.lines[name];
    return own ? own.replace(/\{(\w+)\}/g, (m, k) => vars[k] === undefined ? m : vars[k]) : t(name, vars);
  };

  // ---------- what the partner does, shown to the host (the partner is told) ----------
  let visit = '', inter = null;
  const api = () => `${window.API || ''}/api/rooms/${room.id}`;
  function log(e, v) {
    if (!live || key || !visit) return;
    fetch(api() + '/log', { method: 'POST', keepalive: true, body: JSON.stringify({ visit, e, v: v === undefined ? '' : String(v) }) }).catch(() => {});
  }
  async function showVisits() {
    const box = $('#log'), list = $('#log div');
    const add = (parent, tag, text) => { const el = document.createElement(tag); el.textContent = text; parent.appendChild(el); return el; };
    box.hidden = false; list.textContent = '…';
    let visits;
    try { const r = await fetch(api() + '/log?key=' + encodeURIComponent(key)); if (!r.ok) throw 0; ({ visits } = await r.json()); }
    catch { list.textContent = t('offline'); return; }
    list.textContent = visits.length ? '' : t('noVisits');
    for (const v of visits) {
      const secs = Math.round((v.events[v.events.length - 1].t - v.at)/1000), d = add(list, 'details', '');
      add(d, 'summary', `${new Date(v.at).toLocaleString(LANG)} · ${Math.floor(secs/60)}:${String(secs % 60).padStart(2, '0')}`);
      for (const ev of v.events) {
        const what = ev.e === 'act' ? t(ev.v === 'heart' ? 'ev_heart' : ev.v) : ev.e === 'say' ? `“${t('p_' + ev.v)}”` : ev.v;
        add(d, 'p', `${new Date(ev.t).toLocaleTimeString(LANG)}  ${t('ev_' + ev.e)}${what ? ' ' + what : ''}`);
      }
    }
    const first = list.querySelector('details'); if (first) first.open = true;
  }

  // ---------- her chocolate basket ----------
  const svg = body => `<svg viewBox="0 0 120 90" aria-hidden="true">${body}</svg>`;
  const bar = (x, y, w, h, fill, r = 5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
  const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const CHOCOLATES = [
    ['kitkat', 'KitKat', svg([0, 1, 2, 3].map(i => bar(14 + i*24, 10, 20, 70, '#7a4526') + bar(18 + i*24, 16, 12, 58, '#93562f')).join('') + bar(10, 40, 100, 4, '#5a301a', 2))],
    ['kinder', 'Kinder Chocolate', svg([0, 1, 2].map(i => bar(12 + i*34, 8, 28, 74, '#6e3b20') + bar(17 + i*34, 14, 18, 62, '#8a4c29') + [0, 1, 2].map(j => bar(19 + i*34, 18 + j*20, 14, 14, '#a1613a', 3)).join('')).join('') + bar(80, 70, 28, 12, '#fdf3dc', 4))],
    ['bueno', 'Kinder Bueno', svg([0, 1].map(i => [0, 1, 2, 3].map(j => dot(21 + j*26, 28 + i*34, 15, '#7a4526')).join('') + bar(12, 17 + i*34, 96, 22, '#7a4526', 10) + `<path d="M14 ${24 + i*34} q12 12 26 0 t26 0 t26 0 t16 0" stroke="#e8c9a0" stroke-width="3" fill="none"/>`).join(''))],
    ['joy', 'Kinder Joy', svg('<ellipse cx="38" cy="46" rx="26" ry="36" fill="#f28c28"/><ellipse cx="38" cy="46" rx="19" ry="28" fill="#fdf3dc"/>' + dot(38, 36, 9, '#8a4c29') + dot(38, 56, 9, '#b9784a') + '<ellipse cx="86" cy="46" rx="26" ry="36" fill="#fff7ee" stroke="#e2d6c4" stroke-width="2"/>' + bar(80, 24, 12, 26, '#f28c28', 6) + bar(83, 46, 6, 26, '#f28c28', 3))],
    ['ferrero', 'Ferrero Rocher', svg([[34, 40], [84, 40], [59, 56]].map(([x, y]) => `<path d="M${x - 26} ${y + 8} L${x + 26} ${y + 8} L${x + 18} ${y + 28} L${x - 18} ${y + 28}Z" fill="#6b3b1f"/>` + dot(x, y, 24, '#d9a82f') + dot(x - 8, y - 8, 6, '#f7dc7c') + dot(x + 9, y + 3, 3, '#b3841c') + dot(x - 5, y + 10, 3, '#b3841c') + dot(x + 8, y - 11, 3, '#f7dc7c')).join(''))],
    ['snickers', 'Snickers', svg(bar(8, 22, 104, 48, '#5a2f18', 14) + bar(16, 30, 88, 18, '#d89a3e', 4) + bar(16, 48, 88, 14, '#f3dcae', 4) + [24, 40, 57, 74, 91].map((x, i) => `<ellipse cx="${x}" cy="${38 + i % 2 * 4}" rx="7" ry="5" fill="#f0cd8c"/>`).join(''))],
    ['dairy', 'Dairy Milk', svg(bar(14, 8, 92, 74, '#6a3418', 6) + [0, 1, 2].map(i => [0, 1].map(j => bar(19 + i*29, 14 + j*33, 24, 28, '#8b4a26', 4)).join('')).join('') + `<path d="M10 56 h100 v24 a6 6 0 0 1-6 6 H16 a6 6 0 0 1-6-6Z" fill="#5b2a86"/>` + bar(10, 62, 100, 5, '#f2d16b', 0))],
    ['truffle', 'Heart truffles', svg([[36, 44, '#6e3b20'], [84, 44, '#f3e2c4'], [60, 62, '#d8496a']].map(([x, y, c]) => `<path d="M${x} ${y + 20} C${x - 40} ${y - 4} ${x - 16} ${y - 36} ${x} ${y - 12} C${x + 16} ${y - 36} ${x + 40} ${y - 4} ${x} ${y + 20}Z" fill="${c}"/>`).join(''))]
  ];
  function openBasket() {
    const box = $('#choco'), list = $('#choco .list'), label = (id, name) => id === 'truffle' ? t('truffleName') : name;
    $('#phrases').hidden = true; $('#choco .big').hidden = true; box.hidden = false; log('basket');
    list.innerHTML = CHOCOLATES.map(([id, name, art]) => `<button data-choco="${id}">${art}<b>${label(id, name)}</b><small>${t('ch_' + id)}</small></button>`).join('');
    list.onclick = e => {
      const b = e.target.closest('[data-choco]'); if (!b) return;
      const [id, name, art] = CHOCOLATES.find(c => c[0] === b.dataset.choco);
      log('choco', id); Sound.chime();
      $('#choco .big').hidden = false;
      $('#choco .big').innerHTML = `${art}<h3>${label(id, name)}</h3><p>${t('yum', { host: room.host.name })}</p>`;
    };
    $('#choco .big').onclick = () => $('#choco .big').hidden = true;
    $('#choco .close').onclick = () => box.hidden = true;
  }

  // ---------- a moment together in the middle of the story: the story waits, then carries on ----------
  const lead = () => actors.host.info.gender === 'female' && actors.partner.info.gender !== 'female' ? actors.partner : actors.host;
  // place the two face to face around a point, across the given direction
  function facing(cx, cz, ang, gap) {
    const l = lead(), f = l === actors.host ? actors.partner : actors.host, ux = Math.sin(ang), uz = Math.cos(ang);
    l.lead = true; f.lead = false;
    Object.assign(l, { x: cx - ux*gap, z: cz - uz*gap, a: ang }); Object.assign(f, { x: cx + ux*gap, z: cz + uz*gap, a: ang + Math.PI });
  }
  function interlude(act) {
    if (!story || inter || $('#fade').classList.contains('on')) return;
    const both = [actors.host, actors.partner], cx = (both[0].x + both[1].x)/2, cz = (both[0].z + both[1].z)/2;
    let bx = view.eye[0] - cx, bz = view.eye[2] - cz; const n = Math.hypot(bx, bz) || 1; bx /= n; bz /= n;
    const saved = both.map(a => ({ x: a.x, z: a.z, a: a.a, hold: a.hold, speed: a.speed, pose: a.pose, t: a.t, path: a.path, then: a.then }));
    // stand side by side as the camera sees them, so both faces show
    inter = { act, cx, cz, ang: Math.atan2(bz, -bx), t: 0, dur: { waltz: 16, dance: 8, kiss: 4 }[act] || 3.4, saved, shot, viewing };
    const d = act === 'waltz' ? 3.9 : act === 'dance' ? 3.8 : 2.8;
    const ex = scene === 'museum' ? Math.max(-W + .4, Math.min(W - .4, cx + bx*d)) : cx + bx*d;
    const ez = scene === 'museum' ? Math.max(-D + .4, Math.min(D - .4, cz + bz*d)) : cz + bz*d;
    shot = () => ({ eye: [ex, 1.9, ez], at: [cx, 1.15, cz] });
    for (const a of both) Object.assign(a, { pose: act, t: 0, hold: 0, speed: 0, path: [], then: null, aside: [cx - bx*.95, cz - bz*.95] });
    facing(cx, cz, inter.ang, act === 'dance' ? .75 : .212);
    $('#hud').classList.add('moment'); $('#tags').classList.remove('hide');
    if (act === 'waltz') Sound.waltz(true);
    if (act === 'hug' || act === 'kiss') { hearts(actors.host); Sound.chime(); }
  }
  function updateInterlude(dt) {
    inter.t += dt;
    for (const a of [actors.host, actors.partner]) a.t += dt;
    if (inter.act === 'waltz') facing(inter.cx, inter.cz, inter.ang + Math.max(0, inter.t - 1)*.7, .212);
    if (inter.t >= inter.dur) endInterlude();
  }
  function endInterlude() {
    if (!inter) return;
    [actors.host, actors.partner].forEach((a, i) => Object.assign(a, inter.saved[i]));
    shot = inter.shot; if (inter.viewing) $('#tags').classList.add('hide');
    $('#hud').classList.remove('moment'); Sound.waltz(false); inter = null;
  }
  // her buttons
  function her(act) {
    log('act', act);
    if (story) { endInterlude(); interlude(act); } else startPair(act);
    post({ type: 'act', act });
  }
  function tell(what) {
    $('#phrases').hidden = true; log('say', what);
    speak(me, t('p_' + what), 4.5); if (what !== 'surprised') hearts(me);
    post({ type: 'say', say: what });
  }

  // petals drifting down, in the garden and on the opening page
  for (const box of document.querySelectorAll('.petals'))
    for (let i = 0; i < 16; i++) {
      const p = document.createElement('b'), size = 7 + (i*7) % 8;
      p.style.cssText = `left:${(i*61 + 7) % 100}%;width:${size}px;height:${size*1.25}px;animation-duration:${9 + (i*5) % 9}s;animation-delay:-${(i*3.7) % 17}s`;
      box.appendChild(p);
    }

  async function open(data, opts = {}) {
    close();
    LANG = opts.lang || data.lang || 'en'; GENDER = data.host.gender; translate();
    room = { ...data, title: data.title || t('museum'), host: { ...data.host, name: data.host.name || t('you') }, partner: { ...data.partner, name: data.partner.name || '♥' } };
    key = opts.key || null; live = !!room.id; theme = THEMES[room.theme] || THEMES.ruby; ride = null; viewing = false;
    $('#museum').hidden = false; $('#load').hidden = false; $('#hud').hidden = true; $('#enter').hidden = true; $('#zoom').hidden = true; $('#end').hidden = true; $('#fade').classList.remove('on');
    $('#back').hidden = !opts.onClose; $('#back').onclick = () => { close(); opts.onClose(); };
    $('#edit').hidden = !opts.onEdit; $('#edit').onclick = () => { close(); opts.onEdit(); };
    $('#load h1').textContent = room.title;
    $('#load .from').textContent = t('from', { host: room.host.name, guest: room.partner.name });
    $('#load .days').textContent = togetherLine();
    $('.pct').textContent = t('preparing'); $('.bar i').style.width = '0';
    $('#tags').textContent = '';
    E = E || Engine($('#c'));
    avatar = avatar || Avatar(E);
    G = G || Garden(E); film = film || Post(E);
    visit = Math.random().toString(36).slice(2, 12); inter = null;
    fw = fw || Fireworks($('#fireworks'), () => Sound.boom()); stopFireworks();
    $('#her').hidden = !!key; $('#choco').hidden = true; $('#basket').onclick = openBasket; $('#phrases').hidden = true; $('#log').hidden = true;
    $('#load .note').textContent = live && !key ? t('tracked', { host: room.host.name }) : '';
    $('#visits').hidden = !(live && key); $('#visits').onclick = showVisits; $('#log button').onclick = () => $('#log').hidden = true;
    signTex = plaque(room.title, `${room.host.name} ♥ ${room.partner.name}`);
    hall = paintHall();
    glowTex = radial('rgba(255,250,235,.75)', 'rgba(255,250,235,0)', 20);
    shadowTex = radial('rgba(0,0,0,.45)', 'rgba(0,0,0,0)', 64);
    plaqueTex = plaque(room.title, `${room.host.name} ♥ ${room.partner.name}`);
    frames = [];
    for (let i = 0; i < room.photos.length && i < SLOTS.length; i++) {
      const img = await loadImage(room.photos[i].url);
      const c = document.createElement('canvas'), k = Math.min(1, 1024 / Math.max(img.width, img.height));
      c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const [x, y, z, a, mw, mh] = SLOTS[i], s = Math.min(mw / c.width, mh / c.height);
      frames.push({ x, y, z, a, w: c.width * s, h: c.height * s, tex: E.texture(c), url: room.photos[i].url, caption: room.photos[i].caption });
      $('.bar i').style.width = (100 * (i + 1) / room.photos.length) + '%';
    }
    actors = { host: makeActor('host', room.host), partner: makeActor('partner', room.partner) };
    actors.host.mate = actors.partner; actors.partner.mate = actors.host;
    me = actors[key ? 'host' : 'partner']; other = actors[key ? 'partner' : 'host'];
    Object.assign(me, { x: 0, z: 8.8, a: Math.PI }); Object.assign(other, { x: -1.6, z: 2.6, a: 0 });
    Object.values(actors).forEach(tagFor);
    other.online = false; goal = null; tour = null; pair = null; keys = {};
    cam = { yaw: 0, pitch: .3, d: 5.2 };
    if (!hooked) { hook(); hooked = true; }
    $('.pct').textContent = t('loaded');
    Sound.use(room.music && room.music.url);
    Sound.label();
    $('#enter').hidden = false; $('#enter').onclick = enter;
    log('open');
    last = performance.now(); raf = requestAnimationFrame(frame);
  }

  function enter() {
    $('#load').hidden = true; $('#hud').hidden = false;
    log('enter');
    Sound.start();
    if (live) connect();
    status();
    playStory();
  }
  function showSay(text, label, fn) { $('#say').hidden = false; $('#say p').textContent = text; $('#next').textContent = label; $('#next').onclick = fn; }

  // ---------- the story: garden, gate, museum, kiss, ending ----------
  const together = () => other.online && !story;
  function until(test) { return new Promise(ok => waits.push({ test, ok, id: story })); }
  const sleep = secs => { const end = clock + secs; return until(() => clock >= end); };
  function line(text, secs, label = t('next')) {
    let hit = false; const end = clock + secs;
    showSay(text, label, () => hit = true);
    return until(() => hit || clock >= end).then(() => { $('#say').hidden = true; });
  }
  const fade = on => { $('#fade').classList.toggle('on', on); return sleep(.9); };
  const host = () => actors.host, guest = () => actors.partner;
  function place(a, x, z, ang) { Object.assign(a, { x, z, a: ang, path: [], then: null, pose: 'idle', hold: 0, speed: 0 }); }
  // two people hand in hand on the path: s is the point between them, heading ang
  function pairAt(x, z, ang) {
    const rx = Math.cos(ang), rz = -Math.sin(ang);
    for (const [a, side] of [[guest(), -1], [host(), 1]]) { a.x = x + rx*side*.3; a.z = z + rz*side*.3; a.a = ang; a.hold = -side; }
  }
  function escort(x, z, face) {
    const h = host(), g = guest();
    let mx = (h.x + g.x)/2, mz = (h.z + g.z)/2, ang = g.a, legs = 0;
    const far = () => Math.hypot(x - mx, z - mz);
    return new Promise(done => {
      for (const a of [h, g]) { a.path = []; a.then = null; a.pose = 'idle'; }
      ride = dt => {
        const want = legs === 0 && far() > .15 ? Math.atan2(x - mx, z - mz) : face;
        const off = Math.atan2(Math.sin(want - ang), Math.cos(want - ang));
        let moving = false;
        if (Math.abs(off) > .02) ang += Math.sign(off)*Math.min(Math.abs(off), 2.6*dt);
        else if (legs === 0 && far() > .15) { const d = far(), s = Math.min(d, 1.8*dt); mx += (x - mx)/d*s; mz += (z - mz)/d*s; moving = true; }
        else if (legs === 0) legs = 1;
        else { ride = null; h.speed = g.speed = 0; done(); }
        pairAt(mx, mz, ang);
        for (const a of [h, g]) { a.speed += ((moving ? .8 : 0) - a.speed)*.2; a.phase += dt*(moving ? 7.6 : 0); }
      };
    });
  }
  // the camera looks over their shoulders so the whole picture stays in view
  function look(f) {
    const nx = Math.sin(f.a), nz = Math.cos(f.a);
    viewing = true;
    shot = () => ({ eye: [f.x + nx*6.2, 3.85, f.z + nz*6.2], at: [f.x + nx*1.2, 1.75, f.z + nz*1.2] });
    $('#tags').classList.add('hide');
  }
  function unlook() { viewing = false; $('#tags').classList.remove('hide'); }
  // walk hand in hand along the garden path from z0 to z1
  function stroll(z0, z1) {
    let z = z0;
    return until(dt => {
      z = Math.max(z1, z - 1.25*dt);
      pairAt(pathX(z), z, Math.atan2(pathX(z - .4) - pathX(z), -.4));
      const moving = z > z1;
      for (const a of [host(), guest()]) { a.speed += ((moving ? .62 : 0) - a.speed)*.15; if (moving) a.phase += dt*5.6; }
      if (!moving) host().speed = guest().speed = 0;
      return !moving;
    });
  }
  const follow = (back, side, up, ahead = 1.5) => () => {
    const x = (host().x + guest().x)/2, z = (host().z + guest().z)/2;
    return { eye: [x + side, up, z + back], at: [x, 1.15, z - ahead] };
  };

  // ---------- chapters, the letter, the lanterns ----------
  const paused = () => !$('#choco').hidden || !$('#letter').hidden;
  function chapter(n) {
    const c = $('#chapter');
    c.querySelector('small').textContent = t('chapter', { n: ['I', 'II', 'III', 'IV', 'V'][n - 1] });
    c.querySelector('b').textContent = t('chapter' + n);
    // on the dark screen in the middle, otherwise low, away from their faces
    c.classList.toggle('low', !$('#fade').classList.contains('on'));
    c.hidden = true; void c.offsetWidth; c.hidden = false;   // restart the animation
    $('#hud').classList.add('titled'); $('#phrases').hidden = true;
    c.onanimationend = () => { c.hidden = true; $('#hud').classList.remove('titled'); };
  }
  const daysTogether = () => {
    if (!room.since) return 0;
    const [y, m, d] = room.since.split('-').map(Number), now = new Date();
    return Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(y, m - 1, d))/864e5) + 1;
  };
  function togetherLine() {
    const n = daysTogether();
    return n > 0 ? t('together_' + new Intl.PluralRules(LANG).select(n), { n: n.toLocaleString(LANG) }) : '';
  }
  // a sealed envelope; the story waits until it has been read
  function readLetter() {
    const box = $('#letter');
    $('#phrases').hidden = true; box.classList.remove('open'); box.hidden = false;
    box.querySelectorAll('.to').forEach(e => e.textContent = t('letterFor', { guest: room.partner.name }));
    box.querySelector('.text').textContent = room.letter || t('letterText', { guest: room.partner.name });
    box.querySelector('.sign').textContent = room.host.name + ' ♥';
    box.querySelector('.days').textContent = togetherLine();
    return new Promise(ok => {
      $('#envelope').onclick = () => { box.classList.add('open'); box.querySelector('.paper').scrollTop = 0; log('letter'); Sound.chime(); };
      box.querySelector('.close').onclick = () => { box.hidden = true; ok(); };
    });
  }
  let lanterns = [];
  function releaseLanterns(x, z) {
    lanterns = [{ x, y: 1.35, z: z - .55, s: 1.25, v: .5, wait: 0, p: 0 }];
    for (let i = 0; i < 34; i++) lanterns.push({ x: x + Math.sin(i*2.4)*(2 + i*.32), y: -.4, z: z - 4 - (i*3.7) % 19, s: .9 + (i % 4)*.14, v: .5 + (i % 5)*.07, wait: 2 + i*.32, p: i*1.7 });
  }
  function drawLanterns(dt) {
    const lights = [];
    if (lanterns.length) E.begin(view.vp, null, 1.15);
    for (const l of lanterns) {
      if ((l.wait -= dt) > 0) continue;
      l.y += l.v*dt; l.p += dt;
      const x = l.x + Math.sin(l.p*.6)*.25, m = M.chain(M.T(x, l.y, l.z), M.RZ(Math.sin(l.p*.9)*.06), M.S(l.s, l.s, l.s));
      E.draw(E.tube(.17, .125), M.chain(m, M.T(0, .21, 0), M.S(1, .42, 1)), '#ffb457', { flat: true });
      E.draw(E.ball, M.chain(m, M.T(0, .21, 0), M.S(.17, .07, .17)), '#ffd08a', { flat: true });
      E.draw(E.tube(.128, .122), M.chain(m, M.T(0, -.1, 0), M.S(1, .11, 1)), '#fff0b8', { flat: true });
      lights.push([x, l.y, l.z + .35, .5, .27, .08, 1.5*l.s]);
    }
    lanterns = lanterns.filter(l => l.y < 24);
    return lights;
  }
  function clearScenes() { $('#chapter').hidden = true; $('#hud').classList.remove('titled'); $('#letter').hidden = true; lanterns = []; }

  // ---------- New Year fireworks: our own private celebration ----------
  let fw;
  function stopFireworks() { if (fw) fw.stop(); $('#wish').hidden = true; }
  // turn evening into night and back
  function dusk(to, secs) {
    const from = skyTime, T = clock;
    return until(() => { const k = Math.min(1, (clock - T)/secs); skyTime = from + (to - from)*k; return k === 1; });
  }
  async function newYear(h, g) {
    await line(t('fwAsk', { guest: room.partner.name }), 8, t('fwLook'));
    const x = (h.x + g.x)/2, z = (h.z + g.z)/2, before = skyTime;
    const leaner = h.info.gender === 'female' && g.info.gender !== 'female' ? h : g;
    for (const [a, side] of [[g, 1], [h, -1]]) {
      Object.assign(a, { x: x + side*.18, z, a: Math.PI, hold: 0, speed: 0, path: [], then: null, leaner: a === leaner });
      // which of their own sides the other one is on (they face away from us)
      a.restSide = side; a.pose = 'rest'; a.t = 0;
    }
    const T = clock;
    // from behind them, looking up
    shot = () => { const k = Math.min(1, (clock - T)/13), an = .16 - .32*k; return { eye: [x + Math.sin(an)*3.3, 1.5, z + Math.cos(an)*3.3], at: [x, 2.35, z - 3] }; };
    chapter(2);
    await dusk(2, 2.5);
    fw.start();
    await sleep(1.5);
    $('#wish').textContent = t('newYear', { guest: room.partner.name }); $('#wish').hidden = false;
    hearts(leaner);
    await sleep(6); hearts(leaner === g ? h : g);
    await sleep(6.5);
    stopFireworks();
    shot = follow(3.7, 1.1, 2.3);
    await dusk(before, 2);
    for (const a of [h, g]) { a.pose = 'idle'; a.t = 0; }
    pairAt(x, z, Math.PI);
  }

  async function playStory() {
    endInterlude(); stopFireworks(); clearScenes(); $('#choco').hidden = true; const id = {}; story = id; waits = []; ride = null; unlook(); goal = null; tour = null; pair = null; cancelPair();
    $('#hud').classList.add('story'); $('#skip').hidden = false; $('#end').hidden = true; $('#say').hidden = true;
    $('#fade').classList.remove('on');
    const h = host(), g = guest(), H = room.host.name, P = room.partner.name;
    scene = 'garden'; skyTime = 0; gate = 0; G.unwrite(); shot = null;
    place(g, pathX(20), 20, Math.PI); place(h, pathX(13), 13, 0);
    h.carry = true; g.carry = false;   // he brings the flowers and chocolates

    // 1. drift down from the sky into the garden
    const t0 = clock;
    shot = () => { const k = Math.max(0, 1 - (clock - t0)/6), e = k*k, an = e*1.5; return { eye: [g.x + Math.sin(an)*26*e, 2.1 + 15*e, g.z + 3.8 + Math.cos(an)*14*e], at: [g.x, 1.1, g.z - 4 - 8*e] }; };
    shot.snap = true;
    chapter(1);
    await sleep(3.5);
    // 2. the host walks up and takes their hand
    walkTo(h, pathX(19.2) - .05, 19.2, () => { h.a = 0; });
    await until(() => !h.path.length);
    h.speed = 0;
    speak(h, room.message || t('garden', { guest: P }), 5);
    const mx = (h.x + g.x)/2, mz = (h.z + g.z)/2;
    const ux = (g.x - h.x)/dist(h, g), uz = (g.z - h.z)/dist(h, g), start = dist(h, g);
    // move both towards or away from each other until they are `gap` apart
    const meet = gap => {
      const from = dist(h, g), T = clock;
      return until(() => {
        const k = Math.min(1, (clock - T)/.8), r = (from + (gap - from)*k)/2;
        h.x = mx - ux*r; h.z = mz - uz*r; g.x = mx + ux*r; g.z = mz + uz*r;
        return k === 1;
      });
    };
    const pose = p => { for (const x of [h, g]) { x.pose = p; x.t = 0; } };
    await sleep(1);
    await line(t('isHere', { host: H }), 7, t('hugHim', { host: H }));
    // a side view, so both faces and the flowers are seen
    shot = () => ({ eye: [mx + 2.7, 1.75, mz + .7], at: [mx, 1.12, mz] });
    pose('hug'); await meet(.424); hearts(h); Sound.chime();
    await sleep(3.2); hearts(g);
    await meet(.74); pose('idle');
    await line(t('gift', { guest: P }), 7, t('accept'));
    pose('give'); await sleep(1.4);
    h.carry = false; g.carry = true; Sound.chime(); hearts(g);
    await sleep(1); pose('idle');
    await line(t('gifted'), 9, t('takeHand'));
    await meet(start);
    // the host steps round to the guest's side, staying an arm's length away
    const from = Math.atan2(h.z - g.z, h.x - g.x), r0 = dist(h, g), T0 = clock;
    await until(dt => {
      const k = Math.min(1, (clock - T0)/1.3), end = Math.PI, an = from + Math.atan2(Math.sin(end - from), Math.cos(end - from))*k, r = r0 + (.6 - r0)*k;
      h.x = g.x + Math.cos(an)*r; h.z = g.z + Math.sin(an)*r; h.a = Math.PI*k; h.phase += dt*6; h.speed = k < 1 ? .6 : 0;
      return k === 1;
    });
    g.hold = -1; h.hold = 1;
    hearts(h); Sound.chime();
    await newYear(h, g);
    // 3. the garden tour
    shot = follow(3.7, 1.1, 2.3);
    const legs = [[20, 11, words('leg1', { guest: P }), follow(3.7, 1.1, 2.3), .35],
                  [11, 2, words('leg2', { guest: P }), follow(.5, 3.6, 1.7, .2), .7],
                  [2, -8, words('leg3', { guest: P }), follow(-2.8, .2, 1.9, -.4), 1.05]];
    for (const [from, to, text, cam_, time] of legs) {
      shot = cam_;
      const walking = stroll(from, to), start = skyTime, T = clock;
      until(() => { skyTime = start + (time - start)*Math.min(1, (clock - T)/((from - to)/1.25)); return skyTime === time; });
      await walking;
      await line(text, 6);
    }
    // 4. through the gate
    shot = follow(4.2, 0, 2.2, 3);
    await stroll(-8, -9.6);
    speak(h, words('after', { guest: P }), 3);
    await until(dt => (gate = Math.min(1, gate + dt*.55)) === 1);
    stroll(-9.6, -12.4);
    await sleep(1.6); await fade(true);
    chapter(3); await sleep(2.2);
    // 5. inside the museum
    scene = 'museum'; shot = null;
    pairAt(0, 7.2, Math.PI); for (const a of [h, g]) a.speed = 0;
    // a slow sweep so the whole hall is seen
    const S = clock;
    shot = () => { const k = Math.min(1, (clock - S)/7); return { eye: [0, 3.9, 10.7], at: [Math.sin(k*Math.PI*2)*7, 1.6, -4] }; };
    shot.snap = true;
    await fade(false);
    await line(words('welcome', { title: room.title, guest: P }), 8, t('startTour'));
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i], spot = viewSpot(f, 0);
      look(f); log('stop', i + 1);
      await escort(spot.x, spot.z, f.a + Math.PI);
      await line(f.caption || t('memory', { i: i + 1, n: frames.length }), 6, i + 1 < frames.length ? t('next') : t('oneMore'));
    }
    // 6. the kiss
    unlook(); shot = () => ({ eye: [0, 2, -2.4], at: [0, 1.4, -6] });
    await escort(0, -6, Math.PI);
    await until(dt => {
      const d = ((x, y) => Math.atan2(Math.sin(y - x), Math.cos(y - x)));
      h.a += d(h.a, Math.PI/2)*Math.min(1, dt*6); g.a += d(g.a, -Math.PI/2)*Math.min(1, dt*6); h.hold = g.hold = 0;
      return Math.abs(d(h.a, Math.PI/2)) < .03 && Math.abs(d(g.a, -Math.PI/2)) < .03;
    });
    await line(`${P}...`, 2.5, t('kiss'));
    const K = clock, x0 = h.x, x1 = g.x;
    // the pose starts first: it is what lets them stand this close
    h.pose = g.pose = 'kiss'; h.t = g.t = 0;
    await until(dt => { const k = Math.min(1, (clock - K)/1.2); h.x = x0 + (-.212 - x0)*k; g.x = x1 + (.212 - x1)*k; return k === 1; });
    shot = () => { const an = Math.sin((clock - K)*.35)*.45; return { eye: [Math.sin(an)*2.6, 1.7, -6 + Math.cos(an)*2.6], at: [0, 1.52, -6] }; };
    Sound.chime(); hearts(h);
    await sleep(2.2); hearts(g);
    await sleep(2.6);
    speak(h, words('love', { guest: P }), 4);
    await sleep(3);
    // 7. a letter, only for the guest
    chapter(4); await sleep(2.6);
    await readLetter();
    if (story !== id) return;
    hearts(g); await sleep(1.2);
    // 8. ending: night in the garden, a wish and lanterns
    await fade(true);
    chapter(5); await sleep(2.2);
    scene = 'garden'; skyTime = 2; gate = 0;
    pairAt(pathX(9), 9, Math.PI); h.pose = g.pose = 'idle';
    const x = pathX(9);
    shot = () => ({ eye: [x, 2.1, 15.5], at: [x, 2.7, 4] }); shot.snap = true;
    await fade(false);
    await line(t('wishAsk', { guest: P }), 20, t('wishGo'));
    log('lantern'); Sound.chime(); releaseLanterns(x, 9);
    await sleep(4.5);
    G.write(words('forYou'), [x, 4.1, 4], 6.2);
    await sleep(9);
    $('#end h2').textContent = t('end');
    $('#end p').textContent = `${H} ♥ ${P}` + (togetherLine() ? '\n' + togetherLine() : '');
    $('#end').hidden = false; log('end');
  }

  // leave the story and walk around freely in the museum
  function freeRoam() {
    endInterlude(); stopFireworks(); clearScenes(); story = null; waits = []; ride = null; unlook(); shot = null; scene = 'museum'; G.unwrite();
    $('#hud').classList.remove('story'); $('#skip').hidden = true; $('#end').hidden = true; $('#say').hidden = true; $('#fade').classList.remove('on');
    $('#tags').querySelectorAll('.bubble').forEach(b => b.remove()); host().bubble = guest().bubble = null;
    place(host(), -.7, 4, Math.PI); place(guest(), .7, 4, Math.PI);
    host().carry = false; guest().carry = true;
    cam = { yaw: 0, pitch: .3, d: 5.2 }; sentPos = '';
  }

  function close() {
    endInterlude(); stopFireworks(); clearScenes(); visit = ''; Sound.waltz(false); story = null; waits = []; ride = null; shot = null; viewing = false; $('#tags').classList.remove('hide');
    if (raf) cancelAnimationFrame(raf); raf = null;
    if (es) es.close(); es = null;
    $('#museum').hidden = true; $('#say').hidden = true; Sound.stop();
  }

  // ---------- live presence ----------
  const q = () => key ? '?key=' + encodeURIComponent(key) : '';
  const post = body => { if (live && es) fetch(`${window.API || ''}/api/rooms/${room.id}/live${q()}`, { method: 'POST', body: JSON.stringify(body) }).catch(() => {}); };
  function connect() {
    es = new EventSource(`${window.API || ''}/api/rooms/${room.id}/live${q()}`);
    es.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.who !== other.who) return;
      if (m.type === 'say') { speak(other, t('p_' + m.say), 5); hearts(other); return; }
      if (story && m.type === 'act' && ['hug', 'kiss', 'dance', 'waltz'].includes(m.act)) { other.online = true; interlude(m.act); return status(); }
      if (story && m.type !== 'leave') { other.online = true; if (m.type === 'pos') other.net = m; return status(); }
      if (m.type === 'leave') { other.online = false; other.net = null; }
      else {
        if (!other.online) { other.online = true; other.path = []; tour = null; sentPos = ''; }
        if (other.net === undefined) other.net = null;
        if (m.type === 'pos') other.net = m;
        if (m.type === 'act') { speak(other, { hug: t('sayHug'), dance: t('sayDance'), waltz: t('sayDance'), sit: t('saySit'), wave: t('sayWave'), heart: '♥', kiss: '♥' }[m.act], 2); startPair(m.act); }
      }
      status();
    };
  }
  function status() {
    $('#status').textContent = other.online ? t('here', { name: other.info.name }) : key ? t('notHere', { name: other.info.name }) : '';
  }
  let sentPos = '', sentAt = 0;
  function sync(now) {
    if (!es || story || now - sentAt < 150) return;
    const p = { type: 'pos', x: +me.x.toFixed(2), z: +me.z.toFixed(2), a: +me.a.toFixed(2) }, s = JSON.stringify(p);
    if (s !== sentPos || now - sentAt > 2000) { post(p); sentPos = s; sentAt = now; }
  }

  // ---------- actions ----------
  function stand(a) { a.pose = 'idle'; a.seat = null; }
  function walkTo(a, x, z, then) { stand(a); a.path = [{ x, z }]; a.then = then; }

  function startPair(act, done) {
    if (act === 'heart') { hearts(me); return; }
    endTour(); me.hold = other.hold = 0;
    if (act === 'wave') { for (const a of together() ? [me] : [me, other]) { a.pose = 'wave'; a.t = 0; } return; }
    tour = null; goal = null; $('#say').hidden = true;
    let spots;
    if (act === 'sit') {
      const b = BENCHES.reduce((p, c) => dist(me, c) < dist(me, p) ? c : p);
      const sx = Math.cos(b.a), sz = -Math.sin(b.a), side = s => ({ x: b.x + sx*s*.42, z: b.z + sz*s*.42, a: b.a });
      spots = { host: side(-1), partner: side(1) };
    } else {
      const mx = (me.x + other.x) / 2, mz = (me.z + other.z) / 2;
      const cz = Math.max(-8, Math.min(8, mz));
      // stay in the middle aisle when level with the benches, so nobody dances through one
      const lim = cz > -1.8 && cz < 2.8 ? 1.1 : 5, cx = Math.max(-lim, Math.min(lim, mx));
            const gap = act === 'hug' ? .21 : act === 'kiss' || act === 'waltz' ? .212 : .75;
      // stand left and right as seen by the camera, so both faces show
      const rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw), s = (me.x - cx)*rx + (me.z - cz)*rz > 0 ? 1 : -1;
      const at = k => ({ x: cx + rx*gap*k, z: cz + rz*gap*k, a: Math.atan2(-rx*k, -rz*k) });
      spots = { [me.who]: at(s), [other.who]: at(-s) };
    }
    pair = { act, spots, done, t: 0, going: true };
    for (const a of together() ? [me] : [me, other]) { a.hold = 0; walkTo(a, spots[a.who].x, spots[a.who].z); }
  }
  function updatePair(dt) {
    if (!pair) return;
    const movers = together() ? [me] : [me, other];
    pair.t += dt;
    if (pair.going) {
      if (movers.every(a => !a.path.length) || pair.t > 9) {
        pair.going = false; pair.t = 0;
        for (const a of movers) { const s = pair.spots[a.who]; Object.assign(a, { x: s.x, z: s.z, a: s.a, pose: pair.act, t: 0, path: [], aside: [s.x - Math.sin(cam.yaw)*.9, s.z - Math.cos(cam.yaw)*.9] }); }
        if (other.online) other.pose = pair.act;
        if (pair.act === 'waltz') {
          const [h, g] = [actors.host, actors.partner], l = lead(), f = l === h ? g : h;
          pair.cx = (pair.spots.host.x + pair.spots.partner.x)/2; pair.cz = (pair.spots.host.z + pair.spots.partner.z)/2;
          pair.ang = Math.atan2(pair.spots[f.who].x - pair.spots[l.who].x, pair.spots[f.who].z - pair.spots[l.who].z);
          for (const a of [h, g]) Object.assign(a, { pose: 'waltz', t: 0, path: [], aside: [pair.cx - Math.sin(cam.yaw)*.95, pair.cz - Math.cos(cam.yaw)*.95] });
          facing(pair.cx, pair.cz, pair.ang, .212); Sound.waltz(true);
        }
        if (pair.act === 'hug' || pair.act === 'kiss') { hearts(me); Sound.chime(); }
      }
    } else if (pair.act === 'waltz' && pair.t <= 16) {
      facing(pair.cx, pair.cz, pair.ang + Math.max(0, pair.t - 1)*.7, .212);
      if (together()) other.t += dt;
    } else if (pair.t > (pair.act === 'waltz' ? 16 : pair.act === 'hug' ? 3.2 : pair.act === 'kiss' ? 4 : pair.act === 'dance' ? 10 : 1e9)) {
      const done = pair.done; stand(me); stand(other); pair = null; Sound.waltz(false); if (done) done();
    }
  }
  function cancelPair() { if (pair) { pair = null; stand(me); stand(other); Sound.waltz(false); } }

  function hearts(a) {
    for (let i = 0; i < 7; i++) setTimeout(() => {
      if (!raf) return;
      const p = project(a.x + (Math.random() - .5), 1.6 + Math.random()*.6, a.z); if (!p) return;
      const el = document.createElement('div'); el.className = 'float'; el.textContent = '♥'; el.style.transform = `translate(${p[0]}px,${p[1]}px)`;
      $('#tags').appendChild(el); setTimeout(() => el.remove(), 2000);
    }, i * 140);
  }

  // ---------- guided tour ----------
  function viewSpot(f, side) {
    const nx = Math.sin(f.a), nz = Math.cos(f.a), tx = Math.cos(f.a), tz = -Math.sin(f.a), d = 2.3;
    return { x: f.x + nx*d + tx*side, z: f.z + nz*d + tz*side };
  }
  function endTour() { if (!tour) return; tour = null; ride = null; shot = null; unlook(); $('#say').hidden = true; }
  function startTour() { cancelPair(); $('#say').hidden = true; tour = { i: -1 }; if (!other.online) pairAt((me.x + other.x)/2, (me.z + other.z)/2, me.a); nextStop(); }
  function nextStop() {
    if (!tour) return;
    tour.i++;
    if (tour.i >= frames.length) {
      endTour(); me.hold = other.hold = 0;
      return startPair('hug', () => { speak(other.online ? me : actors.host, words('love', { guest: room.partner.name }), 6); showSay(t('done'), t('dance'), () => startPair('dance')); });
    }
    const f = frames[tour.i], spot = viewSpot(f, 0);
    goal = null; look(f); log('stop', tour.i + 1);
    if (other.online) { const v = viewSpot(f, me.who === 'host' ? -.45 : .45); walkTo(me, v.x, v.z, () => { me.a = f.a + Math.PI; }); }
    else escort(spot.x, spot.z, f.a + Math.PI);
    showSay(f.caption || t('memory', { i: tour.i + 1, n: frames.length }), tour.i + 1 < frames.length ? t('next') : t('finish'), nextStop);
  }

  // ---------- movement ----------
  function collide(a) {
    a.x = Math.max(-W + .55, Math.min(W - .55, a.x)); a.z = Math.max(-D + .55, Math.min(D - .55, a.z));
  }
  // two bodies never pass through each other
  function separate() {
    const h = actors.host, g = actors.partner, tight = p => p === 'hug' || p === 'kiss' || p === 'waltz' || p === 'rest', close = tight(h.pose) || (pair && tight(pair.act));
    const min = close ? .4 : .6;
    let dx = g.x - h.x, dz = g.z - h.z, d = Math.hypot(dx, dz);
    if (d >= min) return;
    if (d < .001) { dx = 1; dz = 0; d = 1; }
    const push = min - Math.hypot(g.x - h.x, g.z - h.z), ux = dx/d, uz = dz/d;
    // when walking into each other, also slide sideways so they pass side by side
    const slide = h.path.length || g.path.length || Object.values(keys).some(Boolean) ? push*.8 : 0;
    const movers = other.online && !story ? [me] : [h, g];
    for (const a of movers) { const s = a === h ? -1 : 1, k = push / movers.length; a.x += s*(ux*k - uz*slide); a.z += s*(uz*k + ux*slide); }
  }
  function step(a, dt) {
    let vx = 0, vz = 0;
    if (a === me && !story) {
      const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), r = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
      if (f || r) {
        cancelPair(); endTour(); a.hold = 0; stand(a); a.path = []; goal = null;
        const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), n = Math.hypot(f, r);
        vx = (-s*f + c*r) / n; vz = (-c*f - s*r) / n;
      }
    }
    if (a.path.length) {
      const t = a.path[0], d = dist(a, t);
      if (d < .08) { a.path.shift(); if (!a.path.length && a.then) { const fn = a.then; a.then = null; fn(); } }
      else { const k = Math.min(1, d / (2.4*dt)); vx = (t.x - a.x)/d*k; vz = (t.z - a.z)/d*k; }
      // give up if stuck against something
      a.stuck = d > (a.lastD || 1e9) - .2*dt ? (a.stuck || 0) + dt : 0; a.lastD = d;
      if (a.stuck > 1) { a.path = []; a.stuck = 0; a.lastD = null; if (a.then) { const fn = a.then; a.then = null; a.x = t.x; a.z = t.z; fn(); } }
    } else a.lastD = null;
    if (a !== me && a.online && a.net && !story && !(pair && pair.act === 'waltz')) {
      const d = dist(a, a.net);
      if (d > .05) { const k = Math.min(1, dt*8); vx = (a.net.x - a.x)*k/(2.4*dt); vz = (a.net.z - a.z)*k/(2.4*dt); if (!['idle'].includes(a.pose)) stand(a); }
      else if (a.pose === 'idle') a.a = turn(a.a, a.net.a, dt*8);
    }
    const sp = Math.min(1, Math.hypot(vx, vz));
    if (sp > .02) {
      a.x += vx*2.4*dt; a.z += vz*2.4*dt; a.a = turn(a.a, Math.atan2(vx, vz), dt*12);
      if (scene === 'museum' && !(a === other && together())) collide(a);
      a.phase += dt*8.5*sp;
    }
    if (!story || scene === 'museum' || a.path.length || sp > .02) a.speed += (sp - a.speed) * Math.min(1, dt*10);
    a.t += dt;
    if (a.pose === 'wave' && a.t > 2) a.pose = 'idle';
  }

  // ---------- drawing ----------
  const part = (mesh, base, x, y, z, sx, sy, sz, color, opt) => E.draw(mesh, M.chain(base, M.T(x, y, z), M.S(sx, sy, sz)), color, opt);

  const drawActor = (a, now) => avatar(a, now, shadowTex);

  function box(x, y, z, sx, sy, sz, color, opt, ry = 0) { E.draw(E.box, M.chain(M.T(x, y, z), M.RY(ry), M.S(sx, sy, sz)), color, opt); }
  function plane(x, y, z, ry, w, h, color, opt) { E.draw(E.quad, M.chain(M.T(x, y, z), M.RY(ry), M.S(w, h, 1)), color, opt); }

  const tube = (x, y, z, r, len, color, r1 = 1, opt) => E.draw(E.tube(1, r1), M.chain(M.T(x, y + len, z), M.S(r, len, r)), color, opt);
  const orb = (x, y, z, r, color, opt) => E.draw(E.ball, M.chain(M.T(x, y, z), M.S(r, r, r)), color, opt);
  function column(x, z) {
    box(x, .12, z, .56, .24, .56, '#e8dcc0'); tube(x, .24, z, .24, .1, GOLD);
    tube(x, .34, z, .19, H - .84, '#f1e8d6', .88, { pbr: [0, .2, .5, .45] }); tube(x, H - .5, z, .25, .14, GOLD, .75);
    box(x, H - .3, z, .54, .12, .54, '#e8dcc0'); box(x, H - .21, z, .62, .06, .62, GOLD);
  }
  function chandelier(X, z, eye) {
    const y = 3.82;
    tube(X, y + .2, z, .018, H - y - .2, GOLD); orb(X, y + .2, z, .09, LIGHT); tube(X, y - .16, z, .05, .36, GOLD);
    orb(X, y - .2, z, .07, '#f5fbff', { flat: true });
    for (let i = 0; i < 8; i++) {
      const a = i*Math.PI/4, x = Math.sin(a)*.42, dz = Math.cos(a)*.42;
      E.draw(E.box, M.chain(M.T(X + x/2, y - .04, z + dz/2), M.RY(a), M.S(.025, .025, .42)), GOLD);
      orb(X + x, y - .02, z + dz, .05, GOLD); tube(X + x, y, z + dz, .018, .13, '#fff6e0'); orb(X + x, y + .17, z + dz, .035, '#ffd56b', { flat: true });
      orb(X + x*.75, y - .17, z + dz*.75, .028, '#eaf6ff', { flat: true });
    }
    plane(X, y, z, Math.atan2(eye[0] - X, eye[2] - z), 2, 1.5, '#ffffff', { tex: glowTex, blend: true, flat: true });
  }
  // gilded frame: four raised bars with a highlight and corner rosettes, flat against the wall
  function picture(f) {
    const base = M.chain(M.T(f.x, f.y, f.z), M.RY(f.a));
    const bar = (x, y, z, w, h, d, c) => E.draw(E.box, M.chain(base, M.T(x, y, z), M.S(w, h, d)), c);
    const b = .17, w = f.w, h = f.h;
    for (const s of [-1, 1]) {
      bar(0, s*(h + b)/2, .07, w + 2*b, b, .12, GOLD); bar(s*(w + b)/2, 0, .07, b, h, .12, GOLD);
      bar(0, s*(h/2 + b*.62), .14, w + b*1.2, .035, .03, LIGHT); bar(s*(w/2 + b*.62), 0, .14, .035, h + b*1.2, .03, LIGHT);
      bar(0, s*(h/2 + .015), .13, w + .04, .03, .03, '#5a3d14'); bar(s*(w/2 + .015), 0, .13, .03, h, .03, '#5a3d14');
      for (const q of [-1, 1]) E.draw(E.ball, M.chain(base, M.T(s*(w + b)/2, q*(h + b)/2, .13), M.S(.11, .11, .07)), LIGHT);
    }
    E.draw(E.ball, M.chain(base, M.T(0, h/2 + b + .02, .12), M.S(.24, .11, .08)), LIGHT);
    E.draw(E.quad, M.chain(base, M.T(0, 0, .08), M.S(w, h, 1)), '#ffffff', { tex: f.tex, flat: true });
  }
  // velvet rope on golden posts in front of a picture
  function rope(f) {
    const nx = Math.sin(f.a), nz = Math.cos(f.a), tx = Math.cos(f.a), tz = -Math.sin(f.a), half = f.w/2 + .1;
    const at = u => [f.x + nx*.75 + tx*u, f.z + nz*.75 + tz*u];
    for (const s of [-1, 1]) { const [x, z] = at(s*half); tube(x, 0, z, .13, .04, GOLD); tube(x, .04, z, .028, .72, GOLD); orb(x, .8, z, .055, LIGHT); }
    for (let i = 0; i < 10; i++) {
      const u = -half + (i + .5)*half/5, sag = .74 - .14*(1 - (u/half)**2), slope = .56*u/(half*half), [x, z] = at(u);
      E.draw(E.box, M.chain(M.T(x, sag, z), M.RY(f.a), M.RZ(Math.atan(slope)*.5), M.S(half/5 + .02, .05, .05)), '#9c1228');
    }
  }
  function drawRoom(eye) {
    const near = (x, z) => Math.hypot(eye[0] - x, eye[2] - z) < 1.6;
    // reflections first; the polished floor is then laid over them
    E.mirror = true;
    for (const a of [actors.host, actors.partner]) drawActor(a, performance.now());
    for (const z of [-8.3, -2.6, 2.6, 8.3]) for (const x of [-W + .2, W - .2]) if (!near(x, z)) column(x, z);
    for (const x of [-2.5, 2.5]) column(x, -D + .2);
    for (const f of frames) if ((eye[0] - f.x)*Math.sin(f.a) + (eye[2] - f.z)*Math.cos(f.a) > 0) picture(f);
    E.mirror = false;
    E.draw(E.quad, M.chain(M.RX(-Math.PI/2), M.S(W*2, D*2, 1)), '#ffffff', { tex: hall.floor, pbr: [0, .16, .22, .24], rug: [1.05, -D + 1.6], blend: true });
    // walls are single sided: skip the ones the camera is behind
    if (eye[0] > -W) plane(-W, H/2, 0, Math.PI/2, D*2, H, '#ffffff', { tex: hall.side, pbr: [0, .55, .2, .3] });
    if (eye[0] < W) plane(W, H/2, 0, -Math.PI/2, D*2, H, '#ffffff', { tex: hall.side, pbr: [0, .55, .2, .3] });
    if (eye[2] > -D) plane(0, H/2, -D, 0, W*2, H, '#ffffff', { tex: hall.end, pbr: [0, .55, .2, .3] });
    if (eye[2] < D) plane(0, H/2, D, Math.PI, W*2, H, '#ffffff', { tex: hall.end, pbr: [0, .55, .2, .3] });
    if (eye[1] < H) E.draw(E.quad, M.chain(M.T(0, H, 0), M.RX(Math.PI/2), M.S(W*2, D*2, 1)), '#ffffff', { tex: hall.ceil, pbr: [0, .7, .15, .3] });
    // columns stand between pictures; skip any that would come between the camera and the view
    for (const z of [-8.3, -2.6, 2.6, 8.3]) for (const x of [-W + .2, W - .2]) if (!near(x, z)) column(x, z);
    for (const x of [-2.5, 2.5]) if (!near(x, -D + .2)) column(x, -D + .2);
    for (const b of BENCHES) {
      box(b.x, .43, b.z, 1.9, .06, .56, GOLD, null, b.a); box(b.x, .5, b.z, 1.84, .09, .5, '#8e0f22', null, b.a);
      for (const s of [-.82, .82]) for (const q of [-.18, .18]) orbLeg(b.x + Math.cos(b.a)*s + Math.sin(b.a)*q, b.z - Math.sin(b.a)*s + Math.cos(b.a)*q);
    }
    plane(0, 4.02, -D + .04, 0, 3.1, .56, '#ffffff', { tex: plaqueTex, blend: true, flat: true });
    for (const f of frames) {
      const nx = Math.sin(f.a), nz = Math.cos(f.a);
      // only draw frames the camera can see the front of
      if ((eye[0] - f.x)*nx + (eye[2] - f.z)*nz <= 0) continue;
      picture(f); rope(f);
      plane(f.x + nx*.16, f.y + f.h/2 + .1, f.z + nz*.16, f.a, f.w + .8, 1.1, '#ffffff', { tex: glowTex, blend: true, flat: true });
    }
    // chandeliers would cross the picture while someone is looking at it
    if (!viewing) for (const x of [-4.2, 4.2]) for (const z of [-6, .5, 6]) if (!near(x, z) || eye[1] < 3) chandelier(x, z, eye);
  }
  function orbLeg(x, z) { tube(x, .05, z, .035, .36, GOLD, 1.4); orb(x, .05, z, .05, GOLD); }

  function drawGate() {
    const k = Math.min(1, Math.max(0, skyTime - 1)), s = Math.min(1, skyTime);
    const shade = (day, night) => '#' + [1, 3, 5].map(i => Math.round(parseInt(day.slice(i, i+2), 16)*(1-k) + parseInt(night.slice(i, i+2), 16)*k).toString(16).padStart(2, '0')).join('');
    // the palace: steps of cornice, columns, tall windows that light up at dusk, a gilded dome
    const stone = shade('#efe3d2', '#6a6488'), trim = shade('#fff6e6', '#8a82a6'), roof = shade('#6d4a5c', '#2c2440'), lit = shade(s > .5 ? '#ffd58a' : '#8fa3b8', '#ffcf7a');
    box(0, 3, -17, 14, 6, 1.6, stone); box(0, 6.08, -17, 14.5, .26, 2, trim); box(0, 6.4, -17, 14, .4, 1.6, roof);
    box(0, 3.5, -16.6, 5, 7, 1.6, stone); box(0, 7.1, -16.6, 5.5, .28, 2, trim);
    for (let i = 0; i < 6; i++) box(0, 7.32 + i*.17, -16.5, 5.2 - i*.86, .18, 1.5, i % 2 ? stone : trim);
    E.draw(E.ball, M.chain(M.T(0, 8, -17.6), M.S(1.5, 1.7, 1.5)), shade('#d9b255', '#8a7440')); E.draw(E.ball, M.chain(M.T(0, 9.85, -17.6), M.S(.14, .3, .14)), '#ffe2a8', { flat: true });
    for (const cx of [-6.7, -4.9, -3.1, 3.1, 4.9, 6.7]) { box(cx, 3, -16.1, .3, 5.8, .24, trim); box(cx, 5.85, -16.08, .46, .2, .34, trim); }
    for (const cx of [-5.8, -4, 4, 5.8]) { box(cx, 4.75, -16.16, .86, 1.5, .08, trim); box(cx, 4.75, -16.1, .66, 1.3, .08, lit, { flat: true }); box(cx, 4.75, -16.05, .05, 1.3, .05, trim); box(cx, 4.85, -16.05, .66, .05, .05, trim); }
    for (const cx of [-1.5, 0, 1.5]) { box(cx, 5.7, -15.78, .9, 1.7, .08, trim); box(cx, 5.7, -15.72, .7, 1.5, .08, lit, { flat: true }); box(cx, 5.7, -15.67, .05, 1.5, .05, trim); }
    const wall = shade('#e6ded3', '#5a5476'), post = shade('#efe8de', '#7a7396');
    for (const side of [-1, 1]) {
      box(side*1.75, 1.3, -12, .55, 2.6, .55, post); box(side*1.75, 2.66, -12, .7, .14, .7, trim);
      E.draw(E.ball, M.chain(M.T(side*1.75, 2.9, -12), M.S(.17, .17, .17)), '#ffe2a8', { flat: true });
      // museum wall behind the gate
      box(side*4.6, 1.45, -12.4, 5.2, 2.9, .4, wall); box(side*4.6, 2.98, -12.4, 5.4, .16, .55, trim);
      for (let i = 0; i < 3; i++) { box(side*(2.9 + i*1.7), 1.45, -12.17, 1.3, 1.9, .06, trim); box(side*(2.9 + i*1.7), 1.45, -12.13, 1.14, 1.74, .06, wall); }
      box(side*7.2, 1.6, -12.4, .5, 3.2, .6, post); E.draw(E.ball, M.chain(M.T(side*7.2, 3.42, -12.4), M.S(.22, .22, .22)), trim);
      // swinging door with bars
      const hinge = M.chain(M.T(side*1.47, 0, -12), M.RY(side*gate*1.75));
      const bar = (x, y, w, h) => E.draw(E.box, M.chain(hinge, M.T(-side*x, y, 0), M.S(w, h, .06)), '#3a2c33');
      for (let i = 0; i < 6; i++) bar(.08 + i*.25, 1.15, .045, 2.2);
      bar(.72, .2, 1.44, .09); bar(.72, 1.2, 1.44, .07); bar(.72, 2.25, 1.44, .09);
    }
    for (let i = 0; i <= 20; i++) { const a = Math.PI*i/20; E.draw(E.ball, M.chain(M.T(Math.cos(a)*1.75, 2.45 + Math.sin(a)*1.15, -12), M.S(.13, .13, .13)), '#35552a'); }
    box(0, 3.95, -12.3, 3.4, .75, .12, '#2a1f28', { flat: true });
    plane(0, 3.95, -12.22, 0, 3.3, .69, '#ffffff', { tex: signTex, blend: true, flat: true });
    box(0, 1.5, -13.2, 3.4, 3, .2, gate > .05 ? '#fff0d4' : '#e6ded3', { flat: true });
  }

  // ---------- camera and picking ----------
  let view = { eye: [0, 3, 14], f: [0, 0, -1], r: [1, 0, 0], u: [0, 1, 0], tan: .5, asp: 1, vp: M.id() };
  function camera(dt) {
    const tall = $('#c').clientHeight > $('#c').clientWidth;
    if (cam.follow !== undefined && me.path.length) cam.yaw = turn(cam.yaw, cam.follow, dt*2);
    if (cam.follow !== undefined && tour && !me.path.length) { cam.yaw = turn(cam.yaw, cam.follow, dt*2); }
    const both = dist(me, other) < 4;
    const tx = both ? (me.x + other.x)/2 : me.x, tz = both ? (me.z + other.z)/2 : me.z, ty = 1.35;
    const k = Math.min(1, dt*6);
    cam.tx = cam.tx === undefined ? tx : cam.tx + (tx - cam.tx)*k; cam.tz = cam.tz === undefined ? tz : cam.tz + (tz - cam.tz)*k;
    const d = cam.d * (tall ? 1.12 : 1), cp = Math.cos(cam.pitch), back = [Math.sin(cam.yaw)*cp, Math.sin(cam.pitch), Math.cos(cam.yaw)*cp];
    const eye = [cam.tx + back[0]*d, ty + back[1]*d, cam.tz + back[2]*d];
    eye[0] = Math.max(-W + .2, Math.min(W - .2, eye[0])); eye[2] = Math.max(-D + .2, Math.min(D - .2, eye[2])); eye[1] = Math.min(H - .15, eye[1]);
    lookAt(eye, [cam.tx, ty, cam.tz], tall);
  }
  // scripted camera for the story: glide toward the wanted shot; dragging orbits it
  let glide = null;
  function cinematic(dt) {
    const s = shot(), tall = $('#c').clientHeight > $('#c').clientWidth;
    const dx = s.eye[0] - s.at[0], dz = s.eye[2] - s.at[2], c = Math.cos(orbit), n = Math.sin(orbit), far = tall ? 1.12 : 1;
    const eye = [s.at[0] + (dx*c + dz*n)*far, s.eye[1], s.at[2] + (dz*c - dx*n)*far];
    if (scene === 'museum') { eye[0] = Math.max(-W + .2, Math.min(W - .2, eye[0])); eye[2] = Math.max(-D + .2, Math.min(D - .2, eye[2])); }
    const k = Math.min(1, dt*2.5);
    if (!glide || shot.snap) { glide = { eye, at: s.at.slice() }; if (shot.snap) shot.snap = false; }
    for (let i = 0; i < 3; i++) { glide.eye[i] += (eye[i] - glide.eye[i])*k; glide.at[i] += (s.at[i] - glide.at[i])*k; }
    lookAt(glide.eye.slice(), glide.at, tall);
  }
  function lookAt(eye, at, tall) {
    const norm = v => { const n = Math.hypot(...v); return v.map(x => x/n); };
    const fw = norm([at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]]), r = norm([-fw[2], 0, fw[0]]);
    const u = [r[1]*fw[2] - r[2]*fw[1], r[2]*fw[0] - r[0]*fw[2], r[0]*fw[1] - r[1]*fw[0]];
    const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
    const V = [r[0],u[0],-fw[0],0, r[1],u[1],-fw[1],0, r[2],u[2],-fw[2],0, -dot(r,eye), -dot(u,eye), dot(fw,eye), 1];
    const asp = $('#c').clientWidth / $('#c').clientHeight, fov = tall ? 1.1 : .85;
    view = { eye, f: fw, r, u, asp, tan: Math.tan(fov/2), vp: M.mul(M.persp(fov, asp, .1, 240), V) };
  }
  function project(x, y, z) {
    const m = view.vp, w = m[3]*x + m[7]*y + m[11]*z + m[15];
    if (w < .1) return null;
    return [((m[0]*x + m[4]*y + m[8]*z + m[12])/w*.5 + .5)*$('#c').clientWidth, (.5 - (m[1]*x + m[5]*y + m[9]*z + m[13])/w*.5)*$('#c').clientHeight];
  }
  function pick(px, py) {
    const c = $('#c'), nx = (px/c.clientWidth*2 - 1)*view.tan*view.asp, ny = (1 - py/c.clientHeight*2)*view.tan;
    const d = [0, 1, 2].map(i => view.f[i] + view.r[i]*nx + view.u[i]*ny), o = view.eye;
    let best = null, bt = 1e9;
    for (const f of frames) {
      const n = [Math.sin(f.a), 0, Math.cos(f.a)], den = d[0]*n[0] + d[2]*n[2];
      if (den >= 0) continue;
      const t = ((f.x - o[0])*n[0] + (f.z - o[2])*n[2]) / den, hx = o[0] + d[0]*t - f.x, hy = o[1] + d[1]*t - f.y, hz = o[2] + d[2]*t - f.z;
      if (t > 0 && t < bt && Math.abs(hy) < f.h/2 && Math.abs(hx*Math.cos(f.a) - hz*Math.sin(f.a)) < f.w/2) { best = f; bt = t; }
    }
    if (best) return { frame: best };
    if (d[1] < -.02) { const t = -o[1]/d[1]; return { floor: { x: o[0] + d[0]*t, z: o[2] + d[2]*t } }; }
    return null;
  }

  function hook() {
    const c = $('#c'), pts = new Map();
    c.addEventListener('pointerdown', () => pts_down = true); addEventListener('pointerup', () => pts_down = false); addEventListener('pointercancel', () => pts_down = false);
    let moved = 0, pinch = 0;
    c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; pinch = 0; });
    c.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
      moved += Math.abs(dx) + Math.abs(dy);
      if (pts.size === 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a[0]-b[0], a[1]-b[1]);
        if (pinch) cam.d = Math.max(2.8, Math.min(8, cam.d * pinch / d)); pinch = d; moved = 99;
      } else if (shot && story) { orbit -= dx*.006; } else { cam.yaw -= dx*.006; cam.pitch = Math.max(.05, Math.min(.75, cam.pitch + dy*.004)); if (moved > 8) cam.follow = undefined; }
    });
    const up = e => {
      if (!pts.delete(e.pointerId) || moved > 8 || e.type === 'pointercancel' || !$('#load').hidden || story) return;
      const hit = pick(e.clientX, e.clientY); if (!hit) return;
      if (hit.frame) { log('zoom', frames.indexOf(hit.frame) + 1); $('#zoom img').src = hit.frame.url; $('#zoom p').textContent = hit.frame.caption; $('#zoom').hidden = false; }
      else { cancelPair(); endTour(); me.hold = 0; walkTo(me, hit.floor.x, hit.floor.z); goal = hit.floor; }
    };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', e => { cam.d = Math.max(2.8, Math.min(8, cam.d + e.deltaY*.004)); e.preventDefault(); }, { passive: false });
    addEventListener('keydown', e => { if (!$('#museum').hidden) keys[e.code] = true; });
    addEventListener('keyup', e => keys[e.code] = false);
    addEventListener('blur', () => keys = {});
    $('#zoom').onclick = () => $('#zoom').hidden = true;
    $('#sound').onclick = () => Sound.toggle();
    $('#skip').onclick = freeRoam; $('#stay').onclick = freeRoam; $('#again').onclick = () => playStory();
    document.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
      const act = b.dataset.act;
      if (act === 'tour') return startTour();
      post({ type: 'act', act }); startPair(act);
    });
    document.querySelectorAll('#her [data-her]').forEach(b => b.onclick = () => her(b.dataset.her));
    document.querySelectorAll('#phrases [data-say]').forEach(b => b.onclick = () => tell(b.dataset.say));
    $('#say-open').onclick = () => $('#phrases').hidden = !$('#phrases').hidden;
    // every button she presses goes in the visit history
    $('#museum').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.act) log('act', b.dataset.act);
      else if (['next', 'skip', 'again', 'stay', 'sound', 'back'].includes(b.id)) log(b.id);
    }, true);
    document.addEventListener('visibilitychange', () => { if (!$('#museum').hidden) log(document.hidden ? 'leave' : 'return'); });
  }

  // colour grading: golden warmth by day, rose at dusk, silver blue at night, candlelight indoors
  function grade() {
    if (scene !== 'garden') return { shade: [.98, .97, 1.0], shine: [1.02, 1.0, .97], sat: 1.02, bloom: .28 };
    const s = Math.min(1, skyTime), k = Math.min(1, Math.max(0, skyTime - 1)), mix = (a, b, c) => a.map((v, i) => (v + (b[i] - v)*s)*(1 - k) + c[i]*k);
    return { shade: mix([.98, .97, 1.03], [1.0, .93, 1.05], [.92, .97, 1.13]), shine: mix([1.05, 1.0, .93], [1.07, .98, .93], [1.02, 1.0, 1.0]), sat: mix([1.0], [.95], [1.0])[0], bloom: mix([.35], [.42], [.8])[0] };
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const real = (now - last)/1000, dt = Math.min(.05, Math.max(.001, real)); last = now;
    if (!inter && !paused()) clock += dt;
    $('#basket').hidden = !actors.partner.carry;
    $('#petals').hidden = scene !== 'garden';
    if (!paused()) fw.update(dt);
    if (inter) updateInterlude(dt);
    else if (!paused()) {
      for (const w of waits.slice()) if (waits.includes(w) && w.id === story && w.test(dt)) { waits.splice(waits.indexOf(w), 1); w.ok(); }
      if (ride) ride(dt);
      updatePair(dt); step(me, dt); step(other, dt); if (!ride) separate(); sync(now);
    }
    orbit *= pts_down ? 1 : .985;
    if (shot) cinematic(dt); else { glide = null; camera(dt); }
    const [pw, ph] = film.size(real, scene);
    if (scene === 'garden') {
      const flash = lanterns.length ? [.2, .11, .03] : fw.light, dk = Math.min(1, skyTime), nt = Math.min(1, Math.max(0, skyTime - 1));
      const blend = (a, b, c) => a.map((v, i) => (v + (b[i] - v)*dk)*(1 - nt) + c[i]*nt);
      G.prepare(view, skyTime, now/1000, flash, pw, ph); film.start(pw, ph);
      G.sky(view, skyTime); G.land(view, skyTime, now/1000 % 3600, flash.map(v => v*.6));
      E.begin(view.vp, null, 1 - .3*nt);
      E.light({ eye: view.eye, sun: [-.5, .55, .67], sunCol: blend([.62, .5, .34], [.5, .3, .22], [.22, .26, .42]), sky: blend([.5, .46, .52], [.4, .33, .42], [.55, .55, .72]), ground: blend([.3, .26, .19], [.28, .18, .18], [.3, .28, .36]), glow: flash.map(v => v*nt*.5) });
      drawGate(); drawActor(actors.host, now); drawActor(actors.partner, now);
      const lights = drawLanterns(paused() ? 0 : dt);
      // fireworks and lanterns light up the flowers
      G.plants(view, skyTime, clock, dt, flash);
      // warm light in the palace windows after dark
      const w = Math.min(1, Math.max(0, skyTime - .6)/1.4)*.3;
      if (w) for (const [wx, wy, wz] of [[-5.8, 4.75, -15.9], [-4, 4.75, -15.9], [4, 4.75, -15.9], [5.8, 4.75, -15.9], [-1.5, 5.7, -15.5], [0, 5.7, -15.5], [1.5, 5.7, -15.5]]) lights.push([wx, wy, wz, w, w*.66, w*.25, 2.4]);
      G.glows(view, lights);
    } else {
      film.start(pw, ph);
      E.begin(view.vp, theme.ceil, theme.dim);
      E.light({ eye: view.eye, sun: [.25, .85, .45], sunCol: [.3, .26, .2], sky: [.74, .7, .63], ground: [.6, .54, .48], hall: 1 });
      drawRoom(view.eye);
      drawActor(actors.host, now); drawActor(actors.partner, now);
    }
    film.finish(view, grade(), dt, now/1000);
    for (const a of Object.values(actors)) {
      const hi = a.pose === 'sit' ? 1.72 : 2.14, p = project(a.x, hi, a.z);
      const place = (el, up) => { el.style.display = p ? '' : 'none'; if (p) el.style.transform = `translate(${p[0]}px,${p[1] - up}px) translate(-50%,-100%)`; };
      place(a.el, 0);
      // two name tags close together stand one above the other
      const h = actors.host;
      if (a !== h && p) { const q = project(h.x, h.pose === 'sit' ? 1.72 : 2.14, h.z); if (q && Math.abs(q[0] - p[0]) < 62 && Math.abs(q[1] - p[1]) < 30) place(a.el, 30); }
      if (a.bubble) { place(a.bubble, 62 + (a.who === 'partner' ? 34 : 0)); a.sayT -= dt; if (a.sayT <= 0) { a.bubble.remove(); a.bubble = null; } }
    }
  }

  // soft generated music, no audio files
  const Sound = (() => {
    let ac, timer, on = false, n = 0, three = false, song = null;
    const notes = [[261.6, 329.6, 392, 493.9], [220, 261.6, 329.6, 392], [174.6, 220, 261.6, 329.6], [196, 246.9, 293.7, 392]];
    function tone(f, when, len, vol) {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol, when + .03); g.gain.exponentialRampToValueAtTime(.001, when + len);
      o.connect(g).connect(ac.destination); o.start(when); o.stop(when + len);
    }
    // a gentle three-beat tune for the couple dance
    const beat = () => {
      const chord = notes[(n / 6 | 0) % 4], i = n % 3;
      if (!i) tone(chord[0]/2, ac.currentTime, 1.4, .09); else { tone(chord[1], ac.currentTime, .45, .03); tone(chord[2], ac.currentTime, .45, .03); }
      tone(chord[[3, 2, 1, 2, 3, 1][n % 6]] * 2, ac.currentTime, .9, .04); n++;
    };
    const tick = () => { const chord = notes[(n >> 3) % 4]; tone(chord[[0,1,2,3,2,1,2,1][n % 8]] * 2, ac.currentTime, 1.6, .045); if (n % 8 === 0) tone(chord[0]/2, ac.currentTime, 4, .06); n++; };
    // the host's own song loops; if it cannot play, the built-in tune takes over
    const tune = () => { clearInterval(timer); three = false; timer = setInterval(tick, 480); };
    const play = () => song.play().catch(e => { if (e.name === 'NotAllowedError') { on = false; api.label(); } });
    document.addEventListener('visibilitychange', () => { if (on && song) document.hidden ? song.pause() : play(); });
    const api = {
      use(url) {
        if (song) song.pause();
        song = url ? new Audio(url) : null;
        if (!song) return;
        song.loop = true; song.preload = 'auto';
        song.onerror = () => { song = null; if (on) tune(); };
      },
      start() { if (on) return; try { ac = ac || new AudioContext(); ac.resume(); } catch { return; } on = true; if (song) play(); else tune(); api.label(); },
      stop() { on = false; three = false; clearInterval(timer); if (song) song.pause(); api.label(); },
      waltz(yes) { if (!on || song || three === yes) return; three = yes; n = 0; clearInterval(timer); timer = setInterval(yes ? beat : tick, yes ? 385 : 480); },
      label() { $('#sound').textContent = t(on ? 'musicOn' : 'musicOff'); },
      toggle() { on ? api.stop() : api.start(); },
      // a soft far-away boom and crackle
      boom() {
        if (!on) return;
        const len = 1.1, buf = ac.createBuffer(1, ac.sampleRate*len, ac.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) { const s = i/ac.sampleRate; d[i] = (Math.random()*2 - 1)*Math.exp(-s*5) + (Math.random() < .002 ? (1 - s/len)*.8 : 0); }
        const src = ac.createBufferSource(), low = ac.createBiquadFilter(), vol = ac.createGain();
        src.buffer = buf; low.type = 'lowpass'; low.frequency.value = 1100; vol.gain.value = song ? .07 : .16;
        src.connect(low).connect(vol).connect(ac.destination); src.start();
      },
      chime() { if (on) [523, 659, 784, 1047].forEach((f, i) => tone(f, ac.currentTime + i*.12, 1.4, .06)); }
    };
    return api;
  })();

  return { open, close };
})();
