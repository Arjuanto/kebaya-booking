// Ringkasan AI (kontrak 4, docs/ai-summary.md) ke PostgreSQL sungguhan, dengan layanan model dan Gemini palsu:
// ringkasan berhasil, pemetaan kegagalan Gemini ke kode kontrak, riwayat, dan ringkasan terakhir.
// Dilewati jika TEST_DATABASE_URL kosong; lihat test/helpers/test-db.js.
const { describe, test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { testDatabase } = require('./helpers/test-db');
const { mlMock } = require('./helpers/ml-mock');
const { geminiMock, answer, sentData } = require('./helpers/gemini-mock');

const testDb = testDatabase();
if (testDb) process.env.DATABASE_URL = testDb.url; // sebelum require src/db: pool membaca DATABASE_URL saat dibuat
process.env.JWT_SECRET = 'test-secret';
process.env.ML_API_KEY = 'test-key';
process.env.GEMINI_API_KEY = 'kunci-gemini-uji';
process.env.GEMINI_MODEL = 'gemini-uji';
process.env.AI_TIMEOUT_MS = '300'; // supaya tes timeout tidak menunggu 20 detik
const db = require('../src/db');
const { createApp } = require('../src/app');

const token = jwt.sign({ sub: '1', username: 'admin' }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: 60 });

// Hasil analisis DS seperti contoh kontrak 4, sebagai payload analytics_results.
const ANALYTICS = {
  period: { from: '2026-06-01', to: '2026-11-08' },
  topKebaya: [{ code: 'KB-012', name: 'Kebaya Kutubaru Hijau Sage', count: 18 }],
  busyPeriods: [{ label: 'Wisuda Oktober', month: '2026-10', count: 41 }],
  recommendations: ['Buka pemesanan lebih awal menjelang wisuda Oktober'],
};
// Jawaban layanan model untuk Desember 2026, disalin dari model final (PR #42).
const PREDICTION = {
  targetMonth: '2026-12',
  model: { name: 'random_forest', version: '1.0.0', maeValidasi: 7.228 },
  dataSource: 'asli',
  predictions: [{ size: 'TOTAL', predictedCount: 121.8 }],
  totalPredicted: 121.8,
  sizeBreakdown: 'tidak_tersedia',
  note:
    'Bulan ini di luar periode data asli UMKM. Angkanya dihitung dari pola minggu biasa ditambah wisuda yang ' +
    'sudah diketahui dari owner: Wisuda Poltekkes (2 Desember), Wisuda Stipol (12 Desember), Wisuda Unmuh ' +
    '(29 Desember). Wisuda lain yang belum tercatat tidak ikut terhitung. Anggap sebagai gambaran kasar.',
};
const ML_ERROR = [500, { status: 'error', code: 'INTERNAL_ERROR', message: 'Kesalahan tak terduga' }];

// Jawaban AI yang lolos pemeriksaan untuk ANALYTICS + PREDICTION, dan untuk ANALYTICS saja.
const LENGKAP =
  'Menurut data asli pemesanan UMKM periode 1 Juni 2026 sampai 8 November 2026, kebaya terlaris adalah KB-012 ' +
  'Kebaya Kutubaru Hijau Sage dengan 18 pemesanan. Periode paling ramai adalah Wisuda Oktober dengan 41 pemesanan. ' +
  'Untuk Desember 2026 diperkirakan ada sekitar 121,8 pemesanan, dan pada pengujian prediksi mingguan rata-rata ' +
  'meleset sekitar 7,2 per minggu. Angka ini hanya gambaran kasar karena bulan itu di luar periode data asli, dan ' +
  'baru menghitung wisuda Poltekkes 2 Desember, Stipol 12 Desember, dan Unmuh 29 Desember. Saran dari hasil ' +
  'analisis riwayat pemesanan adalah membuka pemesanan lebih awal menjelang wisuda Oktober.';
const TANPA_PREDIKSI =
  'Menurut data asli pemesanan UMKM periode 1 Juni 2026 sampai 8 November 2026, kebaya terlaris adalah KB-012 ' +
  'Kebaya Kutubaru Hijau Sage dengan 18 pemesanan. Periode paling ramai adalah Wisuda Oktober dengan 41 pemesanan. ' +
  'Prediksi jumlah pemesanan sedang tidak tersedia. Saran dari hasil analisis riwayat pemesanan adalah membuka ' +
  'pemesanan lebih awal menjelang wisuda Oktober.';

const T0 = '2026-12-01T03:00:00.000Z';
const T1 = '2026-12-02T03:00:00.000Z';
const T2 = '2026-12-03T03:00:00.000Z';

// Riwayat lama yang ditulis langsung ke tabel.
async function addSummary({ status = 'success', createdAt = T0 } = {}) {
  const { rows } = await db.query(
    `INSERT INTO ai_summaries (status, summary, provider, model, input, error_code, created_at)
     VALUES ($1, CASE WHEN $1 = 'success' THEN 'Ringkasan lama.' END, 'gemini', 'gemini-lama', '{"targetMonth":"2026-11"}',
       CASE WHEN $1 = 'failed' THEN 'AI_TIMEOUT' END, $2)
     RETURNING id`,
    [status, createdAt],
  );
  return rows[0].id;
}
const savedRows = async () =>
  (await db.query('SELECT status, summary, provider, model, input, error_code FROM ai_summaries ORDER BY id')).rows;
// Baris percobaan untuk Desember 2026 yang disimpan endpoint.
const attempt = (status, summary, errorCode) => ({
  status,
  summary,
  provider: 'gemini',
  model: 'gemini-uji',
  input: { targetMonth: '2026-12' },
  error_code: errorCode,
});

describe('ringkasan AI dengan PostgreSQL', { skip: !testDb && 'TEST_DATABASE_URL kosong' }, () => {
  const ml = mlMock();
  const gemini = geminiMock();
  let server, base;
  before(async () => {
    await testDb.create();
    // Pengaman: TRUNCATE di bawah hanya boleh mengenai database tes.
    assert.equal((await db.query('SELECT current_database() AS name')).rows[0].name, testDb.name);
    await ml.start();
    gemini.start();
    server = createApp().listen(0);
    await new Promise((r) => server.once('listening', r));
    base = `http://localhost:${server.address().port}/api/v1/admin/ai-summaries`;
  });
  after(async () => {
    server?.close();
    ml.stop();
    gemini.stop();
    await db.end();
    await testDb.drop();
  });

  // Tiap tes mulai dari satu hasil analisis data asli, layanan model yang membalas PREDICTION, Gemini yang
  // membalas LENGKAP, dan riwayat kosong.
  beforeEach(async () => {
    await db.query('TRUNCATE ai_summaries, analytics_results RESTART IDENTITY');
    await db.query(`INSERT INTO analytics_results (data_source, payload) VALUES ('asli', $1)`, [ANALYTICS]);
    ml.reset();
    ml.reply = (req) => (req.url === '/v1/predict/demand' ? [200, PREDICTION] : ML_ERROR);
    gemini.reset();
    gemini.reply = () => [200, answer(LENGKAP)];
  });

  const api = async (method, path = '', body) => {
    const res = await fetch(base + path, {
      method,
      headers: { authorization: `Bearer ${token}`, ...(body && { 'content-type': 'application/json' }) },
      body: body && JSON.stringify(body),
    });
    return { status: res.status, body: await res.json() };
  };
  const create = () => api('POST', '', { targetMonth: '2026-12' });

  test('POST meringkas analisis dan prediksi lewat Gemini, lalu menyimpannya -> 201', async () => {
    const res = await create();

    const { rows } = await db.query('SELECT id, created_at FROM ai_summaries');
    assert.deepEqual(res, {
      status: 201,
      body: {
        status: 'success',
        message: 'Ringkasan berhasil dibuat',
        data: {
          id: rows[0].id,
          summary: LENGKAP,
          provider: 'gemini',
          model: 'gemini-uji',
          input: { targetMonth: '2026-12' },
          createdAt: rows[0].created_at.toJSON(),
        },
      },
    });
    assert.deepEqual(await savedRows(), [attempt('success', LENGKAP, null)]);
    // Prediksi diminta ke layanan model untuk bulan yang sama.
    assert.deepEqual(
      ml.requests.map((r) => [r.method, r.url, r.apiKey, r.body]),
      [['POST', '/v1/predict/demand', 'test-key', { targetMonth: '2026-12' }]],
    );
    // Gemini dipanggil sekali dari backend, dengan model dan kunci dari env, berisi analisis dan prediksi.
    assert.equal(gemini.requests.length, 1);
    const [request] = gemini.requests;
    assert.equal(request.url, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-uji:generateContent');
    assert.equal(request.apiKey, 'kunci-gemini-uji');
    const data = sentData(request);
    assert.deepEqual(data.analisis.kebayaTerlaris, [{ kode: 'KB-012', nama: 'Kebaya Kutubaru Hijau Sage', jumlahPemesanan: 18 }]);
    assert.deepEqual(data.analisis.saranDariAnalisis, ['Buka pemesanan lebih awal menjelang wisuda Oktober']);
    assert.equal(data.prediksi.bulan, 'Desember 2026');
    assert.equal(data.prediksi.perkiraanTotalPemesanan, 121.8);
  });

  test('POST tanpa GEMINI_MODEL memakai model bawaan, bukan gagal 500', async () => {
    delete process.env.GEMINI_MODEL;
    try {
      const res = await create();
      assert.equal(res.status, 201);
      assert.equal(res.body.data.model, 'gemini-3.5-flash-lite');
      assert.equal(
        gemini.requests[0].url,
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
      );
    } finally {
      process.env.GEMINI_MODEL = 'gemini-uji';
    }
  });

  test('POST saat layanan model gagal tetap meringkas hasil analisis -> 201', async () => {
    ml.reply = () => ML_ERROR;
    gemini.reply = () => [200, answer(TANPA_PREDIKSI)];

    const res = await create();

    assert.equal(res.status, 201);
    assert.deepEqual(sentData(gemini.requests[0]).prediksi, { tidakTersedia: 'Prediksi jumlah pemesanan sedang tidak tersedia' });
    assert.deepEqual(await savedRows(), [attempt('success', TANPA_PREDIKSI, null)]);
  });

  test('POST saat kuota Gemini habis (429) -> 503 AI_QUOTA_EXCEEDED beserta ringkasan terakhir', async () => {
    const lastId = await addSummary();
    gemini.reply = () => [429, { error: { code: 429, message: 'You exceeded your current quota.', status: 'RESOURCE_EXHAUSTED' } }];

    assert.deepEqual(await create(), {
      status: 503,
      body: {
        status: 'error',
        code: 'AI_QUOTA_EXCEEDED',
        message: 'Kuota layanan AI sedang habis, coba lagi nanti. Menampilkan ringkasan terakhir.',
        data: { lastSummary: { id: lastId, summary: 'Ringkasan lama.', createdAt: T0 } },
      },
    });
    assert.deepEqual((await savedRows()).at(-1), attempt('failed', null, 'AI_QUOTA_EXCEEDED'));
  });

  test('POST saat Gemini tidak membalas dalam AI_TIMEOUT_MS -> 504 AI_TIMEOUT', { timeout: 5000 }, async () => {
    gemini.reply = () => 'hang';

    assert.deepEqual(await create(), {
      status: 504,
      body: { status: 'error', code: 'AI_TIMEOUT', message: 'Layanan AI sedang lambat.', data: { lastSummary: null } },
    });
    assert.deepEqual(await savedRows(), [attempt('failed', null, 'AI_TIMEOUT')]);
  });

  test('POST saat kunci Gemini salah (400) -> 503 AI_UNAVAILABLE', async () => {
    gemini.reply = () => [
      400,
      { error: { code: 400, message: 'API key not valid. Please pass a valid API key.', status: 'INVALID_ARGUMENT' } },
    ];

    assert.deepEqual(await create(), {
      status: 503,
      body: {
        status: 'error',
        code: 'AI_UNAVAILABLE',
        message: 'Layanan AI sedang tidak tersedia, coba lagi nanti.',
        data: { lastSummary: null },
      },
    });
    assert.deepEqual(await savedRows(), [attempt('failed', null, 'AI_UNAVAILABLE')]);
  });

  test('POST saat GEMINI_API_KEY kosong -> 503 AI_UNAVAILABLE tanpa memanggil Gemini', async () => {
    delete process.env.GEMINI_API_KEY;
    try {
      assert.deepEqual(await create(), {
        status: 503,
        body: {
          status: 'error',
          code: 'AI_UNAVAILABLE',
          message: 'Layanan AI sedang tidak tersedia, coba lagi nanti.',
          data: { lastSummary: null },
        },
      });
      assert.equal(gemini.requests.length, 0);
      assert.deepEqual(await savedRows(), [attempt('failed', null, 'AI_UNAVAILABLE')]);
    } finally {
      process.env.GEMINI_API_KEY = 'kunci-gemini-uji';
    }
  });

  test('POST saat jawaban AI memuat angka karangan -> 503 AI_UNAVAILABLE, jawabannya tidak disimpan', async () => {
    gemini.reply = () => [200, answer(LENGKAP.replace('121,8', '150'))];

    const res = await create();

    assert.equal(res.status, 503);
    assert.equal(res.body.code, 'AI_UNAVAILABLE');
    assert.deepEqual(await savedRows(), [attempt('failed', null, 'AI_UNAVAILABLE')]);
  });

  test('POST tanpa hasil analisis dan saat layanan model gagal -> 503 AI_UNAVAILABLE tanpa memanggil Gemini', async () => {
    await db.query('TRUNCATE analytics_results');
    ml.reply = () => ML_ERROR;

    assert.deepEqual(await create(), {
      status: 503,
      body: {
        status: 'error',
        code: 'AI_UNAVAILABLE',
        message: 'Belum ada hasil analisis maupun prediksi yang bisa diringkas.',
        data: { lastSummary: null },
      },
    });
    assert.equal(gemini.requests.length, 0);
    assert.deepEqual(await savedRows(), [attempt('failed', null, 'AI_UNAVAILABLE')]);
  });

  test('GET riwayat: terbaru dulu, termasuk percobaan gagal, dengan pagination', async () => {
    const a = await addSummary({ createdAt: T0 });
    const b = await addSummary({ status: 'failed', createdAt: T1 });
    const c = await addSummary({ createdAt: T2 });
    const item = (id, status, createdAt) => ({
      id,
      status,
      summary: status === 'success' ? 'Ringkasan lama.' : null,
      provider: 'gemini',
      model: 'gemini-lama',
      input: { targetMonth: '2026-11' },
      errorCode: status === 'failed' ? 'AI_TIMEOUT' : null,
      createdAt,
    });

    assert.deepEqual(await api('GET', '?limit=2'), {
      status: 200,
      body: {
        status: 'success',
        data: { summaries: [item(c, 'success', T2), item(b, 'failed', T1)], pagination: { page: 1, limit: 2, total: 3 } },
      },
    });
    assert.deepEqual((await api('GET', '?page=2&limit=2')).body.data.summaries, [item(a, 'success', T0)]);
  });

  test('GET latest: ringkasan berhasil terbaru, bukan percobaan gagal; 404 jika belum ada', async () => {
    assert.deepEqual(await api('GET', '/latest'), {
      status: 404,
      body: { status: 'fail', code: 'NOT_FOUND', message: 'Belum ada ringkasan yang berhasil dibuat' },
    });

    const id = await addSummary({ createdAt: T0 });
    await addSummary({ status: 'failed', createdAt: T1 });

    assert.deepEqual(await api('GET', '/latest'), {
      status: 200,
      body: {
        status: 'success',
        data: {
          id,
          summary: 'Ringkasan lama.',
          provider: 'gemini',
          model: 'gemini-lama',
          input: { targetMonth: '2026-11' },
          createdAt: T0,
        },
      },
    });
  });
});
