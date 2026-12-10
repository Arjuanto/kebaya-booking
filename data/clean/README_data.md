# README Data - Sewa Kebaya By Ariegunarti (Tim A26-CS010)

Dokumen ini menjelaskan `dataset_booking_kebaya_final` (1.640 baris, 32 kolom): asal data, cara pembuatan data contoh, aturan turunan, dan keterbatasannya. Kamus kolom ada di sheet `kamus_data` pada file Excel. Seluruh pembersihan dapat diulang dengan `clean_dataset.py`.

## 1. Sumber data asli

Sumber: spreadsheet `list_booking_kebaya_2026.xlsx` dari UMKM. Sheet JUNI sampai NOVEMBER 2026 (`list_booking_kebaya_2026.xlsx`) berisi 277 baris, dengan kolom NO, NAMA, WAKTU PEMAKAIAN, KODE KEBAYA, ROK, PEMBAYARAN, CATATAN. Sheet TEMPLATE hanya contoh format dan tidak dipakai.

| Sheet | Baris |
| --- | --- |
| JUNI | 22 |
| JULI | 48 |
| AGUSTUS | 21 |
| SEPTEMBER | 21 |
| OKTOBER | 72 |
| NOVEMBER | 93 |

Isi kolom di sumber:
- WAKTU PEMAKAIAN dan KODE KEBAYA terisi di seluruh 277 baris (81 kode kebaya berbeda).
- ROK terisi hanya 3 baris, PEMBAYARAN hanya 2 baris, dan CATATAN hanya 2 baris, semuanya di sheet JULI.
- NAMA sudah berisi "nama" (anonim) dan tidak dibawa ke dataset.
- Perapian: 3 tanggal bertulisan teks (mis. "26 Septmeber 2026") dinormalkan, dan "PPAX 017" menjadi "PPAX017".

Artinya, pada 277 baris `asli`, **hanya tanggal pemakaian dan kode kebaya** yang pasti berasal dari spreadsheet UMKM.

## 2. Komposisi dan asal kolom

| asal_data | baris | rentang tanggal | kebaya berbeda |
| --- | --- | --- | --- |
| asli | 277 | 1 Jun - 8 Nov 2026 | 81 |
| contoh | 1.363 | 5 Jan - 31 Des 2026 | 93 |

| Kolom | Asal |
| --- | --- |
| tanggal_pemakaian, kode_kebaya | spreadsheet asli (baris asli); dibuat tim (baris contoh) |
| warna_rok, ukuran_rok | spreadsheet asli hanya 3 baris; selebihnya dibuat tim |
| status_pembayaran, nominal_dp | spreadsheet asli hanya 2 baris; selebihnya dibuat tim |
| status_fitting | spreadsheet asli hanya 2 baris; selebihnya dibuat tim |
| ld_kebaya_spec | dari owner (rentang LD per kebaya; tidak ada di spreadsheet booking) |
| id_booking, id_customer, tujuan_acara | dibuat tim, semua baris |
| ld_cm, tb_cm, bb_kg | dibuat tim, **semua 1.640 baris, termasuk baris asli** |
| rentang_ukuran_kebaya, perkiraan_ukuran | turunan (tabel ukuran owner) |
| bulan, nama_bulan, kuartal, minggu_ke, hari_dalam_minggu, nama_hari, is_weekend, is_musim_ramai | turunan dari tanggal |
| hari_ekstra | asumsi tim (lihat bagian 4) |
| durasi_sewa_hari, tanggal_mulai_blok, tanggal_kembali, tanggal_selesai_blok, indikasi_bentrok, jenis_bentrok | turunan dari aturan sewa owner |
| asal_data | label tim per baris |

Konsekuensi: kesimpulan tentang usaha UMKM hanya boleh memakai tanggal dan kode kebaya baris asli (kebaya terlaris, periode ramai, bentrok jadwal). Ukuran, fitting, pembayaran, dan tujuan acara tidak bisa disimpulkan dari data asli karena dibuat tim.

## 3. Aturan yang dikonfirmasi owner

- Tabel ukuran berdasarkan lingkar dada: S 82-90, M 91-98, L 99-105, XL di atas 105 cm. Tidak ada XS, XXL, XXXL.
- Kebaya diambil H-1 dan dikembalikan H+1 (3 hari). Kebanyakan customer menyewa 3 hari, sebagian meminta tambahan hari.
- Laundry dan cek memakan 2-3 hari.
- Rok belum memiliki kode. Warna yang sama bisa berbeda motif, sehingga customer difitting ulang.
- DP 50% dan pelunasan H-1; kebaya baru dinyatakan tidak tersedia setelah DP dicatat.
- Puncak pesanan pada musim wisuda dan Hari Kartini.

## 4. Aturan pembuatan data contoh dan kolom buatan tim

Yang dapat diperiksa dari dataset:
- LD selalu berada di dalam `ld_kebaya_spec` kebaya yang dipesan (100% baris) dan minimal 82 cm. LD contoh di bawah 82 dibuat ulang di rentang 82-90 (6 baris, seed 2026; daftar di sheet `ld_dibuat_ulang`).
- Pada baris contoh, kebaya yang sama tidak pernah dipesan dengan jarak kurang dari 5 hari (jarak aman untuk blok dengan jeda laundry 2 hari). Jarak 0-4 hari hanya ada di baris asli.
- Volume contoh per bulan sekitar 89-178 baris. Tujuan "Hari Kartini" pada contoh terpusat di April (105 dari 125 baris contoh).
- Proporsi tujuan acara, status pembayaran, dan status fitting pada contoh mendekati baris asli (selisih umumnya di bawah 6 poin persen; Hari Kartini berbeda jauh karena baris asli tidak mencakup April). Karena nilai-nilai ini buatan tim di baris asli juga, kemiripan itu bukan bukti kondisi usaha sebenarnya.

Aturan baru pada versi ini:
- **Rok**: kolom hanya memuat warna (`warna_rok`) dan ukuran (`ukuran_rok`). Kata motif (songket, batik lilit) dibuang. Ukuran rok sama dengan `perkiraan_ukuran`, kecuali 2 baris yang memakai ukuran asli dari spreadsheet (BKG-0891 M, BKG-0895 L).
- **Durasi sewa**: standar 3 hari (H-1 sampai H+1). Sekitar 13% baris diberi `hari_ekstra` (+1 hari 163 baris, +2 hari 43 baris, +3 hari 11 baris; asli 9,7%, contoh 13,9%). Proporsi ini asumsi tim dari keterangan owner "sebagian meminta tambahan hari"; angkanya belum dikonfirmasi. Hari ekstra hanya diberikan bila tidak menimbulkan bentrok baru dengan pemesanan berikutnya pada kebaya yang sama.

LD, TB, dan BB dibuat tim untuk seluruh 1.640 baris (termasuk baris asli) karena spreadsheet asli tidak memuatnya. Rentang LD tiap kebaya (`ld_kebaya_spec`) berasal dari owner, dan LD pelanggan diambil di dalam rentang kebaya yang dipesan serta minimal 82 cm (tabel ukuran owner). Hasil akhirnya: LD 93,9 ± 6,1 cm, TB 158,5 ± 4,3 cm, BB 58,1 ± 7,5 kg. Cara pembangkitan TB dan BB tidak didokumentasikan secara rinci; yang dapat diamati, keduanya berkorelasi positif dengan LD (r = 0,59 untuk TB dan 0,91 untuk BB). Ukuran pelanggan ditentukan dari LD saja, bukan dari TB atau BB. Data ini tidak mewakili pelanggan sebenarnya.

`is_musim_ramai` = 1 untuk bulan April, Mei, Juli, Oktober, November, dan Desember. Aturan ini buatan tim dan belum dikonfirmasi owner. Keterangan owner hanya menyebut puncak pesanan pada musim wisuda dan Hari Kartini. Dasar pemilihannya: April dan Mei dari keterangan owner (musim wisuda dan Hari Kartini); Juli, Oktober, dan November karena bulan itu paling banyak baris di data asli (48, 72, 93 dibanding sekitar 21 pada bulan lain). Owner sudah mengonfirmasi (28 Nov 2026) bahwa tanggal di spreadsheet adalah tanggal pemakaian, dan lonjakan pada ketiga bulan itu jatuh di hari wisuda (lihat bagian 7). Jadi yang ramai adalah hari wisudanya, bukan bulannya; kolom ini tidak dipakai model di `ml-service`. Desember belum punya dasar dan sebaiknya dianggap tebakan tim.

Kode kebaya dan tanggal pada baris contoh dipilih acak, dengan syarat kebaya yang sama tidak dipesan lagi dalam waktu kurang dari jarak aman (H-1 sampai H+1 + jeda laundry 2 hari, sehingga jarak antar tanggal pemakaian minimal 5 hari). Yang dapat diamati: setiap kebaya muncul 4-26 kali pada baris contoh, jarak antar pemesanan kebaya yang sama minimal 5 hari, dan hari pemakaian tersebar merata.

## 5. Definisi blok sewa dan bentrok

- Blok = `tanggal_mulai_blok` (H-1) sampai `tanggal_selesai_blok` = `tanggal_kembali` (H+1+hari_ekstra) + jeda laundry/cek. Owner menyebut jeda 2-3 hari; dataset memakai **2 hari**, sama dengan `LAUNDRY_DAYS = 2` di kontrak, `JEDA_LAUNDRY = 2` di notebook, dan aplikasi live. Blok standar menjadi 5 hari (H-1 sampai H+3). Angka 3 hari tersedia sebagai parameter `JEDA_LAUNDRY` di `clean_dataset.py` bila butuh skenario yang lebih ketat.
- `indikasi_bentrok = 1` jika dua baris dengan `kode_kebaya` sama memiliki blok yang tumpang tindih (tanggal inklusif). Kedua baris ditandai.
- `jenis_bentrok`: `tanggal_sama` (4 baris, 2 pasangan) atau `blok_tumpang_tindih` (45 baris, 24 pasangan). Seluruh 49 baris bentrok (26 pasangan) adalah baris asli.
- Baris contoh dijaga agar tidak bentrok dengan jeda 2 hari: tanggal baris contoh yang jaraknya kurang dari jarak aman digeser seminimal mungkin, dan kolom turunan tanggalnya (bulan, minggu, hari, dll.) dihitung ulang. Dengan jeda 3 hari, data asli punya 27 pasangan (51 baris), tetapi baris contoh juga ikut bentrok (199 baris), karena baris contoh hanya dijaga untuk jeda 2 hari.
- Owner mengonfirmasi (28 Nov 2026) bahwa satu kode kebaya = satu potong, dan baris asli yang tumpang tindih adalah **salah catat karena kebaya ditukar saat pengambilan**, bukan double booking sungguhan. Jadi `indikasi_bentrok` pada data asli menunjukkan seberapa sering kode kebaya tercatat salah, bukan seberapa sering terjadi bentrok jadwal.

## 6. Perubahan dari draf

| Perubahan | Baris terdampak |
| --- | --- |
| perkiraan_ukuran dihitung ulang dari ld_cm (tabel owner) | 800 berubah |
| rentang_ukuran_kebaya diturunkan dari ld_kebaya_spec (S/M/L/XL) | 611 berubah |
| LD < 82 dibuat ulang | 6 |
| "dp 200" menjadi status "dp" + nominal_dp = 200 | 1 (BKG-0897) |
| catatan dipisah; hanya status_fitting yang disimpan | semua |
| detail_rok diganti warna_rok + ukuran_rok (tanpa motif) | semua |
| hari_ekstra, durasi_sewa_hari, tanggal_kembali ditambahkan | semua (217 baris punya hari ekstra) |
| indikasi_bentrok didefinisikan ulang, jeda laundry 2 hari (+ jenis_bentrok) | 49 baris (sebelumnya 4) |
| tanggal baris contoh digeser agar tidak bentrok dengan blok jeda 2 hari | baris contoh yang jaraknya kurang dari 5 hari |
| atribut_dilengkapi, tahun, durasi_blok_hari dibuang (nilainya sama di semua baris draf: 1, 2026, 5) | semua |

## 7. Keterbatasan

- **Pemesanan menggumpal di hari wisuda.** Sheet JULI berisi 48 baris untuk 48 kebaya berbeda, semuanya bertanggal 29 Jul 2026. Sheet OKTOBER punya 45 baris bertanggal 29 Okt dan 24 baris 17 Okt. Sheet NOVEMBER (93 baris) hanya memakai 4 tanggal (8, 4, 7, 5 Nov). Owner sudah mengonfirmasi bahwa ini tanggal pemakaian, dan 210 dari 277 pemesanan asli (76%) jatuh tepat di hari wisuda. Akibatnya periode ramai ditentukan oleh sedikit hari wisuda, sehingga dilaporkan per wisuda, bukan per bulan.
- **Kode kebaya pada baris salah catat tidak bisa dikoreksi.** Sekitar 18% baris asli (49 baris) saling tumpang tindih; pemesanannya nyata, tetapi kebaya yang sebenarnya diambil tidak tercatat, sehingga hitungan per kebaya bisa meleset beberapa pesanan.
- Tiga baris terisi di sheet JULI (ROK, PEMBAYARAN, CATATAN) polanya sama dengan contoh di sheet TEMPLATE (baby pink size S, DP 200, done fitting; putih silver size M, lunas, dijadwalkan). Belum jelas apakah itu data nyata.
- Pola musiman pada baris contoh berasal dari asumsi tim. Karena itu model di `ml-service` dilatih dan dievaluasi dari baris asli saja; baris contoh tidak dipakai.
- Baris asli terpusat pada Rabu, Kamis, Sabtu, dan Minggu (91%), sedangkan baris contoh tersebar merata. Perlu diperhatikan saat feature engineering.
- Dataset memuat 93 kode kebaya, sedangkan Project Plan menyebut sekitar 83.
- `nominal_dp` hanya terisi satu baris dan satuannya belum dikonfirmasi.
