// Simpan hasil analisis DS (analytics_results.json dari notebooks/analisis_kebaya_terlaris_periode_ramai.ipynb)
// ke tabel analytics_results. GET /admin/analytics membaca baris terbaru, jadi menjalankan ulang = memperbarui.
// Pakai: npm run seed:analytics -- <path analytics_results.json>
const fs = require('node:fs');
const Joi = require('joi');

const month = Joi.string().pattern(/^\d{4}-(0[1-9]|1[0-2])$/);
const day = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/);

// Sama dengan validasi_kontrak di notebook DS dan kontrak bagian 4.
const analyticsSchema = Joi.object({
  dataSource: Joi.string().valid('asli', 'contoh', 'campuran').required(),
  period: Joi.object({ from: day.required(), to: day.required() }).required(),
  topKebaya: Joi.array()
    .max(5)
    .items(Joi.object({ code: Joi.string().required(), name: Joi.string().required(), count: Joi.number().integer().min(1).required() }))
    .required(),
  busyPeriods: Joi.array()
    .items(Joi.object({ label: Joi.string().required(), month: month.required(), count: Joi.number().integer().min(0).required() }))
    .required(),
  recommendations: Joi.array()
    .items(Joi.string().min(1))
    .when('dataSource', { not: 'asli', then: Joi.array().max(0) })
    .required(),
});

function parseAnalytics(json) {
  const { error, value } = analyticsSchema.validate(json, { abortEarly: false });
  if (error) throw new Error(`Format analytics_results.json tidak sesuai kontrak: ${error.message}`);
  if (value.period.from > value.period.to) throw new Error('period.from lebih besar dari period.to');
  const { dataSource, ...payload } = value;
  return { dataSource, payload };
}

async function main() {
  const [file] = process.argv.slice(2);
  if (!file) {
    console.error('Pakai: npm run seed:analytics -- <path analytics_results.json>');
    process.exit(1);
  }
  const { dataSource, payload } = parseAnalytics(JSON.parse(fs.readFileSync(file, 'utf8')));
  const db = require('../src/db');
  const { rows } = await db.query(
    'INSERT INTO analytics_results (data_source, payload) VALUES ($1, $2) RETURNING id, generated_at',
    [dataSource, payload],
  );
  console.log('Hasil analisis tersimpan:', {
    ...rows[0],
    dataSource,
    topKebaya: payload.topKebaya.length,
    busyPeriods: payload.busyPeriods.length,
    recommendations: payload.recommendations.length,
  });
  await db.end();
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}

module.exports = { parseAnalytics };
