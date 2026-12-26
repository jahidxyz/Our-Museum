// Where museums are kept: MongoDB when MONGO_URL is set (Railway), plain files otherwise (local testing).
const fs = require('fs'), path = require('path');

async function mongoStore(url) {
  const { MongoClient } = require('mongodb');
  const client = new MongoClient(url);
  await client.connect();
  const db = client.db(process.env.MONGO_DB || 'our_museum');
  const rooms = db.collection('rooms'), photos = db.collection('photos'), visits = db.collection('visits');
  return {
    name: 'MongoDB',
    // photos first, so a room never appears without its pictures
    async save(room, added) {
      await photos.insertMany(added.map(([n, data]) => ({ _id: `${room.id}:${n}`, data })));
      await rooms.insertOne({ _id: room.id, ...room });
    },
    // new photos, then the room, and only then drop what is no longer used
    async update(room, added, removed) {
      if (added.length) await photos.insertMany(added.map(([n, data]) => ({ _id: `${room.id}:${n}`, data })));
      await rooms.replaceOne({ _id: room.id }, { _id: room.id, ...room });
      if (removed.length) await photos.deleteMany({ _id: { $in: removed.map(n => `${room.id}:${n}`) } });
    },
    async log(id, visit, ev) {
      await visits.updateOne({ _id: `${id}:${visit}` }, { $setOnInsert: { room: id, at: ev.t }, $push: { events: { $each: [ev], $slice: -400 } } }, { upsert: true });
    },
    async visits(id) {
      const docs = await visits.find({ room: id }).sort({ at: -1 }).limit(60).toArray();
      return docs.map(d => ({ at: d.at, events: d.events }));
    },
    async room(id) {
      const doc = await rooms.findOne({ _id: id });
      if (!doc) return null;
      const { _id, ...room } = doc;
      return room;
    },
    async photo(id, i) {
      const doc = await photos.findOne({ _id: `${id}:${i}` });
      return doc ? (Buffer.isBuffer(doc.data) ? doc.data : Buffer.from(doc.data.buffer)) : null;
    }
  };
}

function fileStore(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const read = file => { try { return fs.readFileSync(file); } catch { return null; } };
  const write = (room, added) => {
    fs.mkdirSync(path.join(dir, room.id), { recursive: true });
    for (const [n, buf] of added) fs.writeFileSync(path.join(dir, room.id, n + '.jpg'), buf);
    fs.writeFileSync(path.join(dir, room.id, 'room.json'), JSON.stringify(room));
  };
  return {
    name: 'files in ' + dir,
    async save(room, added) { write(room, added); },
    async update(room, added, removed) {
      write(room, added);
      for (const n of removed) try { fs.unlinkSync(path.join(dir, room.id, n + '.jpg')); } catch {}
    },
    async log(id, visit, ev) { fs.appendFileSync(path.join(dir, id, 'visits.jsonl'), JSON.stringify({ visit, ...ev }) + '\n'); },
    async visits(id) {
      const all = new Map();
      for (const line of String(read(path.join(dir, id, 'visits.jsonl')) || '').split('\n').filter(Boolean)) {
        const { visit, ...ev } = JSON.parse(line);
        if (!all.has(visit)) all.set(visit, { at: ev.t, events: [] });
        all.get(visit).events.push(ev);
      }
      return [...all.values()].reverse().slice(0, 60);
    },
    async room(id) { const b = read(path.join(dir, id, 'room.json')); return b && JSON.parse(b); },
    async photo(id, i) { return read(path.join(dir, id, i + '.jpg')); }
  };
}

module.exports = async () => {
  // ignore spaces, quotes or backticks pasted around the value
  const url = (process.env.MONGO_URL || process.env.MONGODB_URL || '').replace(/^[\s"'`]+|[\s"'`]+$/g, '');
  if (url && !/^mongodb(\+srv)?:\/\//.test(url)) throw new Error('MONGO_URL is wrong: it must be the reference ${{MongoDB.MONGO_URL}} (or an address starting with mongodb://).');
  if (url) return mongoStore(url);
  // on Railway, files would be wiped at every deploy: refuse to start without the database
  if (process.env.RAILWAY_ENVIRONMENT) throw new Error('Set MONGO_URL on this Railway service.');
  return fileStore(process.env.DATA_DIR || path.join(__dirname, 'data'));
};
