const { z } = require('zod');

const allowedOps = new Set(['$gte', '$lte', '$eq', '$in', '$nin', '$and', '$or', '$regex', '$ne']);
const disallowedOps = ['$where', '$accumulator', '$function', '$out', '$merge', '$lookup'];
const allowedStages = new Set(['$match', '$project', '$sort', '$limit', '$unwind', '$addFields', '$count']);

function scanForDisallowed(obj) {
  const keys = Object.keys(obj || {});
  for (const k of keys) {
    if (disallowedOps.includes(k)) return k;
    if (k.startsWith('$') && !allowedOps.has(k)) return k;
    if (typeof obj[k] === 'object') {
      const bad = scanForDisallowed(obj[k]);
      if (bad) return bad;
    }
  }
  return null;
}

function validateQuerySpec(spec, allowedCollections) {
  // Canonicalize collection name against allowlist (case-insensitive, singular/plural)
  const canonicalMap = new Map(); // synonym(lowercase) -> canonical
  for (const name of allowedCollections) {
    const lc = name.toLowerCase();
    canonicalMap.set(lc, name);
    // naive singulars
    if (lc.endsWith('es')) canonicalMap.set(lc.slice(0, -2), name); // classes -> class
    if (lc.endsWith('s')) canonicalMap.set(lc.slice(0, -1), name);   // students -> student
  }

  // Domain synonyms mapped to allowed collections if present
  const allowedSetLc = new Set(allowedCollections.map(c => c.toLowerCase()));
  const synonyms = {
    students: ['student', 'pupil', 'pupils', 'learner', 'learners'],
    classes: ['class', 'grade', 'grades', 'classroom', 'section', 'sections'],
    subjects: ['subject', 'course', 'courses'],
    teachers: ['teacher', 'staff', 'instructor', 'instructors', 'faculty'],
    marks: ['mark', 'marks', 'score', 'scores', 'results', 'gradebook'],
    users: ['user', 'account', 'accounts']
  };
  for (const [canonical, words] of Object.entries(synonyms)) {
    if (allowedSetLc.has(canonical)) {
      for (const w of words) canonicalMap.set(w, allowedCollections.find(c => c.toLowerCase() === canonical));
    }
  }
  const specColLc = String(spec.collection || '').trim().toLowerCase();
  if (canonicalMap.has(specColLc)) {
    spec.collection = canonicalMap.get(specColLc);
  }

  // Final case-insensitive allow-check
  if (!allowedSetLc.has(String(spec.collection || '').toLowerCase())) {
    throw new Error(`Collection not allowed: ${spec.collection}`);
  }
  const limitCap = parseInt(process.env.MAX_RESULT_LIMIT || '200');
  if (spec.limit > limitCap) spec.limit = limitCap;

  if (spec.operation === 'aggregate') {
    if (!Array.isArray(spec.pipeline)) throw new Error('Pipeline must be an array');
    for (const stage of spec.pipeline) {
      const keys = Object.keys(stage || {});
      if (keys.length !== 1) throw new Error('Each pipeline stage must have exactly one operator');
      const op = keys[0];
      if (!allowedStages.has(op)) throw new Error(`Stage not allowed: ${op}`);
      if (op === '$match') {
        const bad = scanForDisallowed(stage.$match || {});
        if (bad) throw new Error(`Operator not allowed in $match: ${bad}`);
      }
    }
  } else {
    const bad = scanForDisallowed(spec.filter || {});
    if (bad) throw new Error(`Operator not allowed: ${bad}`);
  }
}

async function translateAndExecute(db, spec, abortSignal) {
  const collection = db.collection(spec.collection);
  const executedSpec = { ...spec };
  let rows = [];
  let fields = [];

  if (spec.operation === 'find') {
    const cursor = collection.find(spec.filter || {}, {
      projection: spec.projection,
      sort: spec.sort,
      limit: spec.limit || 50,
    });
    rows = await cursor.toArray();
  } else if (spec.operation === 'count') {
    const count = await collection.countDocuments(spec.filter || {});
    rows = [{ count }];
  } else if (spec.operation === 'aggregate') {
    const pipeline = Array.isArray(spec.pipeline) ? spec.pipeline.slice() : [];
    // enforce limit if missing
    if (!pipeline.some(stage => stage.$limit)) {
      pipeline.push({ $limit: spec.limit || 50 });
    }
    executedSpec.pipeline = pipeline;
    const cursor = collection.aggregate(pipeline, { allowDiskUse: false });
    rows = await cursor.toArray();
  }

  // Determine fields for UI table
  if (rows.length) {
    fields = Array.from(rows.reduce((set, row) => {
      Object.keys(row).forEach(k => set.add(k));
      return set;
    }, new Set()));
  }

  return { rows, fields, executedSpec };
}

module.exports = { validateQuerySpec, translateAndExecute };
