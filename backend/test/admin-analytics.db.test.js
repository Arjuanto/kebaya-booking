// GET /admin/analytics (kontrak 4) ke PostgreSQL sungguhan.
// Dilewati jika TEST_DATABASE_URL kosong; lihat test/helpers/test-db.js.
const { describe, test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { testDatabase } = require('./helpers/test-db');

const testDb = testDatabase();
if (testDb) process.env.DATABASE_URL = testDb.url; // sebelum require src/db: pool membaca DATABASE_URL saat dibuat
process.env.JWT_SECRET = 'test-secret';
const db = require('../src/db');
const { createApp } = require('../src/app');

const token = jwt.sign({ sub: '1', username: 'admin' }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: 60 });

// Payload seperti contoh kontrak 4; dataSource dan generatedAt berasal dari kolom tabel.
const PAYLOAD = {
  period: { from: '2026-06-01', to: '2026-11-08' },
  topKebaya: [{ code: 'KB-012', name: 'Kebaya Kutubaru Hijau Sage', count: 18 }],
  busyPeriods: [{ label: 'Wisuda Oktober', month: '2026-10', count: 41 }],
  recommendations: ['Buka pemesanan lebih awal menjelang wisuda Oktober'],
};

describe('analisis dengan PostgreSQL', { skip: !testDb && 'TEST_DATABASE_URL kosong' }, () => {
  let server, url;
  before(async () => {
    await testDb.create();
    // Pengaman: TRUNCATE di bawah hanya boleh mengenai database tes.
    assert.equal((await db.query('SELECT current_database() AS name')).rows[0].name, testDb.name);
    server = createApp().listen(0);
    await new Promise((r) => server.once('listening', r));
    url = `http://localhost:${server.address().port}/api/v1/admin/analytics`;
  });
  after(async () => {
    server?.close();
    await db.end();
    await testDb.drop();
  });
  beforeEach(() => db.query('TRUNCATE analytics_results'));

  const get = async () => {
    const res = await fetch(url, { headers: { authorization: `Bearer ${token}` } });
    return { status: res.status, body: await res.json() };
  };

  test('membalas hasil analisis terbaru -> 200', async () => {
    await db.query(
      `INSERT INTO analytics_results (data_source, payload, generated_at) VALUES
         ('asli', $1, '2026-12-05T01:00:00Z'), ('contoh', '{"topKebaya":[]}', '2026-12-01T01:00:00Z')`,
      [PAYLOAD],
    );
    assert.deepEqual(await get(), {
      status: 200,
      body: { status: 'success', data: { ...PAYLOAD, dataSource: 'asli', generatedAt: '2026-12-05T01:00:00.000Z' } },
    });
  });

  test('belum ada hasil analisis -> 404 NOT_FOUND', async () => {
    assert.deepEqual(await get(), {
      status: 404,
      body: { status: 'fail', code: 'NOT_FOUND', message: 'Belum ada hasil analisis' },
    });
  });
});
