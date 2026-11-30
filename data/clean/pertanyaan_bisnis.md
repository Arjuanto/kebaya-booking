# Pertanyaan Bisnis - Sewa Kebaya By Ariegunarti (Tim A26-CS010)

Kesimpulan bisnis hanya memakai baris `asal_data = asli` (tanggal pemakaian dan kode kebaya). Kolom lain (ukuran, fitting, pembayaran, tujuan acara) dibuat tim dan tidak bisa dipakai untuk menyimpulkan kondisi usaha sebenarnya — lihat `README_data.md` bagian 2.

| No | Pertanyaan | Data yang dipakai | Sumber | Keputusan owner/admin |
| --- | --- | --- | --- | --- |
| 1 | Kebaya apa yang paling sering dipesan, dan apa yang jarang disewa? | Jumlah booking per `kode_kebaya` | Data asli | Kebaya mana yang diprioritaskan untuk stok atau promosi |
| 2 | Kapan periode ramai? | Booking per bulan, minggu, dan hari | Data asli (perlu konfirmasi: tanggal di beberapa bulan menggumpal, lihat README bagian 7) | Kapan menyiapkan stok dan freelance fitting |
| 3 | Seberapa sering terjadi bentrok jadwal pada kebaya yang sama? | `indikasi_bentrok` / `jenis_bentrok` (51 baris asli, 27 pasangan dengan jeda laundry 3 hari) | Data asli | Seberapa mendesak pengecekan ketersediaan otomatis |
| 4 | Ukuran mana yang paling diminta? | Booking per `perkiraan_ukuran` (S/M/L/XL) per periode | Data buatan tim — hanya simulasi, bukan kesimpulan usaha | Ukuran apa yang perlu ditambah (perlu data ukuran asli dari owner untuk dipastikan) |
| 5 | Berapa permintaan pada periode berikutnya? | Prediksi permintaan (model) | Asli + contoh berlabel; metrik akhir dilaporkan terpisah untuk baris asli | Persiapan stok periode depan |
| 6 | Berapa persen pesanan butuh fitting? | `status_fitting` | Data buatan tim — perlu data owner bila ingin disimpulkan | Kebutuhan tenaga freelance fitting |

## Pertanyaan ke owner yang masih terbuka

1. Tanggal pemakaian di spreadsheet asli menggumpal pada beberapa bulan (mis. 48 kebaya bertanggal sama pada 29 Juli, 93 baris November hanya memakai 4 tanggal). Apakah itu tanggal pemakaian sebenarnya, atau tanggal rekap?
2. Ada kebaya yang sama dipakai lagi dalam 2-4 hari, lebih pendek dari jeda laundry 3 hari yang sekarang dipakai. Apakah itu laundry kilat, atau double booking yang memang terjadi?
3. Berapa kira-kira persen customer yang meminta tambahan hari sewa, dan biasanya tambah berapa hari?
4. Tiga baris di sheet JULI yang terisi ROK/PEMBAYARAN/CATATAN: apakah itu data nyata atau contoh dari template? "DP 200" itu satuannya apa?
5. Kode kebaya di spreadsheet semuanya kebaya, atau ada kemeja couple? Project Plan menyebut sekitar 83 kebaya, dataset punya 93 kode.
