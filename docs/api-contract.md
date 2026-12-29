# Kontrak API — Sewa Kebaya By Ariegunarti (A26-CS010)

Status: **DRAFT v0.12** — perlu disepakati FS (Arjuanto, Diva, David) dan AE (Ilham) sebelum pengembangan, sesuai jadwal Minggu 1 (23–29 Nov 2026).

Dokumen ini mencakup dua kontrak:

1. **Backend REST API (Express)** — dipanggil website (React + Axios).
2. **Layanan model (FastAPI)** — dipanggil **hanya oleh backend**, bukan oleh website.

```
Website (React) ──Axios──▶ Backend Express /api/v1 ──▶ PostgreSQL (Neon)
                                    │
                                    ├──▶ Layanan model FastAPI (Render)  → perkiraan ukuran, prediksi
                                    └──▶ API AI generatif (Gemini)       → ringkasan temuan
```

---

## 1. Konvensi umum

| Hal | Aturan |
|---|---|
| Base URL backend | `https://<backend>.onrender.com/api/v1` |
| Format | JSON (`Content-Type: application/json`), kecuali `GET /kebaya/:id/foto` yang mengembalikan file gambar |
| Tanggal | `YYYY-MM-DD`, tanpa jam. "Hari ini" selalu dihitung di zona Asia/Jakarta, **bukan** dari jam server (server Render memakai UTC, 7 jam di belakang WIB) |
| Waktu | ISO 8601, mis. `2026-12-01T10:15:00+07:00` |
| Nama field | `camelCase` |
| ID | integer |
| Autentikasi admin | Header `Authorization: Bearer <token>` (JWT, berlaku 8 jam) |
| Validasi | Schema validation (Joi) di setiap endpoint yang menerima input |

### 1.1 Format respons sukses

```json
{
  "status": "success",
  "message": "Pengajuan berhasil dikirim",
  "data": { }
}
```

### 1.2 Format respons gagal

```json
{
  "status": "fail",
  "code": "VALIDATION_ERROR",
  "message": "Data yang dikirim tidak valid",
  "errors": [
    { "field": "ld", "message": "Lingkar dada harus angka antara 60 dan 150" }
  ]
}
```

- `status`: `"fail"` untuk kesalahan dari sisi klien (4xx), `"error"` untuk kesalahan server/layanan (5xx).
- `code`: kode mesin, dipakai website untuk memilih pesan/tampilan.
- `message`: pesan dalam bahasa Indonesia yang **boleh langsung ditampilkan** ke pengguna.
- `errors`: hanya ada untuk `VALIDATION_ERROR`.
- `data`: opsional, detail tambahan yang dibutuhkan UI saat error (mis. `data.conflictWith` saat mencatat DP, `data.lastSummary` saat ringkasan AI gagal).
- Tidak ada field lain di level atas selain `status`, `code`, `message`, `errors`, dan `data`.
- Semua isian teks di semua endpoint ditolak (`400`, pesan "… berisi karakter yang tidak diizinkan") jika berisi karakter kontrol, mis. NUL. Baris baru dan tab hanya boleh di `description` kebaya dan `adminNote` (sejak v0.10).

### 1.3 Daftar kode error

| HTTP | `code` | Kapan |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Input kosong, salah format, atau di luar rentang |
| 401 | `UNAUTHORIZED` | Token tidak ada / salah / kedaluwarsa, atau login gagal |
| 404 | `NOT_FOUND` | Kebaya / pengajuan / ringkasan / hasil analisis tidak ditemukan |
| 409 | `KEBAYA_NOT_AVAILABLE` | Kebaya sudah terkonfirmasi DP pada periode yang tumpang tindih, atau kebaya nonaktif |
| 409 | `INVALID_STATUS_TRANSITION` | Urutan status salah (mis. pengembalian sebelum penyerahan), atau penyerahan sebelum tanggal ambil |
| 409 | `DUPLICATE_CODE` | Kode kebaya sudah dipakai |
| 429 | `TOO_MANY_ATTEMPTS` | Login gagal 5 kali dari IP yang sama dalam 15 menit, atau lebih dari 10 `POST /bookings` dari IP yang sama dalam 1 jam |
| 500 | `INTERNAL_ERROR` | Kesalahan tak terduga di backend |
| 502 | `ML_SERVICE_ERROR` | Layanan model membalas error / tidak bisa dihubungi |
| 503 | `AI_UNAVAILABLE` | API AI generatif gagal (key salah, layanan down) |
| 503 | `AI_QUOTA_EXCEEDED` | Kuota API AI generatif habis (masalah di sisi server, bukan kesalahan pengguna) |
| 504 | `ML_TIMEOUT` / `AI_TIMEOUT` | Layanan model / AI terlalu lama membalas |

---

## 2. Model data

### 2.1 Kebaya

```json
{
  "id": 12,
  "code": "KB-012",
  "name": "Kebaya Kutubaru Hijau Sage",
  "category": "kebaya",
  "sizes": ["M", "L"],
  "photoUrl": "/kebaya/12/foto?v=1795572000",
  "description": "Brokat, cocok untuk wisuda",
  "isActive": true,
  "createdAt": "2026-11-25T09:00:00+07:00",
  "updatedAt": "2026-11-25T09:00:00+07:00"
}
```

| Field | Tipe | Aturan |
|---|---|---|
| `code` | string | wajib, unik, maks 20 karakter, hanya huruf, angka, dan tanda hubung di antaranya (mis. `KB-012-A`, `BCAO066`), disimpan huruf besar. Satu kode untuk satu potong fisik; potong lain dari model yang sama diberi kode sendiri, mis. `KB-012-A` dan `KB-012-B` (§8 no. 3) |
| `name` | string | wajib, 2–100 karakter, berisi minimal satu huruf atau angka |
| `category` | enum | `kebaya` \| `kemeja_couple` |
| `sizes` | array enum | wajib, minimal satu dari `XS` \| `S` \| `M` \| `L` \| `XL` \| `XXL` \| `XXXL` \| `ALL_SIZE`. Semua ukuran yang cocok untuk potong ini, mis. `["M", "L"]` untuk kebaya M–L (§8 no. 7). Disimpan dan dikembalikan urut dari `XS` sampai `ALL_SIZE` tanpa dobel, apa pun urutan kirimannya |
| `photo` | string | hanya di request admin, tidak pernah ada di respons. Isi file foto sebagai data URL base64, mis. `data:image/jpeg;base64,/9j/4AAQ...`. Wajib saat tambah, opsional saat ubah (tidak dikirim berarti foto lama tetap dipakai). Hanya JPEG, PNG, atau WebP, maks 2 MB. Website sebaiknya mengecilkan foto lebih dulu (mis. sisi terpanjang 1200 px) |
| `photoUrl` | string | hanya di respons, dibuat backend. Jalur foto relatif terhadap base URL backend; website menyambungnya dengan base URL yang sama dengan Axios. `v` adalah `updatedAt` dalam detik, supaya browser memuat ulang foto setelah kebaya diubah |
| `description` | string | opsional, maks 500 |
| `isActive` | boolean | default `true`; kebaya nonaktif tidak tampil di sisi customer |

### 2.2 Pengajuan (Booking)

```json
{
  "id": 45,
  "customerName": "Sinta",
  "customerContact": "081200000000",
  "useDate": "2026-12-20",
  "eventPurpose": "wisuda",
  "ld": 93,
  "tb": 158,
  "bb": 52,
  "estimatedSize": "M",
  "sizeTableVersion": "owner-1",
  "kebaya": { "id": 12, "code": "KB-012", "name": "Kebaya Kutubaru Hijau Sage" },
  "status": "pending",
  "needsFitting": null,
  "rentalPeriod": { "start": "2026-12-19", "end": "2026-12-23" },
  "dpAmount": null,
  "dpPaidAt": null,
  "paidOffAt": null,
  "handedOverAt": null,
  "returnedAt": null,
  "adminNote": null,
  "hasDuplicate": false,
  "duplicateWith": [],
  "createdAt": "2026-12-01T10:15:00+07:00",
  "updatedAt": "2026-12-01T10:15:00+07:00"
}
```

| Field | Aturan validasi |
|---|---|
| `customerName` | wajib, 2–100 karakter, hanya huruf (termasuk huruf beraksen), spasi, titik, koma, apostrof, dan tanda hubung, minimal satu huruf. Angka ditolak, jadi data uji memakai nama seperti `UJI Satu` |
| `customerContact` | wajib, nomor WhatsApp 9–15 digit angka tanpa spasi, tanda hubung, atau `+` (sama dengan cek di form pelanggan). Pengajuan lama yang tersimpan sebelum v0.10 bisa berisi kontak dengan format lain atau `null`. Saat demo hanya diisi data contoh |
| `useDate` | wajib, format tanggal valid, **tidak boleh hari ini atau lampau** dan **paling lambat 365 hari setelah hari ini** (dibandingkan dengan tanggal hari ini di Asia/Jakarta) |
| `eventPurpose` | wajib, enum: `wisuda` \| `kartini` \| `pernikahan` \| `lamaran` \| `lainnya` |
| `ld` (lingkar dada, cm) | wajib, angka 60–150 |
| `tb` (tinggi badan, cm) | wajib, angka 130–200 |
| `bb` (berat badan, kg) | wajib, angka 30–150 |
| `kebayaId` | wajib, kebaya aktif |

> Rentang LD/TB/BB di atas adalah **batas kewajaran input**, bukan tabel ukuran. Perkiraan ukuran tetap berasal dari tabel ukuran di layanan model.

### 2.3 Status pengajuan

```
pending ──▶ dp_paid ──▶ paid_off ──▶ handed_over ──▶ returned
   │           │            │
   └──▶ rejected   └────────────┴──▶ cancelled
```

| `status` | Label di UI | Memblokir ketersediaan? |
|---|---|---|
| `pending` | Menunggu | Tidak (hanya ditandai jika ganda) |
| `rejected` | Ditolak | Tidak |
| `dp_paid` | DP tercatat | **Ya** |
| `paid_off` | Lunas | **Ya** |
| `handed_over` | Diserahkan | **Ya** |
| `returned` | Dikembalikan | **Ya** (sampai akhir jeda laundry) |
| `cancelled` | Dibatalkan | Tidak |

Transisi selain panah di atas → `409 INVALID_STATUS_TRANSITION`.

`cancelled` bisa dicatat dari `dp_paid` dan, sejak v0.12, dari `paid_off`, selama kebaya belum diserahkan. Periode sewanya langsung terbuka lagi; `dpAmount`, `dpPaidAt`, dan `paidOffAt` tetap tersimpan sebagai riwayat. Pengembalian dana tidak dicatat sistem.

`handed_over` paling cepat dicatat pada tanggal ambil (`rentalPeriod.start`, Asia/Jakarta), baik dengan `at` maupun waktu sekarang; lebih awal → `409 INVALID_STATUS_TRANSITION` dengan pesan berisi tanggal ambil (sejak v0.11).

### 2.4 Aturan masa sewa dan ketersediaan

- `rentalPeriod.start = useDate − RENTAL_DAYS_BEFORE` (default 1 hari)
- `rentalPeriod.end   = useDate + RENTAL_DAYS_AFTER + LAUNDRY_DAYS` (default 1 + 2 hari)
- Ketiga angka adalah **variabel lingkungan** backend. Dikonfirmasi owner (28 Nov 2026): kebaya diambil H-1 dan dikembalikan H+1, laundry dan cek 2–3 hari. `LAUNDRY_DAYS` memakai batas bawah (2) supaya sistem tidak menolak tanggal yang masih bisa dilayani; kalau laundry ternyata butuh 3 hari, admin menolak pengajuan yang terlalu mepet secara manual.
- Kebaya **tidak tersedia** untuk `useDate` X jika ada pengajuan berstatus pemblokir pada kebaya yang sama yang `rentalPeriod`-nya tumpang tindih dengan `rentalPeriod` dari X (`startA <= endB AND startB <= endA`).
- **Pengajuan ganda**: dua atau lebih pengajuan `pending` untuk kebaya yang sama dengan periode tumpang tindih → `hasDuplicate: true`, `duplicateWith` berisi ID pengajuan lainnya.
- Saat DP dicatat, backend memeriksa ulang tumpang tindih **di dalam satu transaksi database** (dengan row lock pada kebaya), sehingga dua pencatatan DP bersamaan tidak bisa sama-sama berhasil.
- Di transaksi yang sama, semua pengajuan `pending` lain pada kebaya yang sama dengan periode tumpang tindih diubah menjadi `rejected` dengan `adminNote` "Otomatis ditolak: kebaya sudah DP untuk pengajuan #ID"; catatan admin yang sudah ada disambung di belakangnya ("... Catatan sebelumnya: ..."), tidak ditimpa. Pengajuan di luar periode itu tidak tersentuh.

---

## 3. Endpoint publik (customer)

### `GET /health`

Cek backend hidup (juga untuk "membangunkan" Render sebelum demo).

**200**
```json
{ "status": "success", "data": { "db": "ok", "mlService": "ok" } }
```
`mlService` bernilai `"down"` jika layanan model tidak membalas — endpoint tetap 200.

---

### `GET /kebaya/available`

Daftar kebaya tersedia pada tanggal pemakaian + perkiraan ukuran.

**Query**

| Param | Wajib | Contoh |
|---|---|---|
| `useDate` | ya | `2026-12-20` |
| `ld` | ya | `93` |
| `tb` | ya | `158` |
| `bb` | ya | `52` |
| `category` | tidak | `kebaya` |

**200**
```json
{
  "status": "success",
  "message": "Ditemukan 14 kebaya tersedia",
  "data": {
    "useDate": "2026-12-20",
    "rentalPeriod": { "start": "2026-12-19", "end": "2026-12-23" },
    "sizeEstimate": {
      "available": true,
      "size": "M",
      "inRange": true,
      "message": "Rekomendasi awal ukuran M berdasarkan tabel ukuran butik. Ukuran pasti dikonfirmasi admin, bisa lewat fitting"
    },
    "kebaya": [
      {
        "id": 12,
        "code": "KB-012",
        "name": "Kebaya Kutubaru Hijau Sage",
        "category": "kebaya",
        "sizes": ["M", "L"],
        "photoUrl": "/kebaya/12/foto?v=1795572000",
        "sizeMatch": true
      }
    ]
  }
}
```

- `kebaya` diurutkan: `sizeMatch: true` dulu.
- `sizeMatch` bernilai `true` jika `sizeEstimate.size` ada di `sizes` kebaya atau `sizes` berisi `ALL_SIZE`, `false` jika tidak, dan `null` jika `sizeEstimate.size` bernilai `null` (layanan model gagal atau ukuran di luar tabel).
- Jika layanan model gagal/timeout, endpoint **tetap 200**: `sizeEstimate` = `{ "available": false, "size": null, "inRange": null, "message": "Perkiraan ukuran sedang tidak tersedia, silakan hubungi admin untuk fitting" }` dan `sizeMatch` = `null`. Ketersediaan tidak bergantung pada model.
- Jika di luar tabel ukuran: `inRange: false`, `size: null`, `message` meminta customer menghubungi admin / fitting.

**Error**: `400 VALIDATION_ERROR`

---

### `GET /kebaya/:id`

Detail satu kebaya aktif. **404** jika tidak ada atau nonaktif.

---

### `GET /kebaya/:id/foto`

Mengembalikan file foto kebaya (bukan JSON), dengan `Content-Type` sesuai jenis file: `image/jpeg`, `image/png`, atau `image/webp`. Website memakainya langsung di `<img src>` lewat `photoUrl`.

- Tanpa login, juga untuk kebaya nonaktif, karena tag `<img>` tidak bisa mengirim token admin. Foto kebaya bukan data pribadi.
- `Cache-Control: public, max-age=31536000, immutable`. Aman karena `photoUrl` berubah setiap kali kebaya diubah.
- **404** `NOT_FOUND` (format error 1.2) jika kebaya tidak ada.

---

### `POST /bookings`

Kirim pengajuan pemesanan.

**Request**
```json
{
  "customerName": "Sinta",
  "customerContact": "081200000000",
  "useDate": "2026-12-20",
  "eventPurpose": "wisuda",
  "ld": 93,
  "tb": 158,
  "bb": 52,
  "kebayaId": 12
}
```

**201**
```json
{
  "status": "success",
  "message": "Pengajuan berhasil dikirim. Admin akan meninjau pengajuan Anda.",
  "data": {
    "id": 45,
    "status": "pending",
    "useDate": "2026-12-20",
    "rentalPeriod": { "start": "2026-12-19", "end": "2026-12-23" },
    "kebaya": { "id": 12, "code": "KB-012", "name": "Kebaya Kutubaru Hijau Sage" },
    "estimatedSize": "M"
  }
}
```

**Error**
- `400 VALIDATION_ERROR` — data kosong/tidak masuk akal (lihat 2.2)
- `404 NOT_FOUND` — `kebayaId` tidak ada
- `409 KEBAYA_NOT_AVAILABLE` — kebaya sudah DP pada periode tumpang tindih atau nonaktif (mencegah kirim langsung lewat API)
- `429 TOO_MANY_ATTEMPTS` — lebih dari 10 pengajuan dari IP yang sama dalam 1 jam (batasnya dari `BOOKING_RATE_LIMIT`, §7). Semua percobaan dihitung, termasuk yang berhasil dan yang ditolak validasi, karena yang dicegah adalah banjir pengajuan palsu. Pesan: "Terlalu banyak pengajuan dari perangkat ini. Coba lagi dalam 1 jam."

`estimatedSize` diisi backend dari layanan model, dan `tableVersion` dari respons yang sama disimpan sebagai `sizeTableVersion`. Keduanya `null` jika model gagal (pengajuan tetap tersimpan).

---

## 4. Endpoint admin

Semua endpoint di bawah `/admin/*` wajib header `Authorization: Bearer <token>`; tanpa token → `401 UNAUTHORIZED`.

### `POST /auth/login`

**Request**
```json
{ "username": "admin", "password": "••••••" }
```

**200**
```json
{
  "status": "success",
  "message": "Login berhasil",
  "data": { "token": "eyJhbGci...", "expiresIn": 28800, "admin": { "id": 1, "username": "admin" } }
}
```

**401** `UNAUTHORIZED` — pesan generik "Username atau password salah" (tidak membedakan mana yang salah).

**429** `TOO_MANY_ATTEMPTS` — setelah 5 kali login **gagal** dari IP yang sama dalam 15 menit (login yang berhasil tidak dihitung):
```json
{ "status": "fail", "code": "TOO_MANY_ATTEMPTS", "message": "Terlalu banyak percobaan login. Coba lagi dalam 15 menit." }
```
Catatan implementasi: pasang `express-rate-limit` hanya di route ini dengan `skipSuccessfulRequests: true`. Di Render, atur `trust proxy` di Express (mulai dari `1`, lalu pastikan `req.ip` menampilkan IP pengguna). Tanpa itu semua request terlihat datang dari IP proxy Render, sehingga satu penyerang bisa mengunci login untuk semua orang, termasuk admin.

Akun admin dibuat lewat seed database; tidak ada endpoint registrasi.

### `GET /auth/me`

Cek token masih berlaku. **200** → data admin; **401** jika tidak.

---

### Katalog

| Method | Path | Fungsi |
|---|---|---|
| GET | `/admin/kebaya?isActive=&category=&q=` | Semua kebaya, termasuk nonaktif. `q` cari di kode/nama |
| GET | `/admin/kebaya/:id` | Detail |
| POST | `/admin/kebaya` | Tambah (body: field di 2.1 kecuali `id`, `photoUrl`, `createdAt`, `updatedAt`; `photo` wajib) → **201** |
| PUT | `/admin/kebaya/:id` | Ubah (body sama dengan POST, tapi `photo` opsional: tidak dikirim berarti foto lama tetap dipakai) → **200** |
| PATCH | `/admin/kebaya/:id/active` | Aktifkan/nonaktifkan, body `{ "isActive": false }` → **200** |

Tidak ada DELETE: kebaya hanya dinonaktifkan agar riwayat pengajuan tetap utuh.
Error: `400 VALIDATION_ERROR`, `404 NOT_FOUND`, `409 DUPLICATE_CODE`.
Foto yang bukan JPEG/PNG/WebP atau lebih dari 2 MB, termasuk yang ditolak karena body request terlalu besar, dijawab `400 VALIDATION_ERROR` dengan `field: "photo"`.

---

### Pengajuan

#### `GET /admin/bookings`

| Query | Contoh | Keterangan |
|---|---|---|
| `status` | `pending` | boleh koma: `pending,dp_paid` |
| `kebayaId` | `12` | |
| `from`, `to` | `2026-12-01` | filter `useDate`; `to` tidak boleh sebelum `from` |
| `hasDuplicate` | `true` | hanya yang ditandai ganda |
| `page`, `limit` | `1`, `20` | default 1 dan 20, maks 100 |

**200**
```json
{
  "status": "success",
  "data": {
    "bookings": [ { "...": "objek Booking (2.2)" } ],
    "pagination": { "page": 1, "limit": 20, "total": 37 }
  }
}
```

#### `GET /admin/bookings/:id`

Detail satu pengajuan (objek Booking lengkap). **404** jika tidak ada.

#### `PATCH /admin/bookings/:id/fitting`

```json
{ "needsFitting": true, "adminNote": "Cek lingkar pinggang saat fitting" }
```
Hanya untuk status `pending` atau `dp_paid`; selain itu `409 INVALID_STATUS_TRANSITION`.

#### `PATCH /admin/bookings/:id/status`

Ubah status. Isi body tergantung status tujuan:

| `status` tujuan | Body tambahan | Catatan |
|---|---|---|
| `dp_paid` | `dpAmount` (wajib, > 0), `paidAt` (opsional, default sekarang) | **Cek ulang tumpang tindih dalam transaksi**; bentrok → `409 KEBAYA_NOT_AVAILABLE` |
| `paid_off` | `paidAt` (opsional) | |
| `handed_over` | `at` (opsional) | Paling cepat pada tanggal ambil (`rentalPeriod.start`); lebih awal → `409 INVALID_STATUS_TRANSITION` (sejak v0.11) |
| `returned` | `at` (opsional) | |
| `rejected` | `adminNote` (opsional) | dari `pending` |
| `cancelled` | `adminNote` (opsional) | dari `dp_paid` atau `paid_off` (sejak v0.12) |

Tanggal `paidAt`/`at` (Asia/Jakarta) tidak boleh setelah hari ini dan tidak boleh sebelum tanggal tahap sebelumnya: pengajuan dibuat untuk `dp_paid`, `dpPaidAt` untuk `paid_off`, `paidOffAt` untuk `handed_over`, `handedOverAt` untuk `returned` (sejak v0.10).

Contoh:
```json
{ "status": "dp_paid", "dpAmount": 50000 }
```

**200** → objek Booking terbaru.
**409 KEBAYA_NOT_AVAILABLE** (contoh skenario double booking):
```json
{
  "status": "fail",
  "code": "KEBAYA_NOT_AVAILABLE",
  "message": "KB-012 sudah terkonfirmasi DP untuk pengajuan #44 pada 19–23 Des 2026. DP tidak dapat dicatat.",
  "data": { "conflictWith": [44] }
}
```

---

### Analisis, prediksi, ringkasan AI

#### `GET /admin/analytics`

Hasil analisis riwayat pemesanan dari tim DS: baris terbaru di tabel `analytics_results`, yang di-*seed* dari output notebook DS (format disepakati dengan Noera/Syahidah). Angka sengaja tidak dihitung ulang dari `bookings`, supaya sama dengan angka di notebook DS. Karena datanya statis, endpoint ini tidak menerima filter.

**200**
```json
{
  "status": "success",
  "data": {
    "dataSource": "asli",
    "period": { "from": "2026-06-01", "to": "2026-11-08" },
    "topKebaya": [ { "code": "KB-012", "name": "Kebaya Kutubaru Hijau Sage", "count": 18 } ],
    "busyPeriods": [ { "label": "Wisuda Oktober", "month": "2026-10", "count": 41 } ],
    "recommendations": [ "Buka pemesanan lebih awal menjelang wisuda Oktober" ],
    "generatedAt": "2026-12-05T08:00:00+07:00"
  }
}
```
- `dataSource`: `asli` \| `contoh` \| `campuran` — wajib tampil di UI (aturan label data).
- `recommendations` hanya diisi jika `dataSource` = `asli`; selain itu `[]`. Rekomendasi bisnis tidak boleh disusun dari data buatan tim (aturan Asah). Ini termasuk ukuran, karena lingkar dada di dataset dibuat tim DS (§8 no. 4).

**404** `NOT_FOUND` jika belum ada hasil analisis.

#### `GET /admin/predictions?targetMonth=2026-12`

`targetMonth` wajib berformat `YYYY-MM`, antara `2020-01` dan 12 bulan setelah bulan ini (Asia/Jakarta). Aturan yang sama berlaku untuk `POST /admin/ai-summaries` (sejak v0.10).

Backend meneruskan ke layanan model `POST /v1/predict/demand` dan mengembalikan responsnya apa adanya di `data` (arti tiap field: §5).

**200**
```json
{
  "status": "success",
  "data": {
    "targetMonth": "2026-12",
    "model": { "name": "random_forest", "version": "1.0.0", "maeValidasi": 7.228 },
    "dataSource": "asli",
    "totalPredicted": 121.8,
    "sizeBreakdown": "tidak_tersedia",
    "note": "Bulan ini di luar periode data asli UMKM. Angkanya dihitung dari pola minggu biasa ditambah wisuda yang sudah diketahui dari owner: Wisuda Poltekkes (2 Desember), Wisuda Stipol (12 Desember), Wisuda Unmuh (29 Desember). Wisuda lain yang belum tercatat tidak ikut terhitung. Anggap sebagai gambaran kasar.",
    "predictions": [
      { "size": "TOTAL", "predictedCount": 121.8 }
    ]
  }
}
```
Halaman admin menampilkan angka ini sebagai perkiraan, bukan angka pasti: `totalPredicted` bersama `maeValidasi` (mis. "sekitar 122 pemesanan, rata-rata meleset ±7 per minggu"), label `dataSource`, dan isi `note`, yang wajib tampil jika tidak `null`. Tidak ada angka per ukuran (`sizeBreakdown` `tidak_tersedia`, §5), jadi baris `TOTAL` tidak ditampilkan sebagai ukuran.
**502 ML_SERVICE_ERROR / 504 ML_TIMEOUT** — halaman admin tetap terbuka dan menampilkan `message` ("Prediksi sedang tidak tersedia").

#### `POST /admin/ai-summaries`

Buat ringkasan temuan baru. Backend menyusun prompt terstruktur dari hasil `GET /admin/analytics` dan `GET /admin/predictions`, memanggil API AI generatif, lalu **menyimpan hasilnya ke database**. Ringkasan wajib menyebut asal data (`dataSource`) dan tidak boleh memuat rekomendasi bisnis selain isi `recommendations` (yang hanya ada untuk data asli).

**Request**
```json
{ "targetMonth": "2026-12" }
```

**201**
```json
{
  "status": "success",
  "message": "Ringkasan berhasil dibuat",
  "data": {
    "id": 7,
    "summary": "Permintaan tertinggi terjadi saat wisuda Oktober...",
    "provider": "gemini",
    "model": "gemini-3.5-flash-lite",
    "input": { "targetMonth": "2026-12" },
    "createdAt": "2026-12-10T14:00:00+07:00"
  }
}
```

**Error** — selalu menyertakan ringkasan terakhir yang tersimpan (jika ada) agar UI tetap punya isi:
```json
{
  "status": "error",
  "code": "AI_TIMEOUT",
  "message": "Layanan AI sedang lambat. Menampilkan ringkasan terakhir.",
  "data": { "lastSummary": { "id": 6, "summary": "...", "createdAt": "2026-12-08T10:00:00+07:00" } }
}
```
Kode: `503 AI_QUOTA_EXCEEDED`, `503 AI_UNAVAILABLE`, `504 AI_TIMEOUT`. Percobaan yang gagal juga dicatat di riwayat dengan `status: "failed"`. `lastSummary` bernilai `null` jika belum pernah ada ringkasan berhasil, dan kalimat "Menampilkan ringkasan terakhir." hanya ada di `message` jika `lastSummary` terisi.

#### `GET /admin/ai-summaries?page=&limit=`

Riwayat ringkasan (terbaru dulu), termasuk yang gagal. `page` dan `limit` sama dengan `GET /admin/bookings`: default 1 dan 20, maks 100.

**200**
```json
{
  "status": "success",
  "data": {
    "summaries": [
      {
        "id": 8,
        "status": "failed",
        "summary": null,
        "provider": "gemini",
        "model": "gemini-3.5-flash-lite",
        "input": { "targetMonth": "2026-12" },
        "errorCode": "AI_TIMEOUT",
        "createdAt": "2026-12-10T14:05:00+07:00"
      },
      {
        "id": 7,
        "status": "success",
        "summary": "Permintaan tertinggi terjadi saat wisuda Oktober...",
        "provider": "gemini",
        "model": "gemini-3.5-flash-lite",
        "input": { "targetMonth": "2026-12" },
        "errorCode": null,
        "createdAt": "2026-12-10T14:00:00+07:00"
      }
    ],
    "pagination": { "page": 1, "limit": 20, "total": 2 }
  }
}
```
- `status`: `success` | `failed`. Untuk `failed`, `summary` bernilai `null` dan `errorCode` berisi kode error `POST` di atas; untuk `success`, `errorCode` bernilai `null`.

#### `GET /admin/ai-summaries/latest`

Ringkasan berhasil terakhir; isi `data` sama dengan respons **201** `POST`. **404** jika belum pernah ada.

---

## 5. Kontrak layanan model (FastAPI) — internal backend ↔ AE

Base URL: `https://<ml-service>.onrender.com`. Dipanggil hanya oleh backend. Semua jalur berawalan `/v1`, dan semua kecuali `/v1/health` wajib header `X-API-Key` (disimpan di env kedua layanan).

**Format respons.** Respons sukses dikirim polos, tanpa amplop `status`/`data` seperti di 1.1. Respons gagal memakai amplop error 1.2 (`status`, `code`, `message`, dan `errors` untuk `VALIDATION_ERROR`); handler 422 bawaan FastAPI di-*override* menjadi `400 VALIDATION_ERROR`. Perbedaan ini disengaja: layanan ini internal dan hanya dibaca backend.

| HTTP | `code` | Kapan |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Input kosong, salah format, atau di luar rentang |
| 401 | `UNAUTHORIZED` | `X-API-Key` hilang atau salah |
| 500 | `INTERNAL_ERROR` | Kesalahan tak terduga di layanan model |
| 503 | `MODEL_UNAVAILABLE` | Hanya `POST /v1/predict/demand`: model prediksi belum dilatih atau gagal dimuat, dan jawaban tiruan dimatikan (`ALLOW_STUB=false`) |

Backend tidak meneruskan kode-kode ini ke website. Semua kegagalan layanan model, termasuk `401`, dipetakan ke `502 ML_SERVICE_ERROR` atau `504 ML_TIMEOUT`, atau ke perilaku cadangan di §3. `401` dari layanan model berarti `ML_API_KEY` salah konfigurasi, jadi dicatat di log backend. Kalau diteruskan apa adanya, website akan mengira token admin kedaluwarsa.

**Timeout dan cold start.** Timeout dari backend tetap **10 detik**, tanpa retry. Supaya panggilan tidak kena *cold start* Render (±50 detik), backend memanggil `GET /v1/health` saat backend start dan setiap 10 menit selama backend hidup, tanpa menunggu hasilnya dan mengabaikan error. Render menidurkan layanan setelah 15 menit tanpa request, jadi ping ini menjaga layanan model tetap bangun selama backend bangun. Panggilan yang tetap kena cold start (mis. tepat setelah backend bangun) gagal dengan anggun sesuai §3 dan §4. Sebelum demo, buka `GET /health` backend beberapa menit lebih awal.

### `GET /v1/health`

Tanpa `X-API-Key`.
```json
{ "status": "ok", "models": { "sizeEstimator": "owner-1", "demand": "1.0.0" } }
```
`sizeEstimator` berisi versi tabel ukuran yang dipakai. `demand` berisi versi model prediksi, atau `stub` / `belum-ada-model` kalau model belum dilatih, dan `gagal-dimuat` kalau file model rusak. Backend cukup memeriksa bahwa layanan membalas (`mlService` di §3), tidak membaca nilai-nilai ini.

### `POST /v1/size-estimate`

Berbasis aturan tabel ukuran dari owner (§8 no. 2), bukan model terlatih. Yang dipakai hanya lingkar dada:

| Ukuran | Lingkar dada (cm) |
|---|---|
| `S` | 82–90 |
| `M` | 91–98 |
| `L` | 99–105 |
| `XL` | di atas 105 (106–150) |

LD dibulatkan setengah ke atas ke cm bulat sebelum dicocokkan (mis. 90,5 jadi 91, yaitu `M`). LD di bawah 82 berada di luar tabel. `tb` dan `bb` tetap divalidasi tapi tidak dipakai tabel ini.

**Request**
```json
{ "ld": 93, "tb": 158, "bb": 52 }
```

**200**
```json
{ "size": "M", "inRange": true, "message": "Rekomendasi awal ukuran M berdasarkan tabel ukuran butik. Ukuran pasti dikonfirmasi admin, bisa lewat fitting", "tableVersion": "owner-1" }
```
Di luar tabel:
```json
{ "size": null, "inRange": false, "message": "Ukuran di luar tabel, silakan hubungi admin untuk fitting", "tableVersion": "owner-1" }
```
`tableVersion` adalah versi tabel ukuran yang dipakai: `owner-1` untuk tabel owner di atas, sedangkan `sementara-1` adalah tabel asumsi tim sebelum v0.6. Backend menyimpan nilainya di `bookings.size_table_version`, supaya pengajuan yang dihitung dengan tabel lama bisa dikenali.

**400 VALIDATION_ERROR** jika nilai kosong, bukan angka, atau di luar rentang kewajaran di 2.2.

### `POST /v1/predict/demand`

**Request**
```json
{ "targetMonth": "2026-12" }
```

**Cara angka dihitung.** Data asli hanya mencakup 1 Jun–8 Nov 2026: per bulan hanya ±5 titik data, per minggu 23. Karena itu model dilatih **per minggu** (minggu mulai Senin), hanya dengan data asli. Data contoh tidak dipakai melatih karena membuat MAE naik dari 7,2 ke 24. Angka bulanan adalah jumlah prediksi mingguan untuk minggu-minggu yang **hari Kamisnya** jatuh di `targetMonth`, sehingga tiap minggu terhitung tepat sekali, di bulan yang memuat sebagian besar harinya. Contoh: wisuda Poltekkes 2 Des 2026 jatuh di minggu 30 Nov–6 Des. Dengan aturan Senin minggu itu masuk November, padahal sebagian besar harinya di Desember. Angka per ukuran tidak disediakan, hanya total: lingkar dada di semua baris dataset, termasuk baris asli, dibuat tim DS, jadi pecahan per ukuran hanya simulasi (§8 no. 4).

Bentuk request boleh bertambah, bentuk response di bawah dipertahankan. Fitur model adalah jumlah hari wisuda dalam minggu itu, dari kalender wisuda yang dikonfirmasi owner. Kalender ini disimpan di layanan model (`ml-service/config/event_days.json`: 7 tanggal historis dan 4 jadwal mendatang), jadi request tetap hanya `targetMonth`.

**200**
```json
{
  "targetMonth": "2026-12",
  "model": { "name": "random_forest", "version": "1.0.0", "maeValidasi": 7.228 },
  "dataSource": "asli",
  "totalPredicted": 121.8,
  "sizeBreakdown": "tidak_tersedia",
  "note": "Bulan ini di luar periode data asli UMKM. Angkanya dihitung dari pola minggu biasa ditambah wisuda yang sudah diketahui dari owner: Wisuda Poltekkes (2 Desember), Wisuda Stipol (12 Desember), Wisuda Unmuh (29 Desember). Wisuda lain yang belum tercatat tidak ikut terhitung. Anggap sebagai gambaran kasar.",
  "predictions": [
    { "size": "TOTAL", "predictedCount": 121.8 }
  ]
}
```

| Field | Arti |
|---|---|
| `totalPredicted`, `predictedCount` | Perkiraan jumlah pemesanan pada bulan itu, desimal 1 digit |
| `model.maeValidasi` | Rata-rata selisih prediksi **mingguan** pada data uji. `null` jika belum ada model terlatih |
| `dataSource` | Asal data latih: `asli` \| `contoh` \| `campuran` |
| `sizeBreakdown` | `tidak_tersedia`: angka tidak dipecah per ukuran, jadi `predictions` hanya berisi satu baris `{ "size": "TOTAL", ... }` yang ditampilkan sebagai total, bukan sebagai ukuran. Sejak v0.6 model selalu memakai nilai ini (§8 no. 4). `proporsi_historis`: angka per ukuran dibagi dari proporsi ukuran di data latih; tidak dipakai selama lingkar dada di dataset buatan tim DS. `tiruan`: model belum dilatih dan angkanya contoh, tidak boleh dipakai saat demo |
| `note` | Untuk bulan di luar periode data asli: wisuda mana yang ikut dihitung, atau bahwa belum ada jadwal wisuda yang diketahui. `null` untuk bulan di dalam periode data asli. Saat `sizeBreakdown` = `tiruan`, berisi peringatan jawaban tiruan. Halaman admin wajib menampilkannya |

---

## 6. Tabel database (ringkas)

| Tabel | Kolom utama |
|---|---|
| `admins` | id, username (unik), password_hash, created_at |
| `kebaya` | id, code (unik), name, category, sizes (`text[]`, minimal satu ukuran), photo (bytea, isi file foto), photo_type (`image/jpeg` \| `image/png` \| `image/webp`), description, is_active, created_at, updated_at |
| `bookings` | id, kebaya_id (FK), customer_name, customer_contact, use_date, event_purpose, ld, tb, bb, estimated_size, size_table_version, status, needs_fitting, rental_start, rental_end, dp_amount, dp_paid_at, paid_off_at, handed_over_at, returned_at, admin_note, created_at, updated_at |
| `analytics_results` | id, data_source, payload (JSONB), generated_at |
| `ai_summaries` | id, status (`success`/`failed`), summary, provider, model, input (JSONB), error_code, created_at |

DDL lengkap: [`backend/db/schema.sql`](../backend/db/schema.sql).

Kolom `kebaya.photo` hanya dibaca oleh `GET /kebaya/:id/foto`. Query daftar dan detail kebaya tidak mengambil kolom ini supaya tetap ringan.

Index: `bookings (kebaya_id, rental_start, rental_end)` untuk cek tumpang tindih.

Anti double booking juga dijaga di database: constraint `bookings_no_overlap` (EXCLUDE GiST, butuh ekstensi `btree_gist`) menolak dua pengajuan berstatus pemblokir pada kebaya yang sama dengan masa sewa tumpang tindih. Backend memetakan SQLSTATE `23P01` ke `409 KEBAYA_NOT_AVAILABLE` dan `23505` pada `kebaya.code` ke `409 DUPLICATE_CODE`.

Tipe kolom: `use_date`, `rental_start`, dan `rental_end` bertipe `date` (tanpa jam dan zona waktu) supaya hitungan H-1/H+1 dan jeda laundry tidak bergeser karena selisih UTC dan WIB. Kolom waktu (`*_at`) bertipe `timestamptz`.

---

## 7. Variabel lingkungan backend

| Nama | Contoh |
|---|---|
| `DATABASE_URL` | `postgres://...` (Neon) |
| `JWT_SECRET` | — |
| `CORS_ORIGIN` | `https://<frontend>.netlify.app` |
| `ML_SERVICE_URL`, `ML_API_KEY` | — |
| `GEMINI_API_KEY` | — |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` (dipakai backend jika kosong) |
| `RENTAL_DAYS_BEFORE` / `RENTAL_DAYS_AFTER` / `LAUNDRY_DAYS` | `1` / `1` / `2` |
| `ML_TIMEOUT_MS` / `AI_TIMEOUT_MS` | `10000` / `20000` |
| `BOOKING_RATE_LIMIT` | `10` (batas `POST /bookings` per IP per jam; bawaan 10 jika kosong) |

Tidak ada API key di kode atau repositori.

---

## 8. Pertanyaan terbuka

Status per v0.6.

| No | Pertanyaan | Status |
|---|---|---|
| 1 | **Kontak customer** untuk fitting dan DP | Diterapkan: field `customerContact` (2.2), wajib sejak v0.10. Saat demo hanya diisi data contoh; tidak boleh ada kontak pelanggan asli di repositori atau video demo |
| 2 | **Tabel ukuran** | Dijawab owner (28 Nov 2026): lingkar dada S 82–90, M 91–98, L 99–105, XL di atas 105 cm. Diterapkan sebagai `tableVersion: "owner-1"` (§5), menggantikan tabel asumsi tim `sementara-1`. Kolom `perkiraan_ukuran` di dataset final DS (28 Nov) sudah dihitung ulang dengan tabel owner dan sudah dicek AE: rentangnya persis sama |
| 3 | **Masa sewa & jeda laundry** | Dijawab owner (28 Nov 2026): diambil H-1, dikembalikan H+1, laundry dan cek 2–3 hari; satu kode = satu potong, dan kebaya tidak bisa disewa lagi sebelum dilaundry. Dipakai `1 / 1 / 2` (§2.4). Di data asli, 49 baris (26 pasang: 25 pada 4–8 Nov, 1 pada 17 Okt) mencatat kode yang sama disewa lagi pada hari yang sama atau dalam 2–4 hari. Menurut owner itu salah catat: kebaya ditukar saat pengambilan, tapi catatannya tidak diperbarui. Jadi constraint `bookings_no_overlap` per `kebaya_id` sesuai kenyataan. Diputuskan: tiap potong fisik dicatat sebagai kebaya sendiri (mis. `KB-012-A`, `KB-012-B`), tanpa kolom stok, jadi skema dan aturan ketersediaan tidak berubah. Efeknya, kebaya yang punya dua potong tampil dua kali di katalog |
| 4 | **Satuan prediksi** | Diterapkan: model mingguan, dijumlah per bulan (§5). Sejak v0.6, minggu masuk ke bulan tempat hari Kamisnya jatuh, dan fitur model adalah jumlah hari wisuda per minggu dari kalender wisuda owner. Angka per ukuran tidak disediakan (`sizeBreakdown: "tidak_tersedia"`): lingkar dada di semua baris dataset, termasuk baris asli, dibuat tim DS (README data DS), jadi pecahan per ukuran hanya simulasi |
| 5 | **Format output analisis DS** | Diterapkan: tetap lewat tabel `analytics_results`, tidak dihitung dari `bookings` (§4) |
| 6 | **Foto kebaya** | Diubah di v0.5: admin mengunggah file foto (field `photo`), disimpan di database Neon, dan ditampilkan lewat `GET /kebaya/:id/foto`. `schema.sql`, migrasi Neon, dan endpoint katalog admin menyusul |
| 7 | **Ukuran XS/XXXL dan rentang ukuran** | Diputuskan: XS dan XXXL ditambahkan ke enum ukuran (2.1), supaya customer XS/XXXL bisa mendapat `sizeMatch: true` dan perkiraan ukurannya bisa disimpan. Diubah di v0.9: satu potong bisa cocok untuk beberapa ukuran (rentang di dataset DS, mis. `S-M`), jadi admin mencatat semuanya di `sizes`, mis. `["S", "M"]`, dan customer S maupun M mendapat `sizeMatch: true`. Satu kode tetap satu potong (§8 no. 3), jadi ketersediaan tidak berubah. Sejak v0.6, tabel owner hanya menghasilkan perkiraan S–XL; XS, XXL, dan XXXL tetap boleh dipakai sebagai ukuran kebaya |

## Riwayat perubahan

| Versi | Tanggal | Perubahan |
|---|---|---|
| 0.1 | 2026-11-24 | Draft awal dari Project Plan |
| 0.2 | 2026-11-24 | "Hari ini" dihitung di Asia/Jakarta dan kolom tanggal bertipe `date`; batas percobaan login (`429 TOO_MANY_ATTEMPTS`); format error diseragamkan (`data` opsional, `conflictWith` pindah ke `data`, `AI_QUOTA_EXCEEDED` jadi 503) |
| 0.3 | 2026-11-24 | Skema database di `backend/db/schema.sql`; constraint anti tumpang tindih di level database |
| 0.4 | 2026-11-25 | Review AE (Ilham): prediksi mingguan dijumlah per bulan (`totalPredicted`, `sizeBreakdown`, `note`, `model.maeValidasi`); `tableVersion` perkiraan ukuran disimpan di `bookings.size_table_version`; layanan model memakai `/v1/health`, format respons dan kode error-nya ditulis eksplisit, dan diping tiap 10 menit untuk menghindari cold start; `recommendations` hanya untuk data asli; filter `from`/`to` analisis dihapus; aturan `sizeMatch` untuk `ALL_SIZE`; field opsional `customerContact`; status pertanyaan terbuka diperbarui |
| 0.5 | 2026-11-26 | Foto kebaya diunggah admin sebagai data URL base64 (field `photo`, JPEG/PNG/WebP, maks 2 MB) dan disimpan di database (`kebaya.photo` dan `kebaya.photo_type`, menggantikan `photo_url`); `photoUrl` kini dibuat backend dan menunjuk ke endpoint baru `GET /kebaya/:id/foto`. Layanan model, dari review PR #20: `sizeBreakdown` `tidak_tersedia` dengan baris `TOTAL`, dan `503 MODEL_UNAVAILABLE`. Review AE (Ilham) di PR #37: contoh `/v1/health` disesuaikan dengan kode, tabel ukuran adalah asumsi tim, masa sewa `1 / 1 / 2` dikonfirmasi owner, dan dua pertanyaan terbuka baru yang langsung diputuskan: satu kode kebaya untuk satu potong fisik, serta ukuran XS dan XXXL tanpa ukuran rentang |
| 0.6 | 2026-11-28 | Jawaban owner: tabel ukuran berbasis lingkar dada (S 82–90, M 91–98, L 99–105, XL di atas 105) menggantikan tabel asumsi tim, dengan `tableVersion` `owner-1`; masa sewa diambil H-1 dan dikembalikan H+1, laundry 2–3 hari, `LAUNDRY_DAYS` tetap 2; satu kode = satu potong, dan 49 baris tumpang tindih di data asli adalah salah catat. Review AE (Ilham) di PR #40: bulan prediksi dihitung dari hari Kamis; fitur jumlah hari wisuda per minggu dari kalender owner (`event_days.json`); contoh respons dari model final (`random_forest`, MAE 7,2, data asli); arti `note` diperjelas; prediksi hanya total (`tidak_tersedia`) karena lingkar dada di dataset dibuat tim DS, sehingga contoh `recommendations` juga tidak lagi memakai ukuran |
| 0.7 | 2026-11-30 | Ringkasan AI (#33): variabel `GEMINI_MODEL` (§7, bawaan `gemini-3.5-flash-lite`); bentuk respons `GET /admin/ai-summaries` (`summaries` dengan `status` dan `errorCode` per item, ditambah `pagination`) dan `GET /admin/ai-summaries/latest`; `lastSummary` bernilai `null` jika belum ada ringkasan berhasil |
| 0.8 | 2026-12-08 | Batas pengajuan: `POST /bookings` maksimal 10 per IP per jam (`429 TOO_MANY_ATTEMPTS`), bisa diubah lewat `BOOKING_RATE_LIMIT` (§7, saran AE di PR #79) |
| 0.9 | 2026-12-12 | Satu kebaya bisa punya beberapa ukuran: field `size` diganti `sizes` (daftar, minimal satu, §2.1); `sizeMatch` bernilai `true` jika perkiraan ukuran ada di daftar itu (§3); kolom `kebaya.sizes` bertipe `text[]` (§6, migrasi `0003-kebaya-banyak-ukuran.sql`). Satu kode tetap satu potong (§8 no. 3 dan 7) |
| 0.10 | 2026-12-15 | Temuan uji live, validasi server disamakan dengan form dan diperketat: `customerContact` wajib nomor WhatsApp 9–15 digit (sebelumnya opsional teks bebas); `customerName` hanya huruf dan tanda baca nama; `useDate` paling lambat 365 hari ke depan (tahun 9999 sebelumnya membuat 500); kode kebaya hanya huruf, angka, tanda hubung, dan nama kebaya minimal 2 karakter berisi huruf/angka (§2.1); karakter kontrol ditolak di semua isian teks (§1.2, NUL sebelumnya membuat 500); filter `to` tidak boleh sebelum `from`; `paidAt`/`at` tidak boleh setelah hari ini atau sebelum tahap sebelumnya; `targetMonth` antara 2020-01 dan 12 bulan ke depan |
| 0.11 | 2026-12-19 | Temuan uji: penyerahan (`handed_over`) baru bisa dicatat mulai tanggal ambil (`rentalPeriod.start`, H-1), baik dengan `at` maupun waktu sekarang; lebih awal → `409 INVALID_STATUS_TRANSITION` dengan pesan berisi tanggal ambil (§2.3, §4). Pengembalian tetap tidak boleh sebelum penyerahan, jadi ikut tidak bisa dicatat sebelum tanggal ambil |
| 0.12 | 2026-12-29 | Masukan owner saat demo (#86): pengajuan `paid_off` bisa dibatalkan (`cancelled`) selama kebaya belum diserahkan, sehingga periodenya terbuka lagi (§2.3, §4) |
