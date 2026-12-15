const express = require('express');
const db = require('../db');
const { AppError, Joi, todayJakarta, validate } = require('../errors');

const MIN_MONTH = '2020-01';
// Bulan ke-12 setelah bulan ini (Asia/Jakarta), format YYYY-MM.
function maxMonth() {
  const [y, m] = todayJakarta().split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + 12, 1));
  return d.toISOString().slice(0, 7);
}
const { predictDemand } = require('../ml');

const targetMonthSchema = Joi.object({
  targetMonth: Joi.string()
    // Format dan rentang dalam satu aturan supaya bulan yang salah format tidak dapat dua pesan. Rentangnya
    // 2020 (sebelum data asli pertama) sampai 12 bulan ke depan; di luar itu prediksi tidak bermakna
    // dan tetap memanggil layanan model (dan Gemini untuk ringkasan).
    .custom((v, h) => {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(v)) return h.error('string.pattern.base');
      return v >= MIN_MONTH && v <= maxMonth() ? v : h.error('month.range', { max: maxMonth() });
    })
    .required()
    .label('Bulan target')
    .messages({
      'string.pattern.base': '{#label} harus berformat YYYY-MM, mis. 2026-12',
      'month.range': '{#label} harus antara 2020-01 dan {#max}',
    }),
});

// Isi data GET /admin/analytics (kontrak 4): baris terbaru analytics_results, atau null jika DS belum men-seed.
async function latestAnalytics() {
  const { rows } = await db.query(
    'SELECT data_source, payload, generated_at FROM analytics_results ORDER BY generated_at DESC, id DESC LIMIT 1',
  );
  return rows[0] ? { ...rows[0].payload, dataSource: rows[0].data_source, generatedAt: rows[0].generated_at } : null;
}

// Dipasang di /api/v1/admin; token sudah dicek requireAdmin di app.js.
function adminAnalyticsRoutes() {
  const router = express.Router();

  router.get('/analytics', async (req, res) => {
    const data = await latestAnalytics();
    if (!data) throw new AppError(404, 'NOT_FOUND', 'Belum ada hasil analisis');
    res.json({ status: 'success', data });
  });

  router.get('/predictions', async (req, res) => {
    const { targetMonth } = validate(targetMonthSchema, req.query);
    let data;
    try {
      data = await predictDemand(targetMonth);
    } catch (err) {
      console.error('Prediksi dari layanan model gagal:', err.message);
      const [httpStatus, code] = err.name === 'TimeoutError' ? [504, 'ML_TIMEOUT'] : [502, 'ML_SERVICE_ERROR'];
      throw new AppError(httpStatus, code, 'Prediksi sedang tidak tersedia');
    }
    res.json({ status: 'success', data });
  });

  return router;
}

module.exports = { adminAnalyticsRoutes, latestAnalytics, targetMonthSchema };
