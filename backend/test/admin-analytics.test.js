// Analisis dan prediksi (kontrak 4) tanpa database: token, validasi, dan prediksi dari layanan model palsu.
// GET /admin/analytics yang membaca PostgreSQL ada di admin-analytics.db.test.js.
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { mlMock } = require('./helpers/ml-mock');

process.env.JWT_SECRET = 'test-secret';
process.env.ML_API_KEY = 'test-key';
process.env.ML_TIMEOUT_MS = '300'; // supaya tes timeout tidak menunggu 10 detik
const db = require('../src/db');
const { createApp } = require('../src/app');

db.query = db.connect = async () => {
  throw new Error('Tes ini tidak boleh menyentuh database');
};

// Jawaban layanan model seperti contoh kontrak 5.
const PREDICTION = {
  targetMonth: '2026-12',
  model: { name: 'random_forest', version: '1.0.0', maeValidasi: 7.2 },
  dataSource: 'asli',
  totalPredicted: 121.8,
  sizeBreakdown: 'tidak_tersedia',
  note: 'Bulan ini di luar periode data asli UMKM.',
  predictions: [{ size: 'TOTAL', predictedCount: 121.8 }],
};

const ml = mlMock();
let server, base;
before(async () => {
  await ml.start();
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://localhost:${server.address().port}/api/v1/admin`;
});
after(() => {
  server.close();
  ml.stop();
});
beforeEach(() => {
  ml.reset();
  ml.reply = () => [200, PREDICTION];
});

const token = jwt.sign({ sub: '1', username: 'admin' }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: 60 });
const get = async (path, headers = { authorization: `Bearer ${token}` }) => {
  const res = await fetch(base + path, { headers });
  return { status: res.status, body: await res.json() };
};

test('analisis dan prediksi tanpa token -> 401 UNAUTHORIZED', async () => {
  for (const path of ['/analytics', '/predictions?targetMonth=2026-12']) {
    const res = await get(path, {});
    assert.equal(res.status, 401, path);
    assert.equal(res.body.code, 'UNAUTHORIZED');
  }
});

test('prediksi dengan targetMonth kosong, ganda, atau bukan YYYY-MM -> 400 tanpa memanggil layanan model', async () => {
  const format = 'Bulan target harus berformat YYYY-MM, mis. 2026-12';
  for (const [query, message] of [
    ['', 'Bulan target wajib diisi'],
    ['?targetMonth=', 'Bulan target wajib diisi'],
    ['?targetMonth=2026-13', format],
    ['?targetMonth=Desember', format],
    ['?targetMonth=2026-12&targetMonth=2027-01', 'Bulan target harus berupa teks'],
  ]) {
    assert.deepEqual(
      await get(`/predictions${query}`),
      {
        status: 400,
        body: {
          status: 'fail',
          code: 'VALIDATION_ERROR',
          message: 'Data yang dikirim tidak valid',
          errors: [{ field: 'targetMonth', message }],
        },
      },
      query,
    );
  }
  assert.equal(ml.requests.length, 0);
});

test('prediksi untuk bulan di luar 2020-01 sampai 12 bulan ke depan -> 400 tanpa memanggil layanan model', async () => {
  for (const month of ['0000-01', '2019-12', '9999-12']) {
    const res = await get(`/predictions?targetMonth=${month}`);
    assert.equal(res.status, 400, month);
    assert.match(res.body.errors[0].message, /^Bulan target harus antara 2020-01 dan \d{4}-\d{2}$/, month);
  }
  assert.equal(ml.requests.length, 0);
});

test('prediksi meneruskan jawaban layanan model apa adanya -> 200', async () => {
  assert.deepEqual(await get('/predictions?targetMonth=2026-12'), {
    status: 200,
    body: { status: 'success', data: PREDICTION },
  });
  assert.deepEqual(ml.requests, [
    { method: 'POST', url: '/v1/predict/demand', apiKey: 'test-key', body: { targetMonth: '2026-12' } },
  ]);
});

test('prediksi saat layanan model gagal, kuncinya salah, atau jawabannya di luar kontrak -> 502', async () => {
  for (const reply of [
    [500, { status: 'error', code: 'INTERNAL_ERROR', message: 'x' }],
    [401, { status: 'fail', code: 'UNAUTHORIZED', message: 'x' }], // bukan 401: token admin tidak kedaluwarsa (kontrak 5)
    [200, { ...PREDICTION, totalPredicted: null }],
  ]) {
    ml.reply = () => reply;
    assert.deepEqual(await get('/predictions?targetMonth=2026-12'), {
      status: 502,
      body: { status: 'error', code: 'ML_SERVICE_ERROR', message: 'Prediksi sedang tidak tersedia' },
    });
  }
});

test('prediksi saat layanan model tidak bisa dihubungi -> 502', async () => {
  const url = process.env.ML_SERVICE_URL;
  process.env.ML_SERVICE_URL = 'http://localhost:1';
  try {
    const res = await get('/predictions?targetMonth=2026-12');
    assert.deepEqual([res.status, res.body.code], [502, 'ML_SERVICE_ERROR']);
  } finally {
    process.env.ML_SERVICE_URL = url;
  }
});

test('prediksi saat layanan model tidak membalas dalam ML_TIMEOUT_MS -> 504', { timeout: 5000 }, async () => {
  ml.reply = () => 'hang';
  assert.deepEqual(await get('/predictions?targetMonth=2026-12'), {
    status: 504,
    body: { status: 'error', code: 'ML_TIMEOUT', message: 'Prediksi sedang tidak tersedia' },
  });
});
