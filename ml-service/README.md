# Layanan Model AI — Sistem Pemesanan Sewa Kebaya By Ariegunarti

Capstone Asah 2026 · Tim A26-CS010 · Jalur Next-Gen AI Engineer

Bagian ini mencakup model prediksi permintaan, layanan perkiraan ukuran, dan layanan
REST API yang dipanggil backend aplikasi. Seluruh isi folder `ml-service/`, notebook
`notebooks/eksplorasi_permintaan.ipynb`, serta prompt dan pemeriksaan ringkasan AI dikerjakan
oleh **Muhammad Ilham (AI Engineer)**. Website dan backend ada di folder `frontend/` dan
`backend/` di repositori yang sama.

## Pemenuhan checklist wajib AI Engineer

| Checklist wajib | Bagian | Bukti di repositori |
|---|---|---|
| Menjelaskan masalah, pengguna sasaran, dan cara masalah ditangani sebelum ada solusi | 1 | Wawancara owner, jawaban owner, dan catatan pemesanan asli |
| Model AI disesuaikan dengan keadaan data dari tim Data Science | 2 dan 4 | Dataset final tim DS; model dilatih dari data asli saja dengan fitur hari wisuda |
| Menerapkan preprocessing sebelum data dipakai model | 3 | `src/preprocessing.py`, `src/train.py`, `src/check_dataset.py` |
| Mencantumkan sumber data, dataset, dan library | 2 | `config/size_table.json`, `config/event_days.json`, `requirements.txt` |
| Fitur tambahan AI generatif dengan API proprietary | 6 | `backend/src/ai/summary-prompt.js`, [`docs/ai-summary.md`](../docs/ai-summary.md) |
| Membandingkan minimal 2 model dengan metrik yang sama, dalam tabel, beserta alasan pemilihan | 4 | [`notebooks/eksplorasi_permintaan.ipynb`](../notebooks/eksplorasi_permintaan.ipynb), `models/metrics.json` |
| Model dilayani lewat REST API FastAPI yang online dan dipakai backend | 5 | `https://kebaya-booking.onrender.com`, `app/` |

Larangan jalur AI juga dipenuhi: model utama (Random Forest dan Ridge) dilatih sendiri dengan
scikit-learn, bukan model siap pakai; Gemini hanya meringkas angka dari model, bukan pengganti
model; pemilihan model dilakukan manual tanpa AutoML; dan repositori dibuat tim dari nol, bukan
fork repositori orang lain.

---

## 1. Masalah dan pengguna sasaran

Sumber bagian ini: wawancara dengan owner pada 19 Oktober 2026, jawaban lanjutan owner
lewat WhatsApp, dan dokumen use case yang sudah disetujui Asah. Hal yang merupakan usulan
tim, bukan keterangan owner, ditandai *(usulan tim)*.

### Masalah

Sewa Kebaya By Ariegunarti menyewakan kebaya dan pakaian couple, terutama untuk wisuda.
Pemesanan masuk lewat WhatsApp, lalu admin mencatatnya sendiri. Karena pencatatan dan
rekap ketersediaan dilakukan manual, **satu kebaya bisa tercatat dipesan oleh dua orang
untuk tanggal yang sama (double booking)**. Menurut owner, hal ini paling sering terjadi
pada hari wisuda dan acara ramai, ketika admin harus membalas chat satu per satu sambil
merekap sisa kebaya dan jadwal fitting.

Catatan pemesanan asli memperlihatkan gejalanya. Dalam satu minggu wisuda (4 sampai 8 November
2026, empat kampus dalam lima hari), ada 25 pasang catatan dengan kode kebaya yang sama dan
masa sewa yang tumpang tindih. Menurut owner, kebaya yang sama tidak mungkin disewa lagi
sebelum dilaundry; catatan itu terjadi karena kebaya ditukar saat pengambilan tetapi
catatannya tidak diperbarui. Artinya, catatan manual sudah tidak lagi mencerminkan kebaya mana
yang sebenarnya keluar, tepat di minggu tersibuk.

Owner memilih masalah ini sebagai prioritas karena paling berdampak pada stok kebaya dan
dalam jangka panjang dapat menurunkan kepercayaan customer.

### Pengguna sasaran

| Pengguna | Peran dalam alur | Yang didapat dari bagian AI |
|---|---|---|
| **Admin** (pengguna utama) | Meninjau pengajuan, memastikan kebaya muat, mencatat DP dan status sewa | Perkiraan jumlah pemesanan bulan berikutnya dan ringkasan temuan dalam bahasa sederhana di halaman admin |
| **Owner** (pengguna utama) | Mengambil keputusan soal stok dan persiapan musim ramai | Perkiraan yang sama untuk bahan pertimbangan |
| Customer (pengguna lain) | Mengisi tanggal pemakaian dan ukuran badan lalu mengirim pengajuan lewat website *(usulan tim)* | Perkiraan ukuran (S, M, L, dan seterusnya) dari lingkar dada, sebagai petunjuk awal sebelum fitting |

### Cara masalah ditangani sebelum ada solusi

1. Customer melihat katalog di Instagram, lalu menghubungi admin lewat WhatsApp. Katalog
   lengkap juga dikirim manual lewat WhatsApp.
2. Admin mengecek ketersediaan kebaya dari catatan manual. Kebaya tidak
   bisa ditahan tanpa DP; siapa yang lebih dulu membayar DP 50%, dia yang mendapatkannya.
3. Kecocokan ukuran dipastikan lewat chat dan fitting, dibantu freelance saat ramai.
   Owner belum pernah menuliskan tabel ukuran; rentang lingkar dada per ukuran baru diberikan
   owner kepada tim pada 28 November 2026 (lihat bagian 2).
4. Setelah DP dibayar, admin mencatat pemesanan di spreadsheet dengan lima kolom: nama,
   waktu pemakaian, kode kebaya, status pembayaran (DP atau lunas), dan catatan permintaan
   customer. Pelunasan dilakukan H-1.
5. Sisa kebaya dan jadwal fitting direkap manual.
6. Jika terjadi double booking, admin menawarkan kebaya lain kepada salah satu customer.
   Cara ini sepenuhnya bergantung pada ketelitian admin.

Spreadsheet tersebut hanya berisi catatan per pemesanan, tanpa ringkasan otomatis. Pola
pemesanan per bulan atau per minggu belum pernah dilihat dalam bentuk data; yang diketahui
owner adalah bahwa pemesanan paling ramai saat wisuda dan acara besar.

### Peran bagian AI di solusi

| Komponen | Membantu apa | Bukan untuk apa |
|---|---|---|
| Prediksi permintaan (`/v1/predict/demand`) | Memperkirakan jumlah pemesanan pada bulan yang diminta (jumlah dari prediksi mingguan, termasuk lonjakan wisuda yang jadwalnya sudah diketahui), agar admin dapat menyiapkan diri sebelum musim ramai | Tidak menentukan kebaya mana yang tersedia |
| Perkiraan ukuran (`/v1/size-estimate`) | Memberi petunjuk ukuran awal kepada customer dari lingkar dada. Pesannya menyebut hasil sebagai rekomendasi awal yang dikonfirmasi admin, bisa lewat fitting | Tidak menggantikan fitting. Ini aturan tabel, bukan model |
| Ringkasan temuan (fitur generatif) | Menjelaskan hasil analisis dan angka prediksi dalam 4 sampai 6 kalimat sederhana untuk admin | Tidak menyimpulkan hal di luar angka yang diberikan |

**Pencegahan double booking tidak bergantung pada model.** Aturannya dijalankan oleh
backend dan database: kebaya yang sudah tercatat DP tidak bisa diajukan lagi pada periode
sewa yang sama. Bagian AI hanya pendukung. Jika layanan ini mati, pemesanan tetap berjalan
dan halaman admin menampilkan pesan bahwa prediksi sedang tidak tersedia.

---

## 2. Sumber data dan library

### Data

| Sumber | Keterangan |
|---|---|
| Spreadsheet pemesanan UMKM (`list_booking_kebaya_2026.xlsx`) | 277 baris asli, 1 Jun sampai 8 Nov 2026, 81 kode kebaya. Hanya **tanggal pemakaian** dan **kode kebaya** yang berasal dari spreadsheet; kolom nama sudah anonim di sumber dan tidak dibawa. Owner mengonfirmasi tanggal itu adalah tanggal kebaya dipakai |
| Data contoh buatan tim Data Science | 1.363 baris (`asal_data = contoh`), aturan pembuatan dan asumsinya di README data milik tim Data Science (`dataset_booking_kebaya_final`, 28 Nov 2026) |
| Kolom buatan tim pada **semua** baris, termasuk baris asli | Lingkar dada, tinggi, dan berat badan (sehingga juga `perkiraan_ukuran`), tujuan acara, status pembayaran dan fitting. Karena itu kolom-kolom ini tidak dipakai untuk menyimpulkan kondisi usaha |
| Tabel ukuran (`config/size_table.json`) | **Dari owner** (WhatsApp, 28 Nov 2026), versi `owner-1`: S 82-90 cm, M 91-98 cm, L 99-105 cm, XL di atas 105 cm lingkar dada. Owner tidak menyebut batas atas XL, jadi XL dipakai sampai 150 cm (batas input). Di bawah 82 cm dianggap di luar tabel dan customer diarahkan ke fitting. Menggantikan versi `sementara-1` (XS sampai XXXL) yang sebelumnya disusun tim |
| Kalender wisuda (`config/event_days.json`) | **Dari owner** (WhatsApp, 28 Nov 2026). Tujuh hari wisuda di periode data (UBB 29 Jul, AMIK 17 Okt, ICI 29 Okt, IAIN 4 Nov, UBB 5 Nov, Pertiba 7 Nov, UT 8 Nov) dan empat jadwal mendatang (Poltekkes 2 Des, Stipol 12 Des, Unmuh 29 Des 2026, UBB 3 Feb 2027). Setiap baris mencatat sumbernya |

Setiap baris dataset punya kolom `asal_data` bernilai `asli` atau `contoh`. Data contoh
tidak pernah dipakai untuk menarik kesimpulan tentang usaha UMKM.

### Library

Semua versi dikunci, supaya laptop dan Render memakai library yang persis sama. Ini
penting karena berkas model `.joblib` hanya aman dimuat oleh versi scikit-learn yang sama
dengan saat dilatih.

| Berkas | Isi | Dipasang di |
|---|---|---|
| `requirements.txt` | Library layanan, versi dikunci | Render dan laptop |
| `requirements-dev.txt` | Isi `requirements.txt` ditambah pytest, httpx, matplotlib, Jupyter Notebook | Laptop saja |
| `requirements.in`, `requirements-dev.in` | Daftar library tanpa versi, sumber kedua berkas di atas | Tidak dipasang |

Library utama: pandas 3.1.1, numpy 2.4.6, scikit-learn 1.9.1, joblib 1.6.0, FastAPI 0.165.0,
uvicorn 0.54.0, pydantic 2.14.4. Versi Python: **3.11** (laptop 3.11.4; Render diatur lewat
variabel `PYTHON_VERSION`, lihat bagian 5). numpy dibatasi di bawah 2.5 karena numpy 2.5 tidak
lagi mendukung Python 3.11.

Untuk menambah atau memperbarui library, ubah berkas `.in`, lalu buat ulang berkas yang dikunci:

```bash
pip install uv
uv pip compile requirements.in --universal --python-version 3.11 -o requirements.txt
uv pip compile requirements-dev.in --universal --python-version 3.11 -o requirements-dev.txt
```

---

## 3. Preprocessing (dikerjakan AI Engineer)

Preprocessing untuk model dikerjakan oleh AI Engineer dan berjalan otomatis setiap kali model
dilatih maupun dipanggil lewat API. Masukannya adalah dataset bersih dari tim Data Science:
tim DS membersihkan catatan owner (data wrangling), lalu semua langkah di tabel ini mengubah
data bersih itu menjadi masukan model.

| Langkah | Kode | Alasan |
|---|---|---|
| Pemeriksaan dataset sebelum dipakai | `src/check_dataset.py` | Dataset yang tidak memenuhi syarat (lihat di bawah) dikembalikan ke tim DS sebelum dipakai melatih |
| Agregasi per minggu (mulai Senin) | `to_weekly` di `src/preprocessing.py` | Target yang diprediksi adalah jumlah pemesanan per minggu; per hari terlalu banyak nol dan bergerombol |
| Minggu tanpa pemesanan diisi 0 | `to_weekly` | Nilainya memang nol, bukan data hilang |
| Fitur: jumlah hari wisuda dalam minggu itu (`n_acara`) | `load_event_days`, `add_features` | 76% pemesanan asli (210 dari 277) jatuh tepat di 7 hari wisuda. Jadwal wisuda diketahui sebelum harinya tiba, jadi sah dipakai untuk memprediksi |
| Bulan **tidak** dipakai sebagai fitur | `FEATURE_COLUMNS` | Tiap bulan hanya diwakili satu atau dua minggu wisuda, sehingga model menghafal minggu itu sebagai sifat seluruh bulan: prediksi November 2026 menjadi sekitar 220, lebih dari dua kali catatan asli (93) |
| "Minggu ke-" (nomor minggu dalam setahun) tidak dipakai | `FEATURE_COLUMNS` | Data asli berakhir di minggu ke-45 tepat setelah lonjakan terbesar, sehingga model membaca minggu sesudahnya sebagai kelanjutan lonjakan. Saat diuji, prediksi Desember melambung sekitar dua kali bulan tersibuk, pada Ridge maupun Random Forest (lihat `notebooks/eksplorasi_permintaan.ipynb`) |
| "Jumlah hari akhir pekan" tidak dipakai | `FEATURE_COLUMNS` | Setiap minggu penuh selalu punya 2 hari akhir pekan, jadi nilainya sama untuk semua baris |
| Penskalaan `n_acara` | `build_preprocessor` di `src/train.py` | Agar penalti Ridge tidak bergantung pada satuan fitur |
| Prediksi bulanan = jumlah minggu yang **hari Kamisnya** jatuh di bulan itu | `weeks_in_month`, `month_of_week` | Setiap minggu terhitung tepat satu kali, dan wisuda di awal bulan masuk ke bulannya sendiri (minggu 30 Nov sampai 6 Des 2026 masuk Desember, sehingga wisuda Poltekkes 2 Des terhitung di Desember) |
| Pipeline hanya dipelajari dari data latih | `build_candidates`, `rolling_evaluation` di `src/train.py` | Mencegah kebocoran data uji |
| Minggu dengan lonjakan besar tidak dibuang | `to_weekly` | Itu pola asli hari acara; membuang data tanpa alasan dilarang aturan program |

Pemilihan model dilakukan **manual**, tanpa AutoML.

**Menyiapkan dataset.** Dataset final dari tim DS ada di
`data/clean/dataset_booking_kebaya_final.xlsx`. Skrip di sini membaca CSV, jadi salin sheet
`data` ke `data/raw/` (folder ini diabaikan git) dengan pandas, bukan lewat Excel, supaya format
tanggal dan desimal tidak berubah. `openpyxl` untuk membaca xlsx sudah termasuk di
`requirements-dev.txt`:

```bash
python -c "import os, pandas as pd; os.makedirs('../data/raw', exist_ok=True); pd.read_excel('../data/clean/dataset_booking_kebaya_final.xlsx', sheet_name='data').to_csv('../data/raw/dataset_booking_kebaya_final.csv', index=False)"
```

**Sebelum melatih, periksa dataset dulu:**

```bash
python -m src.check_dataset --data ../data/raw/dataset_booking_kebaya_final.csv
```

Skrip ini memeriksa kolom wajib, tanggal, nilai `asal_data`, data pribadi (kolom nama,
nomor HP, email, akun media sosial di kolom teks), status pembayaran, baris kembar, kolom
bernilai tetap, bentrok jadwal per kode kebaya, kecocokan rentang lingkar dada dengan
`config/size_table.json`, dan minggu data asli tanpa pemesanan. Temuan `GAGAL` berarti
dataset dikembalikan ke tim Data Science sebelum dipakai. Laporan hanya menampilkan
`id_booking` baris yang bermasalah, bukan isi kolomnya.

---

## 4. Perbandingan model

**Evaluasi bergulir, bukan pemisahan acak.** Untuk setiap minggu uji, model dilatih memakai
semua minggu sebelumnya lalu memprediksi minggu itu. Data asli hanya sekitar 23 minggu, jadi
cara ini memberi lebih banyak titik uji daripada satu kali pemisahan, tanpa memakai data masa
depan. Metrik selalu dihitung pada **data asli**.

- Dataset: `dataset_booking_kebaya_final` (tim Data Science, 28 Nov 2026), latih dari data asli saja
- Minggu uji pertama (`--cutoff`): 10 Agustus 2026, 10 minggu latih awal
- Jumlah minggu uji: 13, tiga di antaranya memuat wisuda
- Metrik: MAE dan RMSE per minggu, ditambah MAE yang dipisah untuk minggu biasa dan minggu wisuda

| Model | MAE | RMSE | MAE minggu biasa | MAE minggu wisuda |
|---|---|---|---|---|
| Pembanding: rata-rata minggu sebelumnya | 13,52 | 26,52 | 3,37 | 47,36 |
| Pembanding: sama dengan minggu lalu | 11,92 | 20,44 | 3,90 | 38,67 |
| Ridge (`n_acara`) | 7,48 | 14,85 | 1,85 | 26,21 |
| **Random Forest (`n_acara`)** | **7,23** | 15,86 | 1,90 | 25,00 |
| Ridge dengan fitur bulan (rancangan sebelumnya) | 13,52 | 26,47 | 3,32 | 47,52 |

**Model yang dipilih: Random Forest**, karena MAE evaluasi bergulirnya paling kecil. Aturan
"pilih MAE terkecil" ditetapkan sebelum evaluasi. Selisihnya dengan Ridge kecil; keduanya
memangkas MAE sekitar 40% dibanding pembanding terbaik, baik secara keseluruhan maupun pada
minggu biasa.

**Di mana model masih meleset.** Minggu 2 November memuat 4 wisuda sekaligus (IAIN, UBB,
Pertiba, UT) dengan total 93 pemesanan, sekitar 23 per wisuda, sedangkan sebelumnya model hanya
pernah melihat minggu dengan 1 wisuda (25 sampai 48 pemesanan). Ridge menganggap setiap wisuda
menambah jumlah yang sama sehingga menebak 141; Random Forest tidak bisa menebak di luar nilai
yang pernah dilihat sehingga menebak 38. Ukuran wisuda tiap kampus berbeda, dan 4 minggu wisuda
belum cukup untuk mempelajari perbedaan itu. Satu pengaturan Ridge (tanpa penskalaan) kebetulan
memberi MAE 4,33, tetapi **tidak dipilih**: memilihnya setelah melihat data uji sama dengan
menyetel model memakai data uji.

**Wisuda kedua dalam minggu yang sama belum menambah prediksi.** Model final dilatih ulang pada
semua minggu, yang hanya memuat minggu dengan 0, 1, dan 4 hari wisuda. Akibatnya prediksi per
minggu bertingkat: 3,5 pemesanan tanpa wisuda, 38,3 untuk 1 atau 2 hari wisuda, dan 75,5 untuk 3
hari wisuda atau lebih. Contohnya, kalau owner mencatat wisuda lain di minggu yang sama dengan
wisuda UBB 3 Februari 2027, prediksi Februari tetap 48,7. Tabel ini dan prediksi tiap minggu uji
ada di `notebooks/eksplorasi_permintaan.ipynb`, yang disimpan beserta outputnya (hanya angka
mingguan, tanpa data pelanggan).

Jalankan ulang perbandingan ini dengan:

```bash
python -m src.train --data ../data/raw/dataset_booking_kebaya_final.csv --cutoff 2026-08-10
```

Model terbaik dipilih dari evaluasi pada data uji, lalu konfigurasi yang sama dilatih
ulang pada **semua** minggu sebelum disimpan, supaya model yang di-deploy juga belajar dari
minggu terbaru. `maeValidasi` tetap berasal dari evaluasi sebelum pelatihan ulang. Tambahkan
`--tanpa-refit` untuk menyimpan model versi evaluasi saja.

**Prediksi hanya berupa total bulanan, tidak dipecah per ukuran** (`sizeBreakdown:
"tidak_tersedia"`, keputusan tim di kontrak v0.6). Lingkar dada di semua baris dataset,
termasuk baris asli, dibuat tim Data Science karena spreadsheet owner tidak memuatnya. Pecahan
per ukuran dari data itu hanya simulasi, dan menampilkannya sebagai saran stok per ukuran
akan menyajikan data buatan tim seolah-olah pola pelanggan sungguhan. Jika kelak ada data
ukuran dari catatan owner, pecahan bisa diaktifkan lagi dengan `--kolom-ukuran <kolom>`.

Opsi `--sumber semua` melatih model dari data asli ditambah data contoh; evaluasi tetap
memakai data asli. Pada dataset final, data contoh membuat MAE Random Forest naik dari 7,23
menjadi 24,01, karena data contoh tersebar merata dan tidak mengikuti hari wisuda. Karena itu
bawaannya `--sumber asli`.

---

## 5. Menjalankan layanan

Kontrak lengkap ada di `docs/api-contract.md` bagian 5. Semua perintah dijalankan dari
dalam folder `ml-service/`. Lingkungan Python (`.venv`, Python 3.11) ada di akar repositori.

```bash
# Windows (PowerShell), dari folder ml-service
..\.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt   # di laptop: layanan + tes + notebook
copy .env.example .env             # lalu isi API_KEY

uvicorn app.main:app --reload      # http://127.0.0.1:8000/docs
pytest -q                          # menjalankan uji
```

Endpoint:

| Endpoint | Kunci | Fungsi |
|---|---|---|
| `GET /v1/health` | tidak | Cek layanan hidup dan versi model yang termuat. Backend memanggilnya saat menyala dan tiap 10 menit selama backend menyala, agar layanan tidak tertidur. Dipakai juga sebagai health check Render |
| `POST /v1/size-estimate` | `X-API-Key` | Perkiraan ukuran dari tabel ukuran owner (aturan, bukan model) |
| `POST /v1/predict/demand` | `X-API-Key` | Prediksi jumlah pemesanan untuk satu bulan |

Contoh:

```bash
curl -X POST http://127.0.0.1:8000/v1/size-estimate \
  -H "Content-Type: application/json" -H "X-API-Key: <API_KEY>" \
  -d '{"ld": 88, "tb": 158, "bb": 52}'
# {"size":"S","inRange":true,"message":"Rekomendasi awal ukuran S berdasarkan tabel ukuran butik. Ukuran pasti dikonfirmasi admin, bisa lewat fitting","tableVersion":"owner-1"}

curl -X POST http://127.0.0.1:8000/v1/predict/demand \
  -H "Content-Type: application/json" -H "X-API-Key: <API_KEY>" \
  -d '{"targetMonth": "2026-12"}'
```

**Cara prediksi bulanan dihitung.** Model dilatih per minggu karena data asli terlalu
sedikit untuk dilatih per bulan. Angka bulanan adalah jumlah prediksi mingguan untuk
minggu-minggu yang **hari Kamisnya** jatuh di bulan itu. Respons hanya berisi total
(`sizeBreakdown: "tidak_tersedia"`, satu baris `TOTAL`), karena data ukuran di dataset dibuat
tim (lihat bagian 4).

`note` bernilai `null` untuk bulan di dalam periode data asli. Untuk bulan di luar periode itu,
`note` menyebut wisuda mana yang ikut dihitung, atau bahwa belum ada jadwal wisuda yang diketahui.
Dalam kasus itu `note` berisi peringatan bahwa angkanya hanya gambaran kasar. Jika kolom
ukuran tidak tersedia saat pelatihan, `sizeBreakdown` bernilai `tidak_tersedia` dan
`predictions` hanya berisi satu baris `TOTAL`.

**Render.** Layanan berjalan di `https://kebaya-booking.onrender.com` (free tier). Pengaturannya:

| Pengaturan | Nilai |
|---|---|
| Branch | `main` (deploy otomatis setiap ada commit) |
| Root Directory | `ml-service` |
| Build Command | `pip install -r requirements.txt` (tanpa paket pengembangan) |
| Start Command | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
| Health Check Path | `/v1/health` |

Variabel lingkungan di Render:

| Variabel | Nilai | Alasan |
|---|---|---|
| `PYTHON_VERSION` | `3.11.4` | Tanpa ini Render memakai Python bawaan yang lebih baru, sehingga versi library bisa berbeda dari laptop tempat model dilatih |
| `API_KEY` | kunci acak, sama dengan `ML_API_KEY` di backend | **Wajib.** Kalau kosong, semua endpoint selain `/v1/health` menjawab 401, jadi layanan tertutup, bukan terbuka |
| `ALLOW_STUB` | `false` begitu `models/model.joblib` sudah di-commit | Supaya angka tiruan tidak pernah muncul saat demo. Kalau model hilang atau gagal dimuat, prediksi menjawab 503 dan halaman admin menampilkan "Prediksi sedang tidak tersedia" |

**Berkas model ikut di-commit.** Render mengambil kode dari GitHub, jadi `models/model.joblib`
dan `models/metrics.json` disimpan di repositori. Isinya hanya model yang dipelajari dari
jumlah pemesanan mingguan dan ringkasan evaluasinya, tanpa nama atau data per pelanggan.
Salinannya, bersama `config/event_days.json` dan `config/size_table.json`, juga diunggah ke
[Google Drive](https://drive.google.com/drive/folders/1WrBHFSqjK0NyU0xazhP-1z15oGaqGbSF)
(akses lihat dan unduh untuk reviewer Asah).

**Layanan tertidur saat tidak dipakai.** Layanan free tier Render berhenti setelah 15 menit
tanpa permintaan, dan butuh sekitar 50 sampai 75 detik untuk bangun. Itu lebih lama dari batas
tunggu backend (`ML_TIMEOUT_MS`, 10 detik). Karena itu backend memanggil `/v1/health` saat
menyala dan tiap 10 menit (PR #50), sehingga layanan model ikut terjaga selama backend menyala.
Kalau backend dan layanan model sama-sama tertidur, layanan model butuh sekitar 1 menit untuk
bangun, dan panggilan model selama itu gagal:

- customer yang mengecek katalog tidak mendapat perkiraan ukuran;
- pengajuan yang dikirim tetap tersimpan, tetapi `estimated_size`-nya kosong dan tidak terisi lagi;
- ringkasan AI dibuat tanpa prediksi, lalu tetap tersimpan sebagai ringkasan berhasil.

Sebelum demo, buka `GET /api/v1/health` backend sekitar 2 menit lebih awal; endpoint itu juga
membangunkan layanan model.

**Hasil uji deploy (1 Des 2026, commit `eb36af2`).** `/v1/health` menampilkan `demand 1.0.0`.
Prediksi 2026-11, 2026-12, dan 2027-03 di Render sama dengan hasil lokal (85,8; 121,8; 13,8).
Permintaan tanpa kunci atau dengan kunci salah ditolak 401, dan input yang kosong atau salah
format ditolak 400 dengan pesan per field.

**Kalau model gagal dimuat** (berkas rusak, atau dilatih dengan versi scikit-learn lain),
layanan tetap menyala: `/v1/size-estimate` berjalan normal, `/v1/health` menampilkan
`"demand": "gagal-dimuat"`, dan penyebabnya tercatat di log Render.

Semua error memakai format kontrak bagian 1.2:

```json
{ "status": "fail", "code": "VALIDATION_ERROR", "message": "Data yang dikirim tidak valid",
  "errors": [ { "field": "ld", "message": "Lingkar dada harus angka antara 60 dan 150" } ] }
```

| HTTP | `code` | Kapan |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Input kosong, bukan angka, di luar rentang, atau `targetMonth` bukan `YYYY-MM` |
| 401 | `UNAUTHORIZED` | `X-API-Key` hilang atau salah, atau `API_KEY` belum diisi di server |
| 404 | `NOT_FOUND` | Endpoint tidak ada |
| 503 | `MODEL_UNAVAILABLE` | Model tidak ada atau gagal dimuat, dan `ALLOW_STUB=false` |
| 500 | `INTERNAL_ERROR` | Kesalahan tak terduga (detail tidak dikirim ke pemanggil) |

Selama `models/model.joblib` belum ada dan `ALLOW_STUB=true`, endpoint prediksi menjawab
angka tiruan agar backend bisa menyambung lebih dulu. Angka tiruan ditandai
`sizeBreakdown: "tiruan"` dan `note` berisi peringatan; jangan dipakai saat demonstrasi.

---

## 6. Fitur generatif: ringkasan temuan

Fitur ini **pendamping**, bukan pengganti model utama. Angka prediksi tetap berasal dari
model yang dilatih sendiri; layanan generatif hanya mengubah angka menjadi kalimat.
Kalau layanan generatif gagal, prediksi tetap tampil.

Pembagian kerja mengikuti Capstone Playbook: AI Engineer merancang respons yang dibutuhkan,
dan tim Full-Stack membuat endpoint-nya.

| Dikerjakan AI Engineer | Dikerjakan Full-Stack |
|---|---|
| Prompt, penyaring fakta yang dikirim ke Gemini, dan pemeriksaan jawaban sebelum disimpan (`backend/src/ai/summary-prompt.js` beserta tesnya) | Endpoint `POST /admin/ai-summaries`, riwayat, dan `/latest` di backend |
| Uji prompt 6 putaran ke Gemini sungguhan dan skrip ujinya (`backend/scripts/coba-ringkasan.js`) | Penyimpanan ringkasan dan status kegagalan di database |
| Rancangan respons dan pemetaan kegagalan di kontrak API dan `docs/ai-summary.md` | Tampilan ringkasan di halaman admin |
| Uji ujung ke ujung di Render (`docs/ai-summary.md` bagian 8.1) | Deploy backend di Render |

- Penyedia: Gemini API (Google), model `gemini-3.5-flash-lite`, dipanggil dengan REST
  `generateContent`. Nama model diatur lewat variabel `GEMINI_MODEL`.
- Pemanggilan: hanya dari backend. Website tidak memanggil layanan AI secara langsung.
- Kunci API: disimpan di variabel lingkungan, tidak pernah masuk repositori.
- Riwayat ringkasan disimpan di database; saat API lambat atau kuota habis, ringkasan
  terakhir yang tersimpan tetap ditampilkan.
- Prompt: `backend/src/ai/summary-prompt.js`. Model AI hanya boleh memakai fakta dan angka dari
  DATA yang dikirim, wajib menyebut asal data (data asli UMKM atau data contoh), hanya boleh memberi
  saran yang berasal dari analisis data asli, dan menulis 4 sampai 6 kalimat tanpa daftar.
  Sebelum disimpan, jawaban diperiksa otomatis (`checkSummary`): ditolak jika memuat angka di luar
  DATA, tidak menyebut asal data, atau memberi saran yang tidak semestinya.
- Rincian prompt, riwayat uji prompt, pemetaan kegagalan, dan hasil uji di Render:
  [`docs/ai-summary.md`](../docs/ai-summary.md).

---

## 7. Batasan dan etika

- Hasil prototype ini untuk demonstrasi dan validasi, bukan sistem operasional.
- Data asli hanya mencakup sekitar lima bulan, sehingga pola musiman setahun belum dapat
  dipelajari model.
- Prediksi hanya sebaik kalender wisudanya. Wisuda yang belum tercatat di
  `config/event_days.json` tidak ikut terhitung, jadi kalender perlu diperbarui setiap owner
  atau kampus mengumumkan jadwal baru.
- Data asli baru memuat 4 minggu wisuda, dan ukuran tiap wisuda berbeda menurut kampus.
  Model masih meleset besar pada minggu dengan beberapa wisuda sekaligus.
- Untuk bulan di luar periode data asli, layanan tetap memberi angka, tetapi `note`
  menyebut wisuda mana yang ikut dihitung dan bahwa angkanya hanya gambaran kasar.
- Di data asli ada 26 pasang catatan dengan kode kebaya sama dan masa sewa tumpang tindih,
  25 di minggu wisuda 4 sampai 8 November dan 1 pada 17 Oktober. Menurut owner, itu salah pencatatan (kebaya
  ditukar saat pengambilan tetapi catatannya tidak diperbarui), bukan dua kebaya yang dipakai
  bersamaan. Jumlah pemesanan per minggu tidak terpengaruh.
- Sebagian dataset adalah data contoh buatan tim; metrik yang dilaporkan berasal dari
  data asli, dan data contoh tidak dipakai untuk menyimpulkan kondisi usaha.
- Perkiraan ukuran adalah aturan berbasis tabel, bukan model yang dilatih.
- Tidak ada data pribadi pelanggan di repositori, notebook, maupun materi demonstrasi.

---

## Struktur repositori

Folder ini (`ml-service/`) berisi seluruh bagian jalur AI:

```
app/        layanan FastAPI (endpoint, skema, error, keamanan)
src/        preprocessing, aturan ukuran, skrip pelatihan, pemeriksa dataset
config/     tabel ukuran dan kalender wisuda dari owner (bisa diganti tanpa ubah kode)
models/     model.joblib dan metrics.json hasil pelatihan (di-commit untuk Render)
tests/      uji layanan dan pemeriksa dataset
```

Dataset dan notebook memakai folder bersama di akar repositori: `../data/` dan `../notebooks/`.
