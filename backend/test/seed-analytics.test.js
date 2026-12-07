const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseAnalytics } = require('../scripts/seed-analytics');

const valid = () => ({
  dataSource: 'asli',
  period: { from: '2026-06-01', to: '2026-11-08' },
  topKebaya: [{ code: 'BSO0015', name: 'BSO0015', count: 7 }],
  busyPeriods: [{ label: 'Wisuda UBB (25 Okt)', month: '2026-10', count: 41 }],
  recommendations: ['Siapkan kebaya terlaris menjelang wisuda'],
});

test('format notebook DS diterima; dataSource dipisah dari payload', () => {
  const { dataSource, payload } = parseAnalytics(valid());
  assert.equal(dataSource, 'asli');
  assert.deepEqual(Object.keys(payload).sort(), ['busyPeriods', 'period', 'recommendations', 'topKebaya']);
});

test('saran dari data bukan asli ditolak', () => {
  assert.throws(() => parseAnalytics({ ...valid(), dataSource: 'campuran' }), /recommendations/);
  assert.equal(parseAnalytics({ ...valid(), dataSource: 'contoh', recommendations: [] }).dataSource, 'contoh');
});

test('lebih dari 5 kebaya, kunci asing, dan periode terbalik ditolak', () => {
  const six = Array.from({ length: 6 }, (_, i) => ({ code: `K${i}`, name: `K${i}`, count: 1 }));
  assert.throws(() => parseAnalytics({ ...valid(), topKebaya: six }), /topKebaya/);
  assert.throws(() => parseAnalytics({ ...valid(), extra: 1 }), /extra/);
  assert.throws(() => parseAnalytics({ ...valid(), period: { from: '2026-11-08', to: '2026-06-01' } }), /period/);
});
