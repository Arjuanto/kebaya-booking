// Endpoint ringkasan AI tanpa database: token dan validasi. Perilaku yang butuh PostgreSQL, layanan model,
// dan Gemini ada di admin-ai-summaries.db.test.js.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret';
const db = require('../src/db');
const { createApp } = require('../src/app');

// Semua kasus di file ini harus ditolak sebelum query pertama; kalau tidak, route membalas 500.
db.query = db.connect = async () => {
  throw new Error('Tes ini tidak boleh menyentuh database');
};

let server, base;
before(async () => {
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://localhost:${server.address().port}/api/v1/admin/ai-summaries`;
});
after(() => server.close());

const token = jwt.sign({ sub: '1', username: 'admin' }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: 60 });
const api = async (method, path = '', body, headers = { authorization: `Bearer ${token}` }) => {
  const res = await fetch(base + path, {
    method,
    headers: body === undefined ? headers : { ...headers, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};
const invalid = (errors) => ({ status: 'fail', code: 'VALIDATION_ERROR', message: 'Data yang dikirim tidak valid', errors });

test('semua endpoint tanpa token -> 401 UNAUTHORIZED', async () => {
  for (const [method, path, body] of [
    ['POST', '', { targetMonth: '2026-12' }],
    ['GET', ''],
    ['GET', '/latest'],
  ]) {
    const res = await api(method, path, body, {});
    assert.equal(res.status, 401, `${method} ${path}`);
    assert.equal(res.body.code, 'UNAUTHORIZED');
  }
});

test('POST dengan targetMonth kosong atau bukan YYYY-MM -> 400 VALIDATION_ERROR', async () => {
  const format = invalid([{ field: 'targetMonth', message: 'Bulan target harus berformat YYYY-MM, mis. 2026-12' }]);
  for (const [body, want] of [
    [{}, invalid([{ field: 'targetMonth', message: 'Bulan target wajib diisi' }])],
    [{ targetMonth: '' }, invalid([{ field: 'targetMonth', message: 'Bulan target wajib diisi' }])],
    [{ targetMonth: 202612 }, invalid([{ field: 'targetMonth', message: 'Bulan target harus berupa teks' }])],
    [{ targetMonth: '2026-13' }, format],
    [{ targetMonth: '2026-1' }, format],
    [{ targetMonth: '2026/12' }, format],
    [{ targetMonth: 'Desember' }, format],
  ]) {
    assert.deepEqual(await api('POST', '', body), { status: 400, body: want }, JSON.stringify(body));
  }
});

test('POST dengan targetMonth di luar 2020-01 sampai 12 bulan ke depan -> 400, Gemini tidak dipanggil', async () => {
  // Ditolak di validasi, sebelum database, layanan model, dan Gemini (database di file ini melempar -> 500).
  for (const targetMonth of ['0000-01', '2019-12', '9999-12']) {
    const res = await api('POST', '', { targetMonth });
    assert.equal(res.status, 400, targetMonth);
    assert.match(res.body.errors[0].message, /^Bulan target harus antara 2020-01 dan \d{4}-\d{2}$/, targetMonth);
  }
});

test('GET riwayat dengan page atau limit di luar batas -> 400 VALIDATION_ERROR', async () => {
  assert.deepEqual(await api('GET', '?page=0&limit=101'), {
    status: 400,
    body: invalid([
      { field: 'page', message: 'Halaman minimal 1' },
      { field: 'limit', message: 'Jumlah per halaman maksimal 100' },
    ]),
  });
});
