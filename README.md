# Kebaya Booking

Website pemesanan dan pengecekan ketersediaan kebaya untuk UMKM **Sewa Kebaya By Ariegunarti**, Pangkalpinang (Tim A26-CS010, Capstone Asah 2026).

## Masalah dan pengguna

Selama ini pemesanan dicatat manual di spreadsheet dan lewat chat WhatsApp. Owner harus memeriksa sendiri apakah sebuah kebaya masih kosong pada tanggal yang diminta, termasuk hari ambil, pengembalian, dan laundry. Menjelang wisuda, satu kebaya mudah dipesan dua orang untuk tanggal yang bertabrakan.

- **Pelanggan:** melihat katalog, mengecek kebaya yang tersedia untuk tanggal pemakaian, mendapat perkiraan ukuran dari lingkar dada, lalu mengirim pengajuan sewa.
- **Admin/owner:** mengelola katalog, mencatat status pengajuan (DP, lunas, diserahkan, dikembalikan), melihat tanda pengajuan ganda, serta membaca analisis riwayat pemesanan, prediksi jumlah pemesanan, dan ringkasan AI.

Di luar cakupan: pembayaran online, chatbot WhatsApp, dan data pribadi pelanggan sungguhan.

## Situs live

| Bagian | Alamat |
| --- | --- |
| Website | https://sewakebaya-by-ariegunarti.netlify.app |
| Backend API | https://backend-kebaya-booking.onrender.com/api/v1 (cek: `/health`, dokumentasi yang bisa dicoba: `/docs`) |
| Layanan model | https://kebaya-booking.onrender.com (cek: `/v1/health`, dokumentasi: `/docs`, butuh header `X-API-Key`) |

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

## Library

| Bagian | Library utama |
| --- | --- |
| Frontend | React 18, React Router 6, Axios, lucide-react (ikon); Vite 6 dan Tailwind CSS 3 untuk build dan styling |
| Backend | Express 5, Joi (validasi), pg (PostgreSQL), jsonwebtoken dan bcryptjs (login admin), express-rate-limit, cors |
| Layanan model | FastAPI, uvicorn, pydantic, pandas, numpy, scikit-learn, joblib, python-dotenv |
| Notebook dan tes model | Jupyter Notebook, matplotlib, openpyxl, pytest, httpx |

Versi persis ada di `frontend/package.json`, `backend/package.json`, dan `ml-service/requirements*.txt` (versi Python dikunci, lihat [ml-service/README.md](ml-service/README.md) bagian 2). Backend memanggil Gemini dan layanan model dengan `fetch` bawaan Node.js, tanpa SDK tambahan.

## Struktur folder

| Folder | Isi | Penjelasan lebih lanjut |
| --- | --- | --- |
| `frontend/` | Website pelanggan dan admin | [frontend/README.md](frontend/README.md) |
| `backend/` | REST API, skema database, skrip seed | bagian "Menjalankan di lokal" di bawah |
| `ml-service/` | Perkiraan ukuran, model prediksi, dan evaluasinya | [ml-service/README.md](ml-service/README.md) |
| `notebooks/` | Analisis riwayat pemesanan dan penyiapan dataset | |
| `data/clean/` | Dataset bersih tanpa data pribadi, kamus data | [data/clean/README_data.md](data/clean/README_data.md) |
| `docs/` | Kontrak API, ringkasan AI, panduan admin dan customer, mockup | |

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

## Perbandingan model prediksi

Model memprediksi jumlah pemesanan per minggu dari jumlah hari wisuda di minggu itu (`n_acara`). Evaluasinya bergulir: untuk setiap minggu uji, model dilatih memakai semua minggu sebelumnya lalu memprediksi minggu itu. Ada 13 minggu uji mulai 10 Agustus 2026, semuanya dari data asli.

| Model | MAE | RMSE | MAE minggu biasa | MAE minggu wisuda |
| --- | --- | --- | --- | --- |
| Pembanding: rata-rata minggu sebelumnya | 13,52 | 26,52 | 3,37 | 47,36 |
| Pembanding: sama dengan minggu lalu | 11,92 | 20,44 | 3,90 | 38,67 |
| Ridge | 7,48 | 14,85 | 1,85 | 26,21 |
| **Random Forest (dipakai)** | **7,23** | 15,86 | 1,90 | 25,00 |

Random Forest dipilih karena MAE-nya paling kecil; aturan "pilih MAE terkecil" ditetapkan sebelum evaluasi. Selisihnya dengan Ridge kecil, dan keduanya memangkas MAE sekitar 40% dibanding pembanding terbaik. RMSE Ridge sedikit lebih kecil karena Random Forest meleset lebih jauh pada minggu 2 November yang memuat 4 wisuda sekaligus; RMSE menghukum meleset besar lebih berat, sedangkan pemilihan memakai MAE. Setelah dipilih, model dilatih ulang pada semua 23 minggu data asli. Analisis kesalahan dan cara menjalankan ulang ada di [ml-service/README.md](ml-service/README.md) bagian 4.

Berkas model (`model.joblib`, `metrics.json`, kalender wisuda `event_days.json`, dan tabel ukuran `size_table.json`) juga tersedia di [Google Drive](https://drive.google.com/drive/folders/1WrBHFSqjK0NyU0xazhP-1z15oGaqGbSF), lengkap dengan cara memuatnya.

## Batasan

- **Prediksi jumlah pemesanan** adalah perkiraan awal karena data asli masih terbatas: sekitar lima bulan, dengan hanya empat minggu wisuda. Rata-rata model meleset sekitar 7 pemesanan per minggu (MAE 7,2 pada evaluasi bergulir dengan data asli), dan sekitar 25 pada minggu wisuda. Untuk bulan di luar periode data asli, respons memuat catatan bahwa angkanya hanya gambaran kasar. Wisuda yang belum dicatat di `ml-service/config/event_days.json` tidak ikut terhitung.
- **Perkiraan ukuran** dihitung dari tabel lingkar dada milik butik (S 82–90, M 91–98, L 99–105, XL di atas 105 cm), bukan model yang dilatih. Hasilnya rekomendasi awal; ukuran pasti dikonfirmasi admin, bisa lewat fitting.
- **Jadwal** baru terkunci setelah admin mencatat DP. Sebelum itu, beberapa pelanggan bisa mengajukan kebaya dan tanggal yang sama; admin melihat tanda pengajuan ganda. Saat DP dicatat, pengajuan lain yang masih menunggu dan bertabrakan otomatis ditolak, dan database menolak DP kedua yang bertabrakan.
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
