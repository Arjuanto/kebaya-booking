// Spesifikasi OpenAPI backend (#87), diringkas dari docs/api-contract.md bagian 1–4.
// Kontrak tetap acuan utama; test/openapi.test.js memastikan setiap rute Express tercantum di sini.

const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema) => ({ content: { 'application/json': { schema } } });
const ok = (data) =>
  json({ type: 'object', properties: { status: { example: 'success' }, message: { type: 'string' }, data } });
const fail = (description) => ({ description, ...json(ref('Error')) });
const id = { name: 'id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } };
const q = (name, schema, extra = {}) => ({ name, in: 'query', schema, ...extra });
const date = { type: 'string', format: 'date', example: '2026-12-20' };
const month = { type: 'string', pattern: '^\\d{4}-\\d{2}$', example: '2026-12' };
const page = [q('page', { type: 'integer', minimum: 1, default: 1 }), q('limit', { type: 'integer', minimum: 1, maximum: 100, default: 20 })];
const pagination = { type: 'object', properties: { page: { type: 'integer' }, limit: { type: 'integer' }, total: { type: 'integer' } } };
const admin = { security: [{ bearerAuth: [] }] };

const E400 = fail('VALIDATION_ERROR');
const E401 = fail('UNAUTHORIZED');
const E404 = fail('NOT_FOUND');

const kebayaInput = {
  type: 'object',
  required: ['code', 'name', 'category', 'sizes'],
  properties: {
    code: { type: 'string', maxLength: 20, example: 'KB-012' },
    name: { type: 'string', minLength: 2, maxLength: 100, example: 'Kebaya Kutubaru Hijau Sage' },
    category: ref('Category'),
    sizes: { type: 'array', minItems: 1, items: ref('Size'), example: ['M', 'L'] },
    description: { type: 'string', maxLength: 500, nullable: true },
    isActive: { type: 'boolean', default: true },
    photo: { type: 'string', description: 'Data URL base64 JPEG/PNG/WebP, maks 2 MB. Wajib saat tambah.', example: 'data:image/jpeg;base64,/9j/4AAQ...' },
  },
};

const summary = {
  type: 'object',
  properties: {
    id: { type: 'integer' },
    summary: { type: 'string' },
    provider: { type: 'string', example: 'gemini' },
    model: { type: 'string' },
    input: { type: 'object', properties: { targetMonth: month } },
    createdAt: { type: 'string', format: 'date-time' },
  },
};

const aiError = (code) => ({
  description: code,
  ...json({
    allOf: [ref('Error'), { type: 'object', properties: { data: { type: 'object', properties: { lastSummary: { ...summary, nullable: true } } } } }],
  }),
});

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'Backend - Sewa Kebaya By Ariegunarti',
    version: '1.0.0',
    description:
      'REST API untuk website (Capstone Asah 2026, tim A26-CS010). Acuan lengkap: docs/api-contract.md. ' +
      'Endpoint admin: login lewat POST /auth/login, lalu tempel token di tombol Authorize.',
  },
  servers: [{ url: '/api/v1' }],
  tags: [{ name: 'Publik' }, { name: 'Auth' }, { name: 'Admin: katalog' }, { name: 'Admin: pengajuan' }, { name: 'Admin: analisis dan AI' }],
  paths: {
    '/health': {
      get: {
        tags: ['Publik'],
        summary: 'Cek backend, database, dan layanan model',
        responses: { 200: { description: 'Selalu 200; komponen yang mati bernilai "down"', ...ok({ type: 'object', properties: { db: { enum: ['ok', 'down'] }, mlService: { enum: ['ok', 'down'] } } }) } },
      },
    },
    '/kebaya/available': {
      get: {
        tags: ['Publik'],
        summary: 'Kebaya tersedia pada tanggal pemakaian, dengan perkiraan ukuran',
        parameters: [
          q('useDate', date, { required: true, description: 'Besok sampai 365 hari lagi (Asia/Jakarta)' }),
          q('ld', { type: 'number', minimum: 60, maximum: 150, example: 93 }, { required: true, description: 'Lingkar dada (cm)' }),
          q('tb', { type: 'number', minimum: 130, maximum: 200, example: 158 }, { required: true, description: 'Tinggi badan (cm)' }),
          q('bb', { type: 'number', minimum: 30, maximum: 150, example: 52 }, { required: true, description: 'Berat badan (kg)' }),
          q('category', ref('Category')),
        ],
        responses: {
          200: {
            description: 'Tetap 200 walau layanan model gagal (sizeEstimate.available = false)',
            ...ok({
              type: 'object',
              properties: {
                useDate: date,
                rentalPeriod: ref('RentalPeriod'),
                sizeEstimate: {
                  type: 'object',
                  properties: { available: { type: 'boolean' }, size: { ...ref('Size'), nullable: true }, inRange: { type: 'boolean', nullable: true }, message: { type: 'string' } },
                },
                kebaya: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      id: { type: 'integer' }, code: { type: 'string' }, name: { type: 'string' }, category: ref('Category'),
                      sizes: { type: 'array', items: ref('Size') }, photoUrl: { type: 'string' }, sizeMatch: { type: 'boolean', nullable: true },
                    },
                  },
                },
              },
            }),
          },
          400: E400,
        },
      },
    },
    '/kebaya/{id}': {
      get: { tags: ['Publik'], summary: 'Detail kebaya aktif', parameters: [id], responses: { 200: { description: 'OK', ...ok(ref('Kebaya')) }, 404: E404 } },
    },
    '/kebaya/{id}/foto': {
      get: {
        tags: ['Publik'],
        summary: 'File foto kebaya (bukan JSON), juga untuk kebaya nonaktif',
        parameters: [id],
        responses: {
          200: { description: 'Gambar', content: { 'image/jpeg': {}, 'image/png': {}, 'image/webp': {} } },
          404: E404,
        },
      },
    },
    '/bookings': {
      post: {
        tags: ['Publik'],
        summary: 'Kirim pengajuan pemesanan',
        description: 'Maks 10 pengajuan per IP per jam. Mencoba endpoint ini di server live membuat pengajuan sungguhan.',
        requestBody: {
          required: true,
          ...json({
            type: 'object',
            required: ['customerName', 'customerContact', 'useDate', 'eventPurpose', 'ld', 'tb', 'bb', 'kebayaId'],
            properties: {
              customerName: { type: 'string', minLength: 2, maxLength: 100, example: 'UJI Satu', description: 'Huruf, spasi, titik, koma, apostrof, tanda hubung' },
              customerContact: { type: 'string', pattern: '^\\d{9,15}$', example: '081200000000' },
              useDate: date,
              eventPurpose: ref('EventPurpose'),
              ld: { type: 'number', minimum: 60, maximum: 150, example: 93 },
              tb: { type: 'number', minimum: 130, maximum: 200, example: 158 },
              bb: { type: 'number', minimum: 30, maximum: 150, example: 52 },
              kebayaId: { type: 'integer', example: 12 },
            },
          }),
        },
        responses: {
          201: {
            description: 'Tersimpan; estimatedSize null jika layanan model gagal',
            ...ok({
              type: 'object',
              properties: {
                id: { type: 'integer' }, status: { example: 'pending' }, useDate: date, rentalPeriod: ref('RentalPeriod'),
                kebaya: ref('KebayaRef'), estimatedSize: { ...ref('Size'), nullable: true },
              },
            }),
          },
          400: E400,
          404: E404,
          409: fail('KEBAYA_NOT_AVAILABLE'),
          429: fail('TOO_MANY_ATTEMPTS'),
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login admin, dapat token JWT 8 jam',
        requestBody: { required: true, ...json({ type: 'object', required: ['username', 'password'], properties: { username: { type: 'string' }, password: { type: 'string', format: 'password' } } }) },
        responses: {
          200: { description: 'OK', ...ok({ type: 'object', properties: { token: { type: 'string' }, expiresIn: { type: 'integer', example: 28800 }, admin: ref('Admin') } }) },
          400: E400,
          401: E401,
          429: fail('TOO_MANY_ATTEMPTS: 5 login gagal dari IP yang sama dalam 15 menit'),
        },
      },
    },
    '/auth/me': {
      get: { tags: ['Auth'], ...admin, summary: 'Cek token masih berlaku', responses: { 200: { description: 'OK', ...ok({ type: 'object', properties: { admin: ref('Admin') } }) }, 401: E401 } },
    },
    '/admin/kebaya': {
      get: {
        tags: ['Admin: katalog'], ...admin,
        summary: 'Semua kebaya, termasuk nonaktif',
        parameters: [q('isActive', { type: 'boolean' }), q('category', ref('Category')), q('q', { type: 'string' }, { description: 'Cari di kode atau nama' })],
        responses: { 200: { description: 'OK', ...ok({ type: 'object', properties: { kebaya: { type: 'array', items: ref('Kebaya') } } }) }, 400: E400, 401: E401 },
      },
      post: {
        tags: ['Admin: katalog'], ...admin,
        summary: 'Tambah kebaya (photo wajib)',
        requestBody: { required: true, ...json(kebayaInput) },
        responses: { 201: { description: 'Dibuat', ...ok(ref('Kebaya')) }, 400: E400, 401: E401, 409: fail('DUPLICATE_CODE') },
      },
    },
    '/admin/kebaya/{id}': {
      get: { tags: ['Admin: katalog'], ...admin, summary: 'Detail kebaya', parameters: [id], responses: { 200: { description: 'OK', ...ok(ref('Kebaya')) }, 401: E401, 404: E404 } },
      put: {
        tags: ['Admin: katalog'], ...admin,
        summary: 'Ubah kebaya (photo opsional; tidak dikirim berarti foto lama dipakai)',
        parameters: [id],
        requestBody: { required: true, ...json(kebayaInput) },
        responses: { 200: { description: 'OK', ...ok(ref('Kebaya')) }, 400: E400, 401: E401, 404: E404, 409: fail('DUPLICATE_CODE') },
      },
    },
    '/admin/kebaya/{id}/active': {
      patch: {
        tags: ['Admin: katalog'], ...admin,
        summary: 'Aktifkan atau nonaktifkan kebaya (tidak ada DELETE)',
        parameters: [id],
        requestBody: { required: true, ...json({ type: 'object', required: ['isActive'], properties: { isActive: { type: 'boolean' } } }) },
        responses: { 200: { description: 'OK', ...ok(ref('Kebaya')) }, 400: E400, 401: E401, 404: E404 },
      },
    },
    '/admin/bookings': {
      get: {
        tags: ['Admin: pengajuan'], ...admin,
        summary: 'Daftar pengajuan',
        parameters: [
          q('status', { type: 'string', example: 'pending,dp_paid' }, { description: 'Boleh beberapa, dipisah koma' }),
          q('kebayaId', { type: 'integer' }),
          q('from', date, { description: 'Filter useDate' }),
          q('to', date, { description: 'Tidak boleh sebelum from' }),
          q('hasDuplicate', { type: 'boolean' }),
          ...page,
        ],
        responses: { 200: { description: 'OK', ...ok({ type: 'object', properties: { bookings: { type: 'array', items: ref('Booking') }, pagination } }) }, 400: E400, 401: E401 },
      },
    },
    '/admin/bookings/{id}': {
      get: { tags: ['Admin: pengajuan'], ...admin, summary: 'Detail pengajuan', parameters: [id], responses: { 200: { description: 'OK', ...ok(ref('Booking')) }, 401: E401, 404: E404 } },
    },
    '/admin/bookings/{id}/fitting': {
      patch: {
        tags: ['Admin: pengajuan'], ...admin,
        summary: 'Tandai perlu fitting (hanya status pending atau dp_paid)',
        parameters: [id],
        requestBody: { required: true, ...json({ type: 'object', required: ['needsFitting'], properties: { needsFitting: { type: 'boolean' }, adminNote: { type: 'string', nullable: true } } }) },
        responses: { 200: { description: 'OK', ...ok(ref('Booking')) }, 400: E400, 401: E401, 404: E404, 409: fail('INVALID_STATUS_TRANSITION') },
      },
    },
    '/admin/bookings/{id}/status': {
      patch: {
        tags: ['Admin: pengajuan'], ...admin,
        summary: 'Ubah status pengajuan',
        description:
          'pending → dp_paid | rejected; dp_paid → paid_off | cancelled; paid_off → handed_over | cancelled; handed_over → returned. ' +
          'cancelled membuka lagi periode sewa kebaya; dpAmount, dpPaidAt, dan paidOffAt tetap tersimpan. ' +
          'Mencatat DP memeriksa ulang bentrok dalam satu transaksi dan menolak otomatis pengajuan pending lain yang tumpang tindih. ' +
          'paidAt/at tidak boleh setelah hari ini (Asia/Jakarta) atau sebelum tahap sebelumnya. ' +
          'handed_over paling cepat pada tanggal ambil (rentalPeriod.start); lebih awal → 409 INVALID_STATUS_TRANSITION.',
        parameters: [id],
        requestBody: {
          required: true,
          ...json({
            type: 'object',
            required: ['status'],
            properties: {
              status: { enum: ['dp_paid', 'paid_off', 'handed_over', 'returned', 'rejected', 'cancelled'] },
              dpAmount: { type: 'number', exclusiveMinimum: true, minimum: 0, description: 'Wajib untuk dp_paid' },
              paidAt: { ...date, description: 'Opsional untuk dp_paid dan paid_off' },
              at: { ...date, description: 'Opsional untuk handed_over dan returned' },
              adminNote: { type: 'string', description: 'Opsional untuk rejected dan cancelled' },
            },
            example: { status: 'dp_paid', dpAmount: 50000 },
          }),
        },
        responses: {
          200: { description: 'OK', ...ok(ref('Booking')) },
          400: E400,
          401: E401,
          404: E404,
          409: fail(
            'KEBAYA_NOT_AVAILABLE (data.conflictWith berisi ID pengajuan) atau INVALID_STATUS_TRANSITION ' +
              '(urutan status salah, atau penyerahan sebelum tanggal ambil)',
          ),
        },
      },
    },
    '/admin/analytics': {
      get: {
        tags: ['Admin: analisis dan AI'], ...admin,
        summary: 'Hasil analisis riwayat pemesanan dari notebook tim data',
        responses: {
          200: {
            description: 'OK',
            ...ok({
              type: 'object',
              properties: {
                dataSource: ref('DataSource'),
                period: { type: 'object', properties: { from: date, to: date } },
                topKebaya: { type: 'array', items: { type: 'object', properties: { code: { type: 'string' }, name: { type: 'string' }, count: { type: 'integer' } } } },
                busyPeriods: { type: 'array', items: { type: 'object', properties: { label: { type: 'string' }, month, count: { type: 'integer' } } } },
                recommendations: { type: 'array', items: { type: 'string' }, description: 'Hanya terisi jika dataSource = asli' },
                generatedAt: { type: 'string', format: 'date-time' },
              },
            }),
          },
          401: E401,
          404: E404,
        },
      },
    },
    '/admin/predictions': {
      get: {
        tags: ['Admin: analisis dan AI'], ...admin,
        summary: 'Prediksi jumlah pemesanan per bulan dari layanan model',
        parameters: [q('targetMonth', month, { required: true, description: '2020-01 sampai 12 bulan setelah bulan ini' })],
        responses: {
          200: {
            description: 'Diteruskan apa adanya dari layanan model (kontrak bagian 5)',
            ...ok({
              type: 'object',
              properties: {
                targetMonth: month,
                model: { type: 'object', properties: { name: { type: 'string' }, version: { type: 'string' }, maeValidasi: { type: 'number', example: 7.228 } } },
                dataSource: ref('DataSource'),
                totalPredicted: { type: 'number' },
                sizeBreakdown: { type: 'string', example: 'tidak_tersedia' },
                note: { type: 'string', nullable: true },
                predictions: { type: 'array', items: { type: 'object', properties: { size: { type: 'string' }, predictedCount: { type: 'number' } } } },
              },
            }),
          },
          400: E400,
          401: E401,
          502: fail('ML_SERVICE_ERROR'),
          504: fail('ML_TIMEOUT'),
        },
      },
    },
    '/admin/ai-summaries': {
      post: {
        tags: ['Admin: analisis dan AI'], ...admin,
        summary: 'Buat ringkasan temuan dengan AI generatif dan simpan ke riwayat',
        requestBody: { required: true, ...json({ type: 'object', required: ['targetMonth'], properties: { targetMonth: month } }) },
        responses: {
          201: { description: 'Dibuat', ...ok(summary) },
          400: E400,
          401: E401,
          503: aiError('AI_UNAVAILABLE atau AI_QUOTA_EXCEEDED'),
          504: aiError('AI_TIMEOUT'),
        },
      },
      get: {
        tags: ['Admin: analisis dan AI'], ...admin,
        summary: 'Riwayat ringkasan, terbaru dulu, termasuk yang gagal',
        parameters: page,
        responses: {
          200: {
            description: 'OK',
            ...ok({
              type: 'object',
              properties: {
                summaries: {
                  type: 'array',
                  items: {
                    allOf: [summary, { type: 'object', properties: { status: { enum: ['success', 'failed'] }, errorCode: { type: 'string', nullable: true } } }],
                  },
                },
                pagination,
              },
            }),
          },
          400: E400,
          401: E401,
        },
      },
    },
    '/admin/ai-summaries/latest': {
      get: { tags: ['Admin: analisis dan AI'], ...admin, summary: 'Ringkasan berhasil terakhir', responses: { 200: { description: 'OK', ...ok(summary) }, 401: E401, 404: E404 } },
    },
  },
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Error: {
        type: 'object',
        required: ['status', 'code', 'message'],
        properties: {
          status: { enum: ['fail', 'error'] },
          code: { type: 'string', example: 'VALIDATION_ERROR' },
          message: { type: 'string', example: 'Data yang dikirim tidak valid' },
          errors: { type: 'array', items: { type: 'object', properties: { field: { type: 'string' }, message: { type: 'string' } } } },
          data: { type: 'object' },
        },
      },
      Size: { type: 'string', enum: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'ALL_SIZE'] },
      Category: { type: 'string', enum: ['kebaya', 'kemeja_couple'] },
      EventPurpose: { type: 'string', enum: ['wisuda', 'kartini', 'pernikahan', 'lamaran', 'lainnya'] },
      DataSource: { type: 'string', enum: ['asli', 'contoh', 'campuran'] },
      RentalPeriod: { type: 'object', properties: { start: date, end: date } },
      Admin: { type: 'object', properties: { id: { type: 'integer' }, username: { type: 'string' } } },
      KebayaRef: { type: 'object', properties: { id: { type: 'integer' }, code: { type: 'string' }, name: { type: 'string' } } },
      Kebaya: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 12 },
          code: { type: 'string', example: 'KB-012' },
          name: { type: 'string', example: 'Kebaya Kutubaru Hijau Sage' },
          category: ref('Category'),
          sizes: { type: 'array', items: ref('Size') },
          photoUrl: { type: 'string', example: '/kebaya/12/foto?v=1795572000' },
          description: { type: 'string', nullable: true },
          isActive: { type: 'boolean' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      Booking: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          customerName: { type: 'string' },
          customerContact: { type: 'string', nullable: true },
          useDate: date,
          eventPurpose: ref('EventPurpose'),
          ld: { type: 'number' },
          tb: { type: 'number' },
          bb: { type: 'number' },
          estimatedSize: { ...ref('Size'), nullable: true },
          sizeTableVersion: { type: 'string', nullable: true },
          kebaya: ref('KebayaRef'),
          status: { enum: ['pending', 'rejected', 'dp_paid', 'paid_off', 'handed_over', 'returned', 'cancelled'] },
          needsFitting: { type: 'boolean', nullable: true },
          rentalPeriod: ref('RentalPeriod'),
          dpAmount: { type: 'integer', nullable: true },
          dpPaidAt: { type: 'string', nullable: true },
          paidOffAt: { type: 'string', nullable: true },
          handedOverAt: { type: 'string', nullable: true },
          returnedAt: { type: 'string', nullable: true },
          adminNote: { type: 'string', nullable: true },
          hasDuplicate: { type: 'boolean' },
          duplicateWith: { type: 'array', items: { type: 'integer' } },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
    },
  },
};
