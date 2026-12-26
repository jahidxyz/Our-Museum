// Where museums are kept: MongoDB when MONGO_URL is set (Railway), plain files otherwise (local testing).
const fs = require('fs'), path = require('path');

async function mongoStore(url) {
  const { MongoClient } = require('mongodb');
  const client = new MongoClient(url);
  await client.connect();
  const db = client.db(process.env.MONGO_DB || 'our_museum');
  const rooms = db.collection('rooms'), photos = db.collection('photos');
  return {
    name: 'MongoDB',
    // photos first, so a room never appears without its pictures
    async save(room, bufs) {
      await photos.insertMany(bufs.map((data, i) => ({ _id: `${room.id}:${i}`, data })));
      await rooms.insertOne({ _id: room.id, ...room });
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
  return {
    name: 'files in ' + dir,
    async save(room, bufs) {
      fs.mkdirSync(path.join(dir, room.id), { recursive: true });
      bufs.forEach((buf, i) => fs.writeFileSync(path.join(dir, room.id, i + '.jpg'), buf));
      fs.writeFileSync(path.join(dir, room.id, 'room.json'), JSON.stringify(room));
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
