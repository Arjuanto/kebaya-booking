const express = require('express');
const Joi = require('joi');
const db = require('../db');
const { AppError, validate } = require('../errors');
const { predictDemand } = require('../ml');

const targetMonthSchema = Joi.object({
  targetMonth: Joi.string()
    .pattern(/^\d{4}-(0[1-9]|1[0-2])$/)
    .required()
    .label('Bulan target')
    .messages({ 'string.pattern.base': '{#label} harus berformat YYYY-MM, mis. 2026-12' }),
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
