# Kebaya Booking

Website pemesanan dan pengecekan ketersediaan kebaya untuk UMKM **Sewa Kebaya By Ariegunarti**, Pangkalpinang (Tim A26-CS010, Capstone Asah 2026).

## Masalah dan pengguna

Selama ini pemesanan dicatat manual di spreadsheet dan lewat chat WhatsApp. Owner harus memeriksa sendiri apakah sebuah kebaya masih kosong pada tanggal yang diminta, termasuk hari ambil, pengembalian, dan laundry. Menjelang wisuda, satu kebaya mudah dipesan dua orang untuk tanggal yang bertabrakan.

- **Pelanggan:** melihat katalog, mengecek kebaya yang tersedia untuk tanggal pemakaian, mendapat perkiraan ukuran dari lingkar dada, tinggi, dan berat badan, lalu mengirim pengajuan sewa.
- **Admin/owner:** mengelola katalog, mencatat status pengajuan (DP, lunas, diserahkan, dikembalikan), melihat tanda pengajuan ganda, serta membaca analisis riwayat pemesanan, prediksi jumlah pemesanan, dan ringkasan AI.

Di luar cakupan: pembayaran online, chatbot WhatsApp, dan data pribadi pelanggan sungguhan.

## Situs live

| Bagian | Alamat |
| --- | --- |
| Website | https://sewakebaya-by-ariegunarti.netlify.app |
| Backend API | https://backend-kebaya-booking.onrender.com/api/v1 (cek: `/health`) |
| Layanan model | https://kebaya-booking.onrender.com (cek: `/v1/health`) |

Backend dan layanan model memakai paket gratis Render, jadi keduanya tidur saat lama tidak dipakai. Permintaan pertama setelah tidur bisa butuh sekitar 30 detik, dan layanan model sekitar 1 menit. Selama layanan model belum siap, cek ketersediaan tetap jalan tanpa perkiraan ukuran.

## Arsitektur

```
Browser ──▶ frontend/ (React + Vite + Tailwind, Netlify)
              │ Axios
              ▼
           backend/ (Express + Joi, Render) ──▶ PostgreSQL (Neon)
              ├──▶ ml-service/ (FastAPI, Render): perkiraan ukuran dan prediksi
              └──▶ Gemini: ringkasan AI untuk admin (hanya dari backend)
```

Kontrak API ada di [docs/api-contract.md](docs/api-contract.md). Rincian ringkasan AI ada di [docs/ai-summary.md](docs/ai-summary.md).

## Struktur folder

| Folder | Isi | Penjelasan lebih lanjut |
| --- | --- | --- |
| `frontend/` | Website pelanggan dan admin | [frontend/README.md](frontend/README.md) |
| `backend/` | REST API, skema database, skrip seed | bagian "Menjalankan di lokal" di bawah |
| `ml-service/` | Perkiraan ukuran, model prediksi, dan evaluasinya | [ml-service/README.md](ml-service/README.md) |
| `notebooks/` | Analisis riwayat pemesanan dan penyiapan dataset | |
| `data/clean/` | Dataset bersih tanpa data pribadi, kamus data | [data/clean/README_data.md](data/clean/README_data.md) |
| `docs/` | Kontrak API, ringkasan AI, mockup | |

## Menjalankan di lokal

Butuh Node.js 20.6 atau lebih baru, PostgreSQL, dan Python 3.11 (untuk layanan model).

**1. Database**

```bash
createdb kebaya
psql -d kebaya -f backend/db/schema.sql
```

`schema.sql` sudah memuat semua migrasi. File di `backend/db/migrations/` hanya untuk database lama yang dibuat sebelum migrasi itu ada.

**2. Backend** (dari folder `backend/`)

```bash
npm ci
cp .env.example .env          # isi DATABASE_URL dan JWT_SECRET
npm run seed:admin -- <username> <password>
npm run dev                   # http://localhost:3000/api/v1
npm test                      # tes database jalan jika TEST_DATABASE_URL diisi
```

Hasil analisis dari notebook dimasukkan dengan `npm run seed:analytics -- <path ke analytics_results.json>`.

**3. Layanan model** (dari folder `ml-service/`): lihat [ml-service/README.md](ml-service/README.md) bagian 5. Tanpa layanan model, backend tetap jalan; cek ketersediaan hanya tidak menampilkan perkiraan ukuran.

**4. Frontend** (dari folder `frontend/`)

```bash
npm ci
cp .env.example .env.local    # VITE_API_BASE_URL=http://localhost:3000/api/v1
npm run dev                   # http://localhost:5173
```

Untuk ringkasan AI, isi `GEMINI_API_KEY` di `backend/.env`. Kunci ini hanya disimpan di backend, tidak pernah di frontend.

## Data asli dan data contoh

- **Data asli:** 277 catatan pemesanan Juni sampai November 2026 dari spreadsheet UMKM. Yang pasti berasal dari spreadsheet hanya tanggal pemakaian dan kode kebaya; nama pelanggan tidak dibawa ke dataset.
- **Data contoh:** 1.363 baris buatan tim untuk melengkapi kolom yang tidak ada di sumber. Setiap baris ditandai di kolom `asal_data` (`asli` atau `contoh`).
- Model prediksi dievaluasi pada data asli. Rekomendasi stok di halaman analisis hanya dibuat dari data asli, dan halaman admin selalu menampilkan label sumber data.
- Repositori, notebook, dan materi demo tidak memuat nama, nomor telepon, atau data pribadi pelanggan. Pengajuan uji memakai nama dan nomor buatan.

Rincian sumber, kolom, dan aturan pembuatan data contoh ada di [data/clean/README_data.md](data/clean/README_data.md).

## Batasan

- **Prediksi jumlah pemesanan** adalah perkiraan awal karena data asli masih terbatas: sekitar lima bulan, dengan hanya empat minggu wisuda. Rata-rata model meleset sekitar 7 pemesanan per minggu (MAE 7,2 pada evaluasi bergulir dengan data asli), dan sekitar 25 pada minggu wisuda. Untuk bulan di luar periode data asli, respons memuat catatan bahwa angkanya hanya gambaran kasar. Wisuda yang belum dicatat di `ml-service/config/event_days.json` tidak ikut terhitung.
- **Perkiraan ukuran** dihitung dari tabel lingkar dada milik butik (S 82–90, M 91–98, L 99–105, XL di atas 105 cm), bukan model yang dilatih. Hasilnya rekomendasi awal; ukuran pasti dikonfirmasi admin, bisa lewat fitting.
- **Ukuran kebaya** dicatat satu per kebaya. Kebaya yang cocok untuk dua ukuran (mis. S–M) tetap tampil, hanya urutannya lebih bawah untuk ukuran yang tidak sama persis.
- **Jadwal** baru terkunci setelah admin mencatat DP. Sebelum itu, beberapa pelanggan bisa mengajukan kebaya dan tanggal yang sama; admin melihat tanda pengajuan ganda, dan database menolak DP kedua yang bertabrakan.
- **Masa sewa** dihitung H-1 sampai H+1 dari tanggal pemakaian, ditambah 2 hari laundry.
- Ini prototype untuk demonstrasi dan validasi bersama owner, bukan sistem operasional.

## Anggota

| Nama | Peran |
| --- | --- |
| Arjuanto | Full-stack (ketua): backend, database, kontrak API, deployment |
| David Balbo | Full-stack: halaman pelanggan |
| Diva Oryza Sativa | Full-stack: halaman admin |
| Muhammad Ilham | AI Engineer: layanan model dan ringkasan AI |
| Noera Fitriyana | Data Scientist: dataset |
| Syahidah Azzahro | Data Scientist: analisis riwayat pemesanan |
