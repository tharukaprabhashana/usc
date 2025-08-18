const express = require('express');
const { z } = require('zod');
const { MongoClient } = require('mongodb');
const pino = require('pino');
const { verifyToken, requireRole } = require('../middleware/auth');
const { buildSchemaMap } = require('../utils/schemaIntrospector');
const { validateQuerySpec, translateAndExecute } = require('../utils/queryExecutor');

const router = express.Router();
const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

let mongoClient;
let db;
let cachedSchema;

async function ensureMongo() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI not configured');
  if (!mongoClient) {
    mongoClient = new MongoClient(process.env.MONGODB_URI, { readPreference: 'primaryPreferred' });
    await mongoClient.connect();
    db = mongoClient.db();
  }
  return { client: mongoClient, db };
}

// GET /api/nlq/schema - return compact schema for allowed collections
router.get('/schema', verifyToken, async (req, res) => {
  try {
    await ensureMongo();
    const allowed = (process.env.ALLOWED_COLLECTIONS || '').split(',').map(s => s.trim()).filter(Boolean);
    if (!allowed.length) return res.status(500).json({ message: 'ALLOWED_COLLECTIONS not configured' });

    if (!cachedSchema) {
      cachedSchema = await buildSchemaMap(db, allowed);
    }

    res.json({ collections: allowed, schema: cachedSchema });
  } catch (err) {
    logger.error({ err }, 'schema fetch failed');
    res.status(500).json({ message: 'Failed to load schema' });
  }
});

const QuerySpec = z.object({
  collection: z.string(),
  operation: z.enum(['find','aggregate','count']),
  filter: z.record(z.any()).default({}),
  projection: z.record(z.number()).optional(),
  sort: z.record(z.number()).optional(),
  limit: z.number().int().positive().max(parseInt(process.env.MAX_RESULT_LIMIT || '200')).default(50),
  pipeline: z.array(z.record(z.any())).optional()
});

// POST /api/nlq/chat - Accepts natural language and returns results + generated spec
router.post('/chat', verifyToken, async (req, res) => {
  const start = Date.now();
  try {
  const { text, model = 'gpt-4o-mini', includeTrace = true, includeDebug = true, includeAnswer = true, history = [] } = req.body || {};
    if (!text || typeof text !== 'string' || text.length > 1000) {
      return res.status(400).json({ message: 'Invalid input' });
    }

    await ensureMongo();
    const trace = [];
    const step = (name, extra) => {
      if (!includeTrace) return;
      trace.push({ name, t: Date.now() - start, ...(extra || {}) });
    };

    const allowed = (process.env.ALLOWED_COLLECTIONS || '').split(',').map(s => s.trim()).filter(Boolean);
    if (!allowed.length) return res.status(500).json({ message: 'ALLOWED_COLLECTIONS not configured' });

    // Refresh schema lazily if not present
    if (!cachedSchema) {
      cachedSchema = await buildSchemaMap(db, allowed);
    }
    step('schema_ready');

    // Load static examples and system preamble (optional)
    let examplesData = { systemPreamble: '', examples: [] };
    try {
      // Relative to this file: ../prompts/nlq_examples.json
      examplesData = require('../prompts/nlq_examples.json');
    } catch (e) {
      logger.warn('nlq_examples.json not found or failed to load; continuing without static examples');
    }

    // Build prompt with schema and examples
  const systemPrompt = [
      examplesData.systemPreamble || 'You convert English into a strict JSON MongoDB Query Spec. Return ONLY JSON that matches the schema.',
      `Use ONLY these collections and their exact names: ${allowed.join(', ')}`,
      'Map singular/plural names (e.g., student/students) to the exact collection name.',
      `No joins ($lookup), no $function/$out/$merge/$where. Limit is required (<= ${process.env.MAX_RESULT_LIMIT || 200}).`,
      `Schema hints: ${JSON.stringify(cachedSchema).slice(0, 5000)} ...`
    ].join('\n');
  step('prompt_built');
  const debug = includeDebug ? { systemPrompt } : undefined;

    // Use OpenAI via LangChain for structured JSON
  if (!process.env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY not configured');
  const { ChatOpenAI } = await import('@langchain/openai');
  const { StructuredOutputParser } = await import('langchain/output_parsers');
  const parser = StructuredOutputParser.fromZodSchema(QuerySpec); // used only for format instructions

    const llm = new ChatOpenAI({
      modelName: model,
      openAIApiKey: process.env.OPENAI_API_KEY,
      temperature: 0,
    });

    // Compose messages with few-shot examples (up to 4 to keep context compact)
    const messages = [
      { role: 'system', content: `${systemPrompt}\nReturn JSON conforming to: ${parser.getFormatInstructions()}` }
    ];
    const ex = Array.isArray(examplesData.examples) ? examplesData.examples.slice(0, 4) : [];
    for (const eg of ex) {
      if (eg?.user && eg?.assistant) {
        messages.push({ role: 'user', content: eg.user });
        messages.push({ role: 'assistant', content: JSON.stringify(eg.assistant) });
      }
    }
    // Append short conversation history (last 4 turns) if provided
    if (Array.isArray(history) && history.length) {
      const recent = history.slice(-8); // role-content pairs
      for (const m of recent) {
        if (!m || typeof m.content !== 'string') continue;
        const role = m.role === 'assistant' ? 'assistant' : 'user';
        messages.push({ role, content: m.content.slice(0, 1500) });
      }
    }
    messages.push({ role: 'user', content: text });
    if (includeDebug) {
      debug.examples = ex;
      // Provide a compact messages preview without leaking secrets
      debug.messages = messages.map(m => ({ role: m.role, content: String(m.content).slice(0, 1200) }));
    }

  step('llm_request');
  const llmStart = Date.now();
  const response = await llm.invoke(messages);
  step('llm_response', { duration: Date.now() - llmStart });

    const raw = response?.content?.toString?.() || response?.content || '';
    const extractJson = (s) => {
      if (typeof s !== 'string') return s;
      // Prefer fenced block ```json ... ```
      const fence = s.match(/```json\s*([\s\S]*?)```/i) || s.match(/```\s*([\s\S]*?)```/i);
      if (fence && fence[1]) return fence[1].trim();
      // Fallback: grab substring from first { to last }
      const first = s.indexOf('{');
      const last = s.lastIndexOf('}');
      if (first !== -1 && last !== -1 && last > first) return s.slice(first, last + 1).trim();
      return s.trim();
    };
    const rawClean = extractJson(raw);
    let parsed;
  try {
      parsed = typeof rawClean === 'string' ? JSON.parse(rawClean) : rawClean;
    } catch (e) {
      logger.error({ raw }, 'Failed to parse JSON from LLM output');
      throw new Error('Invalid JSON from model');
    }
    const spec = QuerySpec.parse(parsed);
  step('json_parsed');
    if (includeDebug) {
      debug.llmOutput = { raw: String(raw).slice(0, 5000), cleaned: String(rawClean).slice(0, 5000) };
      debug.parsedSpecBeforeValidation = parsed;
    }

    if (!spec?.collection) {
      logger.error({ raw }, 'Spec missing collection');
      throw new Error('Spec missing required property: collection');
    }

    // Validate and guard
    const beforeSpec = includeDebug ? JSON.parse(JSON.stringify(spec)) : null;
    try {
      validateQuerySpec(spec, allowed);
    } catch (e) {
      logger.error({ raw, collection: spec?.collection, allowed }, 'Spec validation failed');
      throw e;
    }
  step('spec_validated');
    if (includeDebug) {
      debug.specAfterValidation = spec;
      debug.validationSummary = {
        collection: beforeSpec?.collection !== spec.collection ? { from: beforeSpec.collection, to: spec.collection } : undefined,
        limit: beforeSpec?.limit !== spec.limit ? { from: beforeSpec.limit, to: spec.limit } : undefined,
        allowedCollections: allowed
      };
    }

    // Execute with safety
    const timeoutMs = parseInt(process.env.QUERY_TIMEOUT_MS || '8000');
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);

    const { rows, fields, executedSpec } = await translateAndExecute(db, spec, ctrl.signal);
    clearTimeout(t);
  step('executed', { rowCount: (rows || []).length });
    if (includeDebug) {
      debug.executedSpec = executedSpec;
    }

    // Optionally generate a concise natural-language answer using the query result
    let answerText;
    if (includeAnswer) {
      try {
        const sampleCount = Math.min(20, Array.isArray(rows) ? rows.length : 0);
        const sampleRows = (rows || []).slice(0, sampleCount);
        const answerSystem = [
          'You are a helpful data summarizer for database query results.',
          'Given the user\'s question and a small JSON sample of rows, answer in one short, clear sentence.',
          'Only use the provided rows. If they are empty, say: "No matching records were found."',
          'If the user asks to list names, output them comma-separated in the sentence.',
          'Do not invent fields or values. Keep it factual and concise.'
        ].join('\n');

        const answerMessages = [
          { role: 'system', content: answerSystem },
          // Carry over a minimal amount of context for conversational follow-ups
          ...(
            Array.isArray(history)
              ? history.slice(-4).map(h => ({ role: h.role === 'assistant' ? 'assistant' : 'user', content: String(h.content).slice(0, 1200) }))
              : []
          ),
          { role: 'user', content: `Question: ${text}` },
          { role: 'user', content: `Columns: ${JSON.stringify(fields).slice(0, 1200)}` },
          { role: 'user', content: `Rows sample (${sampleRows.length}): ${JSON.stringify(sampleRows).slice(0, 4000)}` }
        ];
        if (includeDebug) {
          debug.answerPrompt = answerMessages.map(m => ({ role: m.role, content: String(m.content).slice(0, 800) }));
        }
        step('answer_request');
        const answer = await llm.invoke(answerMessages);
        answerText = (answer?.content || '').toString();
        step('answer_done');
      } catch (e) {
        logger.warn({ err: e }, 'answer generation failed');
      }
    }

    const duration = Date.now() - start;
    logger.info({ userId: req.userId, text, spec: executedSpec, duration, rowCount: rows.length }, 'nlq success');
  step('done', { duration });

  res.json({ rows, columns: fields, generatedQuery: executedSpec, answerText, trace: includeTrace ? trace : undefined, debug: includeDebug ? debug : undefined });
  } catch (err) {
    const duration = Date.now() - start;
    logger.error({ err }, 'nlq failed');
  res.status(400).json({ message: err.message || 'Failed to process query', duration });
  }
});

module.exports = router;
