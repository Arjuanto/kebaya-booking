const express = require('express');
const cors = require('cors');
const { publicRoutes } = require('./routes/public');
const { authRoutes } = require('./routes/auth');
const { adminKebayaRoutes } = require('./routes/admin-kebaya');
const { adminBookingRoutes } = require('./routes/admin-bookings');
const { adminAnalyticsRoutes } = require('./routes/admin-analytics');
const { adminAiSummaryRoutes } = require('./routes/admin-ai-summaries');
const { kebayaFotoRoutes } = require('./routes/kebaya-foto');
const { requireAdmin } = require('./middleware/auth');
const { AppError, errorHandler } = require('./errors');
const openapi = require('./openapi');

// integrity: browser menolak berkas CDN yang isinya berubah, karena admin menempel JWT di halaman ini.
// Naik versi = hitung ulang hash (sha384) dari berkas swagger-ui-dist versi baru.
const SWAGGER_UI = 'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14';
const SWAGGER_HTML = `<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>API Sewa Kebaya By Ariegunarti</title><link rel="stylesheet" href="${SWAGGER_UI}/swagger-ui.css" integrity="sha384-wxLW6kwyHktdDGr6Pv1zgm/VGJh99lfUbzSn6HNHBENZlCN7W602k9VkGdxuFvPn" crossorigin="anonymous"></head>
<body><div id="swagger-ui"></div><script src="${SWAGGER_UI}/swagger-ui-bundle.js" integrity="sha384-wmyclcVGX/WhUkdkATwhaK1X1JtiNrr2EoYJ+diV3vj4v6OC5yCeSu+yW13SYJep" crossorigin="anonymous"></script>
<script>SwaggerUIBundle({ url: '/api/v1/openapi.json', dom_id: '#swagger-ui' });</script></body></html>`;

function createApp() {
  const app = express();
  // Render ada di belakang 1 proxy; tanpa ini rate limit login memakai IP proxy (kontrak bagian 4).
  app.set('trust proxy', 1);
  app.use(cors({ origin: process.env.CORS_ORIGIN }));
  // Kontrak bagian 4: semua endpoint /admin/* wajib token. Dicek sebelum body dibaca (requireAdmin hanya
  // membaca header), supaya body sampai 3 MB tanpa token langsung ditolak tanpa diproses.
  app.use('/api/v1/admin', requireAdmin);
  // Foto kebaya dikirim base64 di JSON (maks 2 MB, kontrak 2.1); route lain tetap memakai batas bawaan 100 KB.
  app.use('/api/v1/admin/kebaya', express.json({ limit: '3mb' }));
  app.use(express.json());

  app.use('/api/v1', publicRoutes()); // kontrak 3: tanpa token
  app.use('/api/v1/auth', authRoutes());
  app.use('/api/v1/kebaya', kebayaFotoRoutes());
  app.use('/api/v1/admin/kebaya', adminKebayaRoutes());
  app.use('/api/v1/admin/bookings', adminBookingRoutes());
  app.use('/api/v1/admin', adminAnalyticsRoutes());
  app.use('/api/v1/admin/ai-summaries', adminAiSummaryRoutes());

  // Dokumentasi yang bisa dicoba (#87). shortcut: Swagger UI dimuat dari CDN, pindah ke swagger-ui-dist kalau CDN diblokir.
  app.get('/api/v1/openapi.json', (req, res) => res.json(openapi));
  app.get('/api/v1/docs', (req, res) => res.type('html').send(SWAGGER_HTML));

  app.use((req, res, next) => next(new AppError(404, 'NOT_FOUND', 'Endpoint tidak ditemukan')));
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
