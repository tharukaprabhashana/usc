const { ObjectId } = require('mongodb');

function inferType(value) {
  if (value === null || value === undefined) return 'null';
  if (Array.isArray(value)) return 'array';
  if (value instanceof Date) return 'date';
  if (ObjectId.isValid(value) && typeof value === 'object' && value?._bsontype === 'ObjectID') return 'objectId';
  switch (typeof value) {
    case 'string': return 'string';
    case 'number': return 'number';
    case 'boolean': return 'boolean';
    case 'object': return 'object';
    default: return typeof value;
  }
}

async function sampleCollectionSchema(col, sampleSize = 50) {
  const cursor = col.aggregate([{ $sample: { size: sampleSize } }]);
  const fields = {};
  for await (const doc of cursor) {
    for (const [k, v] of Object.entries(doc)) {
      const t = inferType(v);
      fields[k] = fields[k] || new Set();
      fields[k].add(t);
    }
  }
  const simplified = {};
  for (const [k, set] of Object.entries(fields)) {
    simplified[k] = Array.from(set);
  }
  return simplified;
}

async function buildSchemaMap(db, allowed) {
  const map = {};
  for (const name of allowed) {
    const col = db.collection(name);
    try {
      map[name] = await sampleCollectionSchema(col, 50);
    } catch (e) {
      map[name] = { _error: 'sampling_failed' };
    }
  }
  return map;
}

module.exports = { buildSchemaMap };
