const express = require('express');
const Joi = require('joi');
const db = require('../db');
const { AppError, validate } = require('../errors');
const { predictDemand } = require('../ml');
const { prepareFacts, buildGeminiRequest, extractText, checkSummary } = require('../ai/summary-prompt');

// Ringkasan AI (kontrak 4). Prompt dan pemeriksaan jawaban ada di ../ai/summary-prompt.js; alurnya di docs/ai-summary.md.
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
// Model yang lolos uji mutu prompt putaran 6 (docs/ai-summary.md), dipakai jika GEMINI_MODEL kosong.
const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const MAX_INT = 2147483647;

const createSchema = Joi.object({
  targetMonth: Joi.string()
    .pattern(/^\d{4}-(0[1-9]|1[0-2])$/)
    .required()
    .label('Bulan target')
    .messages({ 'string.pattern.base': '{#label} harus berformat YYYY-MM, mis. 2026-12' }),
});

const listSchema = Joi.object({
  page: Joi.number().integer().min(1).max(MAX_INT).empty('').default(1).label('Halaman'),
  limit: Joi.number().integer().min(1).max(100).empty('').default(20).label('Jumlah per halaman'),
});

// Kode kegagalan (kontrak 1.3, docs/ai-summary.md bagian 6) -> [HTTP, pesan untuk admin].
const FAILURE = {
  AI_TIMEOUT: [504, 'Layanan AI sedang lambat.'],
  AI_QUOTA_EXCEEDED: [503, 'Kuota layanan AI sedang habis, coba lagi nanti.'],
  AI_UNAVAILABLE: [503, 'Layanan AI sedang tidak tersedia, coba lagi nanti.'],
};
const NO_DATA = 'Belum ada hasil analisis maupun prediksi yang bisa diringkas.';

const toSummary = (r) => ({
  id: r.id,
  summary: r.summary,
  provider: r.provider,
  model: r.model,
  input: r.input,
  createdAt: r.created_at,
});

// Isi data GET /admin/analytics (kontrak 4): baris terbaru analytics_results, atau null jika DS belum men-seed.
async function latestAnalytics() {
  const { rows } = await db.query(
    'SELECT data_source, payload, generated_at FROM analytics_results ORDER BY generated_at DESC, id DESC LIMIT 1',
  );
  return rows[0] ? { ...rows[0].payload, dataSource: rows[0].data_source, generatedAt: rows[0].generated_at } : null;
}

async function lastSuccess() {
  const { rows } = await db.query(
    `SELECT id, summary, provider, model, input, created_at FROM ai_summaries
     WHERE status = 'success' ORDER BY created_at DESC, id DESC LIMIT 1`,
  );
  return rows[0] ? toSummary(rows[0]) : null;
}

// Satu panggilan ke Gemini tanpa retry, dibatasi AI_TIMEOUT_MS. Hasilnya { summary } jika jawabannya lolos
// pemeriksaan, atau { code, reason } jika gagal; reason hanya untuk log backend.
async function summarize(facts, model) {
  // Tanpa kunci, Gemini pasti menolak; tidak perlu dipanggil (saran review Ilham di PR #43).
  if (!process.env.GEMINI_API_KEY) return { code: 'AI_UNAVAILABLE', reason: 'GEMINI_API_KEY belum diisi' };
  let json;
  try {
    const res = await fetch(`${GEMINI_URL}/${model}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify(buildGeminiRequest(facts)),
      signal: AbortSignal.timeout(Number(process.env.AI_TIMEOUT_MS) || 20000),
    });
    if (!res.ok) {
      const reason = `HTTP ${res.status} ${(await res.text()).slice(0, 300)}`;
      return { code: res.status === 429 ? 'AI_QUOTA_EXCEEDED' : 'AI_UNAVAILABLE', reason };
    }
    json = await res.json();
  } catch (err) {
    return { code: err.name === 'TimeoutError' ? 'AI_TIMEOUT' : 'AI_UNAVAILABLE', reason: err.message };
  }
  const summary = extractText(json); // '' jika diblokir, terpotong, atau kosong
  const check = checkSummary(summary, facts);
  return check.ok ? { summary } : { code: 'AI_UNAVAILABLE', reason: check.problems.join('; ') };
}

// Dipasang di /api/v1/admin/ai-summaries; token sudah dicek requireAdmin di app.js.
function adminAiSummaryRoutes() {
  const router = express.Router();

  router.post('/', async (req, res) => {
    const { targetMonth } = validate(createSchema, req.body ?? {});
    const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
    // Prediksi yang gagal tidak menggagalkan ringkasan: analisis tetap bisa diringkas.
    const [analytics, prediction] = await Promise.all([
      latestAnalytics(),
      predictDemand(targetMonth).catch((err) => {
        console.error('Prediksi untuk ringkasan AI gagal:', err.message);
        return null;
      }),
    ]);
    const facts = prepareFacts({ analytics, prediction });
    // Tanpa analisis dan prediksi tidak ada yang bisa diringkas, jadi Gemini tidak dipanggil.
    const result = facts.ringkasMungkin
      ? await summarize(facts, model)
      : { code: 'AI_UNAVAILABLE', reason: 'tidak ada hasil analisis maupun prediksi', message: NO_DATA };

    // Percobaan yang gagal juga dicatat di riwayat (kontrak 4).
    const { rows } = await db.query(
      `INSERT INTO ai_summaries (status, summary, provider, model, input, error_code)
       VALUES ($1, $2, 'gemini', $3, $4, $5)
       RETURNING id, summary, provider, model, input, created_at`,
      [result.code ? 'failed' : 'success', result.summary ?? null, model, { targetMonth }, result.code ?? null],
    );
    if (!result.code) {
      return res.status(201).json({ status: 'success', message: 'Ringkasan berhasil dibuat', data: toSummary(rows[0]) });
    }

    console.error(`Ringkasan AI gagal (${result.code}): ${result.reason}`);
    const last = await lastSuccess();
    const [httpStatus, message] = FAILURE[result.code];
    throw new AppError(httpStatus, result.code, `${result.message ?? message}${last ? ' Menampilkan ringkasan terakhir.' : ''}`, {
      data: { lastSummary: last && { id: last.id, summary: last.summary, createdAt: last.createdAt } },
    });
  });

  // Riwayat terbaru dulu, termasuk percobaan gagal; id sebagai penentu jika waktunya sama.
  router.get('/', async (req, res) => {
    const { page, limit } = validate(listSchema, req.query);
    const [{ rows }, { rows: count }] = await Promise.all([
      db.query(
        `SELECT id, status, summary, provider, model, input, error_code, created_at FROM ai_summaries
         ORDER BY created_at DESC, id DESC LIMIT $1 OFFSET $2`,
        [limit, (page - 1) * limit],
      ),
      db.query('SELECT count(*)::int AS total FROM ai_summaries'),
    ]);
    res.json({
      status: 'success',
      data: {
        summaries: rows.map((r) => ({ ...toSummary(r), status: r.status, errorCode: r.error_code })),
        pagination: { page, limit, total: count[0].total },
      },
    });
  });

  router.get('/latest', async (req, res) => {
    const last = await lastSuccess();
    if (!last) throw new AppError(404, 'NOT_FOUND', 'Belum ada ringkasan yang berhasil dibuat');
    res.json({ status: 'success', data: last });
  });

  return router;
}

module.exports = { adminAiSummaryRoutes };
