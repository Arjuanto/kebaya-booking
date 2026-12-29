# Panduan Penggunaan Website untuk Admin

**Alamat Login Admin:** https://sewakebaya-by-ariegunarti.netlify.app/admin/login  
**Website Pelanggan:** https://sewakebaya-by-ariegunarti.netlify.app

Panduan ini membantu admin **By Ariegunarti** menggunakan seluruh menu di portal admin—mulai dari masuk ke akun, mengelola katalog busana, menangani pengajuan sewa (termasuk pengajuan ganda atau bentrok), hingga membaca halaman analisis melalui komputer maupun ponsel.

---

## 1. Masuk ke Portal Admin & Membuka Menu

1. Buka alamat login admin: `https://sewakebaya-by-ariegunarti.netlify.app/admin/login`.
2. Masukkan **Username** dan **Password** admin.
   - Klik ikon mata di kanan kolom **Password** jika ingin melihat huruf atau angka yang diketik.
3. Klik tombol **Masuk**.
4. Setelah masuk, klik tombol **menu garis tiga** di pojok kiri atas untuk berpindah halaman:
   - **Beranda**: ringkasan kondisi pengajuan dan katalog hari ini.
   - **Katalog**: melihat, menambah, mengubah, dan menonaktifkan busana.
   - **Pengajuan**: melihat seluruh antrean pengajuan sewa dari pelanggan.
   - **Analisis**: melihat riwayat ramai, perkiraan pemesanan bulan depan, dan ringkasan AI.
   - **Keluar**: keluar dari akun admin setelah selesai bekerja.

---

## 2. Memahami Halaman Beranda

Di halaman **Beranda**, Anda bisa langsung memantau kondisi harian dalam sekali lihat:

1. **4 Kartu Ringkasan** *(klik salah satu kartu untuk langsung membuka halamannya)*:
   - **Pengajuan menunggu**: pengajuan baru yang belum dicatat DP-nya.
   - **Pengajuan ganda**: pengajuan berstatus *Menunggu* yang tanggal dan busananya sama dengan pengajuan lain.
   - **Pengajuan aktif**: penyewaan yang jadwalnya sedang berjalan (`DP tercatat`, `Lunas`, atau `Diserahkan`).
   - **Koleksi busana**: jumlah seluruh busana yang ada di katalog (aktif maupun nonaktif).
2. **Pengajuan terbaru**: menampilkan 4 pengajuan paling baru lengkap dengan nama pelanggan, busana, tanggal pakai, status, dan tanda **Ganda** jika berpotensi bentrok. Klik salah satu baris untuk membuka detailnya, atau klik **Lihat semua**.
3. **Tombol cepat**:
   - Klik **Tinjau Pengajuan** di banner atas untuk langsung memeriksa antrean sewa.
   - Gunakan kotak **Pintasan kelola** atau kartu **Analisis & Persediaan** di sisi kanan untuk langsung menambah busana, membuka katalog, atau melihat analisis.

---

## 3. Mengelola Katalog Busana

Buka menu **Katalog** (atau klik **Kelola katalog busana** dari Beranda).

### A. Mencari & Menyaring Busana
1. Ketik kode atau nama busana di kolom **Cari kode / nama busana** (contoh: `KBY-001` atau `Kuning`).
2. Gunakan tombol filter **Semua**, **Aktif**, atau **Nonaktif** untuk melihat busana sesuai statusnya.
3. Gunakan tombol **Previous**, nomor halaman, dan **Next** di bagian bawah untuk berpindah halaman.

### B. Menambah Busana Baru
1. Klik tombol **Tambah Busana**.
2. Klik kotak foto atau tombol **Unggah foto** untuk memilih foto busana (`JPG`, `PNG`, atau `WebP`, maksimal `2 MB`).
3. Isi semua kolom wajib bertanda `*`:
   - **Kode busana \***: kode unik busana, hanya huruf, angka, dan tanda hubung (contoh: `KBY-004` atau `BCAO066`). Huruf kecil disimpan sebagai huruf besar.
   - **Nama busana \***: nama busana, minimal 2 karakter dan memuat huruf atau angka (contoh: `Kebaya Kuning Soft`).
   - **Ukuran \***: centang semua ukuran yang cocok untuk busana ini, boleh lebih dari satu (mis. `S` dan `M` untuk kebaya S–M). Pilihannya `XS` sampai `XXXL` atau `All Size`.
   - **Kategori \***: pilih `Kebaya` atau `Kemeja Couple`.
   - **Deskripsi** *(opsional)*: keterangan tambahan seperti warna, bahan, atau kelengkapan.
4. Klik **Simpan busana baru**. Busana baru otomatis berstatus **Aktif** dan tampil di halaman pelanggan.

### C. Mengubah Data atau Menonaktifkan Busana
1. Pada kartu busana yang ingin diperbarui, klik **Ubah**.
2. Ubah data yang diperlukan. Jika tidak ingin mengganti foto lama, cukup biarkan bagian **Foto** kosong.
3. Di bagian **Status**, pilih:
   - **Aktif**: busana tampil di website pelanggan dan bisa diajukan sewa.
   - **Nonaktif**: busana disembunyikan dari pelanggan dan tidak bisa diajukan sewa (gunakan bila busana rusak, dipermak permanen, atau sudah tidak disewakan lagi).
   > *Catatan: Saat busana dipesan pada tanggal tertentu lalu sudah dicatat DP, jadwal busana otomatis terkunci hanya untuk rentang tanggal tersebut. Admin **tidak perlu** menonaktifkan busana secara manual setiap kali ada yang menyewa.*
4. Klik **Simpan perubahan** (atau **Batal** jika ingin kembali tanpa menyimpan).

---

## 4. Memantau Daftar Pengajuan Sewa

Buka menu **Pengajuan** (atau klik **Tinjau Pengajuan** di Beranda).

1. Gunakan bar filter di bagian atas untuk memudahkan pencarian:
   - **Tanggal Pakai**: pilih tanggal acara tertentu (klik tombol `X` di kolom tanggal untuk menghapus filter).
   - **Status**: saring menurut `Semua`, `Menunggu`, `DP tercatat`, `Lunas`, `Diserahkan`, `Dikembalikan`, `Ditolak`, atau `Dibatalkan`.
   - **Pengajuan Ganda**: klik tombol ini untuk menampilkan khusus pengajuan berstatus *Menunggu* yang bentrok jadwal pada busana yang sama.
2. Perhatikan keterangan di bagian bawah setiap kartu pengajuan:
   - `Menunggu konfirmasi DP`: pengajuan baru, belum ada yang mengunci jadwal tersebut.
   - `Ganda dengan #... · belum ada DP`: ada lebih dari satu pengajuan *Menunggu* untuk busana dan tanggal yang bertabrakan. Segera hubungi pelanggan lewat WhatsApp untuk memastikan siapa yang lebih dulu membayar DP.
   - `DP tercatat · periode sewa dikunci` / `Lunas · periode sewa dikunci`: jadwal busana sudah resmi dikunci untuk penyewa tersebut.
   - `Pengajuan ditolak`: pengajuan sudah ditolak (baik secara manual oleh admin maupun otomatis saat pengajuan lain pada jadwal yang sama dicatat DP).
3. Klik kartu pengajuan atau tulisan **Detail** untuk memprosesnya.

---

## 5. Menindaklanjuti Pengajuan di Halaman Detail

Di halaman **Detail pengajuan**, Anda dapat melihat:
- **Alur 5 tahap** di bagian atas (`Menunggu` → `DP tercatat` → `Lunas` → `Diserahkan` → `Dikembalikan`).
- **Data Pelanggan**: nama, nomor WhatsApp, ukuran tubuh (`Lingkar dada`, `Tinggi badan`, `Berat badan`), dan **Perkiraan Ukuran**.
- **Info Busana & Jadwal**: tanggal **Ambil**, tanggal **Pemakaian**, dan **Terblokir s.d.** (sudah otomatis menghitung 1 hari sebelum pakai hingga 1 hari setelah pakai ditambah 2 hari jeda laundry).
- **Ringkasan Pengajuan**: riwayat tanggal tiap tahap pembayaran dan pengambilan.

> *Catatan: semua kolom tanggal di halaman ini tidak boleh diisi tanggal setelah hari ini, dan tidak boleh lebih awal dari tanggal tahap sebelumnya (misalnya tanggal pelunasan tidak boleh sebelum tanggal DP). Penyerahan juga baru bisa dicatat mulai tanggal **Ambil**.*

### A. Mengisi Keputusan Fitting *(opsional, saat status Menunggu atau DP tercatat)*
1. Jika pelanggan belum memiliki keputusan fitting, Anda akan melihat bagian **Keputusan Fitting**:
   - Pilih **Perlu Fitting** atau **Tidak perlu**.
   - Isi **Catatan admin (opsional)** jika perlu, lalu klik **Simpan**.
   - Jika ingin langsung ke pencatatan DP, klik **Lewati**.
2. Keputusan fitting masih bisa diubah kapan saja selama status masih **Menunggu** atau **DP tercatat** lewat tombol **Ubah** di kartu **Ringkasan Pengajuan**.

### B. Mencatat DP atau Menolak Pengajuan (`Menunggu` → `DP tercatat` / `Ditolak`)
1. **Hubungi pelanggan lewat WhatsApp terlebih dahulu** untuk memastikan kesesuaian ukuran, ketersediaan, dan kesepakatan DP.
2. **Jika pelanggan sudah membayar DP:**
   - Isi **Nominal DP \*** (tulis angka saja tanpa titik/koma, contoh: `375000`).
   - Isi **Waktu diterima (opsional)** jika tanggal bayar berbeda dari hari ini.
   - Klik **Catat DP & kunci periode**. Status berubah menjadi **DP tercatat** dan jadwal langsung terkunci untuk pelanggan lain.
   - *Pengajuan ganda yang bertabrakan:* jika pada halaman detail muncul peringatan `! Pengajuan ganda dengan #...` (*"Kalau DP dicatat untuk pengajuan ini, #... otomatis ditolak."*), pengajuan lain yang bertabrakan pada kebaya dan periode yang sama akan **otomatis berubah menjadi Ditolak** dengan keterangan `"Otomatis ditolak: kebaya sudah DP untuk pengajuan #..."` di **Catatan admin**.
3. **Jika pelanggan membatalkan atau tidak merespons sebelum DP:**
   - Isi **Catatan penolakan (opsional)** lalu klik **Tolak Pengajuan**. Di jendela konfirmasi yang muncul, klik **Tolak Pengajuan** sekali lagi (atau **Kembali** untuk batal). Status berubah menjadi **Ditolak** dan pengajuan lain pada tanggal yang sama bisa dilanjutkan.

### C. Mencatat Pelunasan atau Membatalkan (`DP tercatat` → `Lunas` / `Dibatalkan`)
1. **Saat pelanggan melunasi pembayaran:**
   - Isi **Tanggal pelunasan (opsional)** lalu klik **Tandai lunas**. Status berubah menjadi **Lunas**.
2. **Jika penyewa batal menyewa setelah DP tercatat:**
   - Isi **Catatan pembatalan (opsional)** lalu klik **Batalkan pengajuan**. Di jendela konfirmasi yang muncul, klik **Batalkan Pengajuan** (atau **Kembali** untuk batal). Status berubah menjadi **Dibatalkan** dan jadwal busana otomatis terbuka kembali di katalog pelanggan.

### D. Mencatat Penyerahan Busana atau Membatalkan (`Lunas` → `Diserahkan` / `Dibatalkan`)
1. Saat busana diambil oleh pelanggan, paling cepat pada tanggal **Ambil** di kartu busana, isi **Tanggal penyerahan (opsional)** lalu klik **Catat penyerahan**.
2. Status berubah menjadi **Diserahkan**. Jika dicatat sebelum tanggal **Ambil**, penyerahan ditolak dengan pesan *"Penyerahan baru dapat dicatat mulai tanggal ambil, …"* dan status tetap **Lunas**.
3. **Jika penyewa batal menyewa setelah lunas, sebelum busana diserahkan:**
   - Isi **Catatan pembatalan (opsional)** lalu klik **Batalkan pengajuan** dan konfirmasi dengan **Batalkan Pengajuan**. Status berubah menjadi **Dibatalkan** dan jadwal busana otomatis terbuka kembali di katalog pelanggan.
   - Sistem tidak memproses pengembalian dana. Selesaikan urusan pembayaran langsung dengan pelanggan.

### E. Mencatat Pengembalian Busana (`Diserahkan` → `Dikembalikan`)
1. Saat busana dikembalikan pelanggan, periksa kondisinya lalu isi **Tanggal kembali (opsional)** dan klik **Catat pengembalian**.
2. Status berubah menjadi **Dikembalikan**. Busana tetap terblokir otomatis hingga akhir jeda laundry yang tertera di keterangan **Pengembalian Tercatat** agar tidak langsung dipesan sebelum selesai dicuci.

---

## 6. Membaca Analisis, Prediksi & Ringkasan AI

Buka menu **Analisis** (atau klik kartu **Analisis & Persediaan** di Beranda) untuk membantu perencanaan stok menjelang musim ramai seperti wisuda.

1. **Perhatikan Label Sumber Data (`Data asli`, `Data contoh`, atau `Data campuran`):**
   - Label ini tampil di banner atas, kartu prediksi, dan bagian bawah kartu riwayat.
   - Jika bertanda **Data contoh**, datanya hanya simulasi sehingga **Rekomendasi persiapan stok** tidak dibuat dari data tersebut.
2. **Riwayat pengajuan:** menampilkan periode-periode ramai beserta jumlah pengajuannya.
3. **Perkiraan bulan berikutnya:**
   - Pilih bulan yang ingin dilihat pada kotak pilihan bulan.
   - Angka yang tampil bertanda **Perkiraan awal: data masih terbatas** (misalnya `Sekitar 122 pemesanan` dan `Rata-rata meleset sekitar 7 pemesanan per minggu`)—gunakan sebagai gambaran kasar, bukan angka pasti.
   - Baca kotak **Catatan model** di bawahnya untuk melihat informasi tambahan seperti jadwal wisuda yang ikut dihitung.
   - Jika muncul pesan bahwa prediksi sedang tidak tersedia, berarti layanan prediksi sedang bermasalah atau lambat; kartu riwayat, kebaya terlaris, dan ringkasan AI tetap dapat Anda gunakan seperti biasa.
4. **Kebaya terlaris & Rekomendasi persiapan stok:** melihat busana yang paling sering disewa dan saran persiapan stok (hanya tersedia bila berasal dari **Data asli**).
5. **Ringkasan AI:**
   - Jika belum pernah dibuat, muncul ajakan untuk membuat ringkasan pertama.
   - Pilih bulan yang diinginkan di kartu perkiraan di atas, lalu klik tombol **Buat ringkasan**.
   - Selama proses berjalan, tombol dinonaktifkan dan muncul keterangan loading—tunggu hingga selesai dan jangan menekan tombol berulang kali.
   - Jika berhasil, ringkasan tampil beserta **Tanggal dibuat** dan **Bulan target** di sisi kanannya.
   - Jika pembuatan ringkasan terbaru gagal sementara dan sebelumnya pernah ada ringkasan yang berhasil, pesan dari server tampil di atas dan ringkasan lama muncul di bawahnya dengan label **Ringkasan sebelumnya**.
   - Klik **Lihat riwayat ringkasan** untuk melihat daftar ringkasan yang pernah dibuat beserta status **Berhasil** atau **Gagal**.
