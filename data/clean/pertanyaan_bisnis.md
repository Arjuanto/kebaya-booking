# Pertanyaan Bisnis - Sewa Kebaya By Ariegunarti (Tim A26-CS010)

Kesimpulan bisnis hanya memakai baris `asal_data = asli` (tanggal pemakaian dan kode kebaya). Kolom lain (ukuran, fitting, pembayaran, tujuan acara) dibuat tim dan tidak bisa dipakai untuk menyimpulkan kondisi usaha sebenarnya — lihat `README_data.md` bagian 2.

| No | Pertanyaan | Data yang dipakai | Sumber | Keputusan owner/admin |
| --- | --- | --- | --- | --- |
| 1 | Kebaya apa yang paling sering dipesan, dan apa yang jarang disewa? | Jumlah booking per `kode_kebaya` | Data asli | Kebaya mana yang diprioritaskan untuk stok atau promosi |
| 2 | Kapan periode ramai? | Booking per bulan, minggu, dan hari | Data asli (tanggal sudah dikonfirmasi owner; pemesanan menumpuk di hari wisuda, jadi dilaporkan per wisuda) | Kapan menyiapkan stok dan freelance fitting |
| 3 | Seberapa sering terjadi bentrok jadwal pada kebaya yang sama? | `indikasi_bentrok` / `jenis_bentrok` (49 baris asli, 26 pasangan dengan jeda laundry 2 hari) | Data asli (menurut owner, baris tumpang tindih adalah salah catat karena kebaya ditukar, bukan bentrok nyata) | Urgensi pengecekan ketersediaan otomatis tidak bisa dibuktikan dari data ini; keputusan ada pada tim dan owner |
| 4 | Ukuran mana yang paling diminta? | Booking per `perkiraan_ukuran` (S/M/L/XL) per periode | Data buatan tim — hanya simulasi, bukan kesimpulan usaha | Ukuran apa yang perlu ditambah (perlu data ukuran asli dari owner untuk dipastikan) |
| 5 | Berapa permintaan pada periode berikutnya? | Prediksi permintaan (model) | Data asli saja (baris contoh tidak dipakai); pelatihan dan evaluasi di `ml-service` | Persiapan stok periode depan |
| 6 | Berapa persen pesanan butuh fitting? | `status_fitting` | Data buatan tim — perlu data owner bila ingin disimpulkan | Kebutuhan tenaga freelance fitting |
