# Uji live dan naskah demo

Satu daftar untuk dua keperluan: menguji alur utama di situs live (issue #55, #56, #61, #62) dan memandu demo ke owner. Jalankan setelah Netlify dideploy ulang dari `main`.

- Website: https://sewakebaya-by-ariegunarti.netlify.app
- Admin: https://sewakebaya-by-ariegunarti.netlify.app/admin/login

## Sebelum mulai

1. Buka `https://backend-kebaya-booking.onrender.com/api/v1/health` dan `https://kebaya-booking.onrender.com/v1/health` sekitar 1 menit sebelum uji atau demo, supaya server Render sudah bangun.
2. Pakai data buatan: nama diawali **UJI** (mis. "UJI Satu", "UJI Dua") dan nomor `081200000001`, `081200000002`. Jangan pakai data pelanggan asli.
3. Pakai tanggal pemakaian jauh ke depan yang belum ramai, mis. **15 Maret 2027**, dan kebaya yang sama untuk langkah A dan B.
4. Uji di dua perangkat: komputer dan ponsel. Catat hasil tiap langkah di spreadsheet uji (kolom: No, Perangkat, Hasil OK/Gagal, Catatan). Masalah dicatat sebagai issue, lalu diuji ulang.

## A. Pelanggan (#61)

| No | Langkah | Yang diharapkan |
| --- | --- | --- |
| A1 | Buka beranda dan panduan sewa | Kontak WhatsApp admin tampil di beranda, panduan, dan footer |
| A2 | Katalog: isi tanggal 15 Mar 2027, LD 90, TB 160, BB 52, klik Cek ketersediaan | Saat menunggu muncul "Pengecekan pertama bisa butuh hingga 30 detik"; lalu daftar kebaya dan perkiraan ukuran M ("Rekomendasi awal… dikonfirmasi admin, bisa lewat fitting") |
| A3 | Ulangi dengan LD 50 atau tanggal kosong | Ditolak dengan pesan jelas di kolomnya |
| A4 | Pilih satu kebaya, isi nama "UJI Satu", nomor `0812 0000 0001`, jangan centang persetujuan, kirim | Ditolak: pesan persetujuan tampil di dekat tombol kirim |
| A5 | Isi nomor `123`, centang persetujuan, kirim | Ditolak: "Nomor WhatsApp harus berupa 9–15 digit angka" |
| A6 | Perbaiki nomor, kirim | Halaman konfirmasi dengan nomor pengajuan. Catat nomornya |
| A7 | Ulangi A2 sampai A6 untuk kebaya dan tanggal yang sama dengan nama "UJI Dua" | Pengajuan kedua tetap diterima (jadwal belum terkunci sebelum DP) |

## B. Admin: status dan pengajuan ganda (#55, #56)

| No | Langkah | Yang diharapkan |
| --- | --- | --- |
| B1 | Login admin | Masuk ke dasbor; kartu "Pengajuan ganda" menghitung pengajuan UJI |
| B2 | Pengajuan → filter "Pengajuan Ganda" | Pengajuan UJI Satu dan UJI Dua tampil dengan tanda "Ganda dengan …" |
| B3 | Buka UJI Satu → lewati atau isi fitting (opsional) → catat DP | Status jadi "DP tercatat" |
| B4 | Buka UJI Dua → catat DP | Ditolak: pesan "Kebaya sudah terkonfirmasi DP pada periode yang tumpang tindih" tampil |
| B5 | Kembali ke katalog pelanggan, cek kebaya dan tanggal yang sama | Kebaya itu tidak lagi tersedia untuk 14–18 Mar 2027 |
| B6 | UJI Dua → tolak | Status "Ditolak" |
| B7 | UJI Satu → lunas → diserahkan → dikembalikan | Tiap status tersimpan dan tampil benar setelah halaman dimuat ulang |
| B8 | Ulangi B2 sampai B7 di ponsel (bisa dengan pengajuan UJI baru) | Tampilan terbaca, tombol bisa ditekan |

Urutan status yang salah (mis. langsung "diserahkan" dari "menunggu") tidak ditawarkan di halaman admin. Penolakannya di server dibuktikan oleh tes backend (`npm test`).

## C. Analisis, prediksi, ringkasan AI (#62)

| No | Langkah | Yang diharapkan |
| --- | --- | --- |
| C1 | Buka Analisis | Kebaya terlaris, periode ramai, rekomendasi stok, label "DATA ASLI" |
| C2 | Pilih bulan prediksi **Desember 2026** atau **Februari 2027** | Angka prediksi, rata-rata meleset, dan catatan model yang menyebut wisuda pada bulan itu (Januari 2027 belum punya jadwal wisuda) |
| C3 | Klik "Buat ringkasan" | Ringkasan 4 sampai 6 kalimat, dengan waktu dan bulan target |
| C4 | Ganti bulan prediksi | Muncul "Ringkasan ini untuk … Buat ulang untuk …" |

## Setelah uji

Pengajuan UJI tetap tercatat dan yang berstatus DP sampai dikembalikan ikut mengunci jadwal. Setelah hasil dicatat, hapus pengajuan UJI dari database online (Arjuanto), lalu cek dasbor admin kembali bersih.

## Naskah demo ke owner (sekitar 15 menit)

1. **Masalah** (1 menit): selama ini cek jadwal manual dari spreadsheet dan WhatsApp, satu kebaya bisa dipesan dua orang.
2. **Pelanggan** (4 menit): A2, A6, lalu A7 untuk menunjukkan pengajuan ganda.
3. **Admin** (5 menit): B2, B3, B4, B5. Tekankan: jadwal terkunci setelah DP, dan sistem menolak DP kedua.
4. **Analisis** (3 menit): C1 sampai C3. Sebut bahwa prediksi masih perkiraan awal karena data asli baru sekitar lima bulan.
5. **Tanya owner** (2 menit):
   - Apakah pengajuan yang sudah lunas perlu bisa dibatalkan? (sekarang hanya bisa dari status DP)
   - Jadwal wisuda berikutnya yang sudah diketahui, untuk ditambahkan ke prediksi.
   - Tabel ukuran S/M/L/XL sudah sesuai?
