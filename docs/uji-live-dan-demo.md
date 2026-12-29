# Uji live dan naskah demo

Satu daftar untuk dua keperluan: menguji alur utama di situs live (issue #55, #56, #61, #62, dan PR #118) dan memandu demo ke owner. Jalankan setelah Netlify dideploy ulang dari `main`.

- Website: https://sewakebaya-by-ariegunarti.netlify.app
- Admin: https://sewakebaya-by-ariegunarti.netlify.app/admin/login

## Sebelum mulai

1. Buka `https://backend-kebaya-booking.onrender.com/api/v1/health` dan `https://kebaya-booking.onrender.com/v1/health` sekitar 1 menit sebelum uji atau demo, supaya server Render sudah bangun.
2. Pakai data buatan: nama diawali **UJI** (mis. "UJI Satu", "UJI Dua"), kode busana diawali `UJI-`, dan nomor `081200000001`, `081200000002`. Jangan pakai data pelanggan asli.
3. Pakai tanggal pemakaian jauh ke depan yang belum ramai, mis. **15 Maret 2027**, dan kebaya yang sama untuk langkah A dan B. Pengajuan UJI dari uji sebelumnya yang pernah DP masih mengunci kebayanya, jadi hapus dulu (lihat bagian Setelah uji) atau pakai kebaya lain. Pengecualiannya langkah B9: penyerahan baru bisa dicatat mulai tanggal ambil (H-1), jadi alur sampai dikembalikan memakai tanggal pemakaian besok.
4. Uji di dua perangkat: komputer dan ponsel. Catat hasil tiap langkah di spreadsheet uji (kolom: No, Perangkat, Hasil OK/Gagal, Catatan). Masalah dicatat sebagai issue, lalu diuji ulang.
5. Satu jaringan hanya bisa mengirim 10 pengajuan per jam (`BOOKING_RATE_LIMIT` di Render). Kalau beberapa orang menguji dari Wi-Fi yang sama, naikkan dulu nilainya, lalu kembalikan setelah uji.

## A. Pelanggan (#61)

| No | Langkah | Yang diharapkan |
| --- | --- | --- |
| A1 | Buka beranda dan panduan sewa | Kontak WhatsApp admin tampil di beranda, panduan, dan footer |
| A2 | Katalog: isi tanggal 15 Mar 2027, LD 90, TB 160, BB 52, klik Cek ketersediaan | Saat menunggu muncul "Pengecekan pertama bisa butuh hingga 30 detik"; lalu daftar kebaya dan "Rekomendasi awal ukuran S berdasarkan tabel ukuran butik…" (tabel butik: S 82–90, M 91–98; pakai LD 95 kalau ingin hasil M) |
| A3 | Ulangi dengan LD 50 atau tanggal kosong | Ditolak dengan pesan jelas di kolomnya |
| A4 | Pilih satu kebaya, isi nama "UJI Satu", nomor `0812 0000 0001`, jangan centang persetujuan, kirim | Ditolak: pesan "Setujui penggunaan data sebelum mengirim pengajuan." terlihat tanpa perlu menggulir (#95) |
| A5 | Isi nomor `123`, centang persetujuan, kirim | Ditolak: "Nomor WhatsApp harus berupa 9–15 digit angka" |
| A6 | Perbaiki nomor, kirim | Halaman konfirmasi dengan nomor pengajuan. Catat nomornya |
| A7 | Ulangi A2 sampai A6 untuk kebaya dan tanggal yang sama dengan nama "UJI Dua" | Pengajuan kedua tetap diterima (jadwal belum terkunci sebelum DP) |

## B. Admin: status dan pengajuan ganda (#55, #56)

| No | Langkah | Yang diharapkan |
| --- | --- | --- |
| B1 | Login admin | Masuk ke dasbor; kartu "Pengajuan ganda" menghitung pengajuan UJI |
| B2 | Pengajuan → filter "Pengajuan Ganda" | Pengajuan UJI Satu dan UJI Dua tampil dengan tanda "Ganda dengan …" |
| B3 | Buka UJI Satu → lewati atau isi fitting (opsional) → catat DP | Sebelum DP ada kotak "Kalau DP dicatat untuk pengajuan ini, #… otomatis ditolak."; setelah DP status jadi "DP tercatat" |
| B4 | Buka UJI Dua tanpa mengubah apa pun | Sudah "Ditolak" dengan catatan admin "Otomatis ditolak: kebaya sudah DP untuk pengajuan #…" (nomor UJI Satu) |
| B5 | Kembali ke katalog pelanggan, cek kebaya dan tanggal yang sama | Kebaya itu tidak lagi tersedia untuk 14–18 Mar 2027 |
| B6 | Kirim pengajuan "UJI Tiga" untuk tanggal lain (mis. 22 Mar 2027), buka di admin → tolak. Di pop-up konfirmasi klik "Kembali", lalu tolak lagi dan klik "Tolak Pengajuan" | Setelah "Kembali" status tidak berubah; setelah "Tolak Pengajuan" status "Ditolak" (#126) |
| B7 | UJI Satu → lunas, lalu klik "Catat penyerahan" | Lunas tersimpan; penyerahan ditolak dengan pesan "Penyerahan baru dapat dicatat mulai tanggal ambil, 14 Mar 2027" dan status tetap "Lunas" |
| B8 | Ulangi B2 sampai B7 di ponsel dengan pengajuan UJI baru di tanggal lain (kebaya tadi sudah terkunci 14–18 Mar 2027) | Tampilan terbaca, tombol bisa ditekan |
| B9 | Kirim pengajuan "UJI Empat" dengan tanggal pemakaian **besok** (tanggal ambil = hari ini), lalu catat DP → lunas → diserahkan → dikembalikan (langsung tersimpan, tanpa dialog konfirmasi) | Tiap status tersimpan dan tampil benar setelah halaman dimuat ulang |

Urutan status yang salah (mis. langsung "diserahkan" dari "menunggu") tidak ditawarkan di halaman admin. Penolakannya di server dibuktikan oleh tes backend (`npm test`).

## C. Analisis, prediksi, ringkasan AI (#62)

| No | Langkah | Yang diharapkan |
| --- | --- | --- |
| C1 | Buka Analisis | Kebaya terlaris, periode ramai, rekomendasi stok, label "Data asli" |
| C2 | Pilih bulan prediksi **Desember 2026** atau **Februari 2027** | Angka prediksi, rata-rata meleset, dan catatan model yang menyebut wisuda pada bulan itu (Januari 2027 belum punya jadwal wisuda) |
| C3 | Klik "Buat ringkasan" | Ringkasan 4 sampai 6 kalimat, dengan waktu dan bulan target |
| C4 | Ganti bulan prediksi | Muncul "Ringkasan ini dibuat untuk … Buat ulang untuk …" |
| C5 | Di komputer, buka DevTools → tab Network, lalu klik "Buat ringkasan" untuk bulan dari C4 | Request hanya ke `backend-kebaya-booking.onrender.com` (`POST /api/v1/admin/ai-summaries`). Cari (Ctrl+F) `generativelanguage` dan `AIza` (awal kunci Gemini) di tab Network: tidak ada hasil |

## D. Katalog: satu busana beberapa ukuran (PR #118)

| No | Langkah | Yang diharapkan |
| --- | --- | --- |
| D1 | Admin → Katalog → "+ Tambah Busana": kode `UJI-01`, nama "UJI Dua Ukuran", kategori Kebaya, foto apa saja (JPG, PNG, atau WebP, maks 2 MB), centang ukuran **M** dan **L**, klik "Simpan busana baru" | Katalog admin memuat UJI-01 dengan ukuran "M, L" |
| D2 | Klik "Ubah" pada UJI-01, hapus semua centang ukuran, klik "Simpan perubahan" | Ditolak: "Pilih minimal satu ukuran." |
| D3 | Katalog pelanggan: tanggal 15 Mar 2027, LD 93, TB 160, BB 52, klik Cek ketersediaan | Rekomendasi awal ukuran M. Kartu UJI Dua Ukuran memuat "Ukuran M, L" dan "TERSEDIA · … · Sesuai perkiraan"; kebaya tanpa ukuran M memuat "Ukuran berbeda" |
| D4 | Klik "Ubah" pada UJI-01 → Status Nonaktif → "Simpan perubahan" | UJI Dua Ukuran tidak lagi tampil di katalog pelanggan |

## Setelah uji

Pengajuan UJI tetap tercatat dan yang berstatus DP sampai dikembalikan ikut mengunci jadwal. Setelah hasil dicatat, hapus semua pengajuan UJI dari database online lewat SQL Editor Neon (Arjuanto). Lihat dulu daftarnya:

```sql
SELECT id, customer_name, use_date, status FROM bookings WHERE customer_name LIKE 'UJI %' ORDER BY id;
```

Pastikan semua baris memang data uji, lalu hapus dengan id dari daftar itu:

```sql
DELETE FROM bookings WHERE id IN (12, 13) AND customer_name LIKE 'UJI %';
```

Busana UJI dari bagian D hanya bisa dinonaktifkan di halaman admin. Hapus juga lewat SQL Editor, sesudah pengajuan UJI terhapus (pengajuan yang masih menunjuk busana itu membuat hapusnya ditolak):

```sql
SELECT id, code, name FROM kebaya WHERE code LIKE 'UJI-%' ORDER BY id;
DELETE FROM kebaya WHERE id IN (9) AND code LIKE 'UJI-%';
```

Hasil tiap `DELETE` harus sama dengan jumlah baris di daftarnya. Lalu cek dasbor admin tidak lagi memuat pengajuan UJI, katalog admin tidak lagi memuat UJI-01, dan kebaya yang dipakai kembali tersedia di katalog.

## Naskah demo ke owner (sekitar 15 menit)

1. **Masalah** (1 menit): selama ini cek jadwal manual dari spreadsheet dan WhatsApp, satu kebaya bisa dipesan dua orang.
2. **Pelanggan** (4 menit): A2, A6, lalu A7 untuk menunjukkan pengajuan ganda.
3. **Admin** (5 menit): B2, B3, B4, B5, lalu D1 untuk menunjukkan satu busana bisa diberi beberapa ukuran. Tekankan: setelah DP, pengajuan lain untuk kebaya dan tanggal yang sama otomatis ditolak, dan jadwalnya terkunci.
4. **Analisis** (3 menit): C1 sampai C3. Sebut bahwa prediksi masih perkiraan awal karena data asli baru sekitar lima bulan.
5. **Tanya owner** (2 menit):
   - Apakah pengajuan yang sudah lunas perlu bisa dibatalkan? (dijawab owner 24 Des 2026: perlu; sudah bisa selama kebaya belum diserahkan)
   - Jadwal wisuda berikutnya yang sudah diketahui, untuk ditambahkan ke prediksi.
   - Tabel ukuran S/M/L/XL sudah sesuai?
   - Busana mana saja yang muat lebih dari satu ukuran? Sekarang tiap busana di katalog baru tercatat satu ukuran.
