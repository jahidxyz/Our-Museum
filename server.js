// Our Museum server: rooms with photos, live presence, and the site itself.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const PORT = process.env.PORT || 3000;
const openStore = require('./store');
// the site on Cloudflare calls this server from another address; no cookies are used
const ORIGIN = process.env.ALLOWED_ORIGIN || '*';
let store;
const PUB = path.join(__dirname, 'public');
const MAX_BODY = 14 * 1024 * 1024, MAX_PHOTOS = 12;

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };
const live = new Map();      // roomId -> Set of {res, who}
const hits = new Map();      // ip -> timestamps (simple create limit)

const send = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(obj)); };
const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const person = p => ({ name: clean(p && p.name, 20), title: clean(p && p.title, 24), gender: p && p.gender === 'female' ? 'female' : 'male', color: /^#[0-9a-f]{6}$/i.test(p && p.color) ? p.color : '#1f4f4a' });

function readBody(req, limit) {
  return new Promise((ok, no) => {
    let size = 0; const parts = [];
    req.on('data', c => { size += c.length; if (size > limit) { no(new Error('too large')); req.destroy(); } else parts.push(c); });
    req.on('end', () => { try { ok(JSON.parse(Buffer.concat(parts).toString() || '{}')); } catch (e) { no(e); } });
    req.on('error', no);
  });
}

async function createRoom(req, res) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',').pop().trim();
  const now = Date.now(), recent = (hits.get(ip) || []).filter(t => now - t < 3600e3);
  if (recent.length >= 20) return send(res, 429, { error: 'Too many rooms from this network. Try again in an hour.' });
  const b = await readBody(req, MAX_BODY);
  const photos = Array.isArray(b.photos) ? b.photos.slice(0, MAX_PHOTOS) : [];
  if (!photos.length) return send(res, 400, { error: 'Add at least one photo.' });
  const bufs = photos.map(p => {
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(p && p.data || '');
    const buf = m && Buffer.from(m[1], 'base64');
    return buf && buf[0] === 0xff && buf[1] === 0xd8 ? buf : null;
  });
  if (bufs.some(x => !x)) return send(res, 400, { error: 'One of the photos could not be read.' });
  const id = crypto.randomBytes(9).toString('base64url'), key = crypto.randomBytes(9).toString('base64url');
  const room = {
    id, key, created: now, title: clean(b.title, 40), message: clean(b.message, 160),
    theme: ['ruby', 'emerald', 'sapphire', 'ivory'].includes(b.theme) ? b.theme : 'ruby',
    lang: b.lang === 'ru' ? 'ru' : 'en',
    host: person(b.host), partner: person(b.partner),
    captions: photos.map(p => clean(p.caption, 60))
  };
  try { await store.save(room, bufs); }
  catch (e) { console.error('save failed:', e.message); return send(res, 500, { error: 'Could not save. Try again.' }); }
  recent.push(now); hits.set(ip, recent);
  send(res, 201, { id, key });
}

function broadcast(id, from, data) {
  for (const c of live.get(id) || []) if (c.who !== from) c.res.write(`data: ${JSON.stringify(data)}\n\n`);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    res.setHeader('x-content-type-options', 'nosniff');
    res.setHeader('referrer-policy', 'no-referrer');
    if (url.pathname.startsWith('/api/')) {
      res.setHeader('access-control-allow-origin', ORIGIN);
      if (req.method === 'OPTIONS') {
        res.writeHead(204, { 'access-control-allow-methods': 'GET,POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' });
        return res.end();
      }
    }
    if (url.pathname === '/api/rooms' && req.method === 'POST') return await createRoom(req, res);

    const m = /^\/api\/rooms\/([\w-]{12})(?:\/(photo|live)(?:\/(\d{1,2}))?)?$/.exec(url.pathname);
    if (m) {
      const [, id, kind, n] = m, room = await store.room(id);
      if (!room) return send(res, 404, { error: 'This museum was not found.' });
      if (!kind) {
        const { key, ...pub } = room;
        return send(res, 200, { ...pub, photos: room.captions.map((c, i) => ({ url: `/api/rooms/${id}/photo/${i}`, caption: c })) });
      }
      if (kind === 'photo') {
        const jpg = await store.photo(id, Number(n));
        if (!jpg) return send(res, 404, { error: 'No photo' });
        res.writeHead(200, { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable' });
        return res.end(jpg);
      }
      // live presence: the host proves who they are with the private key
      const who = url.searchParams.get('key') === room.key ? 'host' : 'partner';
      if (req.method === 'GET') {
        const set = live.get(id) || new Set(); live.set(id, set);
        if (set.size >= 10) return send(res, 429, { error: 'Room is full' });
        res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', 'x-accel-buffering': 'no' });
        res.write(':ok\n\n');
        const client = { res, who }; set.add(client);
        broadcast(id, who, { type: 'join', who });
        for (const c of set) if (c.who !== who) res.write(`data: ${JSON.stringify({ type: 'join', who: c.who })}\n\n`);
        const beat = setInterval(() => res.write(':\n\n'), 20000);
        req.on('close', () => {
          clearInterval(beat); set.delete(client);
          if (![...set].some(c => c.who === who)) broadcast(id, who, { type: 'leave', who });
          if (!set.size) live.delete(id);
        });
        return;
      }
      if (req.method === 'POST') {
        const b = await readBody(req, 600);
        const num = v => Number.isFinite(v) ? Math.max(-20, Math.min(20, v)) : 0;
        if (b.type === 'act' && ['hug', 'kiss', 'dance', 'sit', 'wave', 'heart'].includes(b.act)) broadcast(id, who, { type: 'act', who, act: b.act });
        else if (b.type === 'pos') broadcast(id, who, { type: 'pos', who, x: num(b.x), z: num(b.z), a: num(b.a) });
        res.writeHead(204); return res.end();
      }
    }

    let file = url.pathname === '/' || url.pathname.startsWith('/m/') ? '/index.html' : url.pathname;
    const full = path.join(PUB, path.normalize(file));
    if (req.method === 'GET' && full.startsWith(PUB + path.sep) && fs.existsSync(full) && fs.statSync(full).isFile()) {
      res.writeHead(200, { 'content-type': TYPES[path.extname(full)] || 'application/octet-stream', 'cache-control': 'no-cache' });
      return fs.createReadStream(full).pipe(res);
    }
    res.writeHead(404); res.end('Not found');
  } catch (e) {
    if (!res.headersSent) send(res, 400, { error: 'Bad request' }); else res.end();
  }
});
openStore().then(s => {
  store = s;
  server.listen(PORT, () => console.log(`Our Museum on :${PORT}, saving to ${s.name}`));
}).catch(e => { console.error('Cannot start:', e.message); process.exit(1); });
