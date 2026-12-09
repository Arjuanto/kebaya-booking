# Arah Desain: Sewa Kebaya By Ariegunarti

Sumber utama desain ada di Figma: [Sewa Kebaya](https://www.figma.com/design/dP0YLOZuOFYO9Vny961Jpi/Sewa-Kebaya) (halaman "Dekstop & Mobile"). Berkas ini mencatat keputusan yang sudah dipakai di kode beserta alasannya, supaya perubahan berikutnya tetap searah.

> Alasan di bawah ditulis dari desain yang sudah ada. Kalau ada yang tidak sesuai maksud tim, ubah di sini dulu, baru di kode.

## Karakter

Butik kebaya keluarga di Pangkalpinang. Hangat, rapi, dan tenang, seperti kain sutra dan kertas undangan, bukan aplikasi teknologi. Pelanggan datang untuk satu hal: cek tanggal dan ukuran, lalu ajukan sewa.

## Dial

| Bagian | ENERGY | RHYTHM | MOTION | Alasan |
|---|---|---|---|---|
| Pelanggan | 1 | 2 | 1 | Informasi sewa harus jelas dibaca di HP; sedikit variasi antarbagian cukup, gerak hanya untuk hover dan perpindahan langkah. |
| Admin | 1 | 1 | 1 | Alat kerja harian; susunan yang sama di setiap halaman memudahkan admin. |

## Warna

| Peran | Nilai | Alasan |
|---|---|---|
| Latar | `#FAF7F2` (`silk-50`) | Krem kain, lebih hangat dari putih. |
| Teks utama | `#23201D` (`charcoal-900`) | Cokelat sangat gelap, kontras tinggi tanpa hitam pekat. |
| Teks sekunder | `#605C58`, `#77716B` | Abu hangat. `#77716B` hanya di atas latar terang (`#FAF7F2` atau putih, 4.5:1); di atas `#F5ECE1` pakai `#605C58`. |
| Aksen (tombol utama) | `#8A7252` | Cokelat emas dari logo. Teks putih di atasnya 4.56:1. Warna sebelumnya `#927957` tidak lolos WCAG AA. |
| Aksen teks / label | `#7A6549` | Versi lebih gelap dari aksen untuk teks kecil di atas latar terang (putih, `#FAF7F2`, `#FFFAF4`). |
| Aksen gelap | `#6E5946` (`silk-800`) | Hover tombol utama, dan teks di atas latar krem tua (`#EEE7DC`, `#EFE6D8`) yang tidak cukup kontras untuk `#7A6549`. |
| Status | hijau `#2F6B3A`, merah `#9A352B` | Hanya untuk tersedia / tidak tersedia. |

Token ada di `tailwind.config.js` (`silk`, `charcoal`). Warna baru sebaiknya diambil dari token itu, bukan hex baru.

## Tipografi

- **Playfair Display** untuk judul (`h1` sampai `h3`): serif bernuansa butik dan undangan, cocok dengan kebaya.
- **Inter** untuk teks dan formulir: mudah dibaca di ukuran kecil di HP. Satu font teks saja, supaya tidak memuat font yang tidak terpakai.
- Huruf kapital semua hanya untuk label status (Tersedia, Tidak tersedia, Pengajuan diterima) dan kode kebaya. Label lain dan tombol memakai huruf kalimat.

## Bentuk dan kedalaman

| Elemen | Sudut | Alasan |
|---|---|---|
| Tombol, isian, chip kecil | `rounded-xl` (12px) | Lembut tapi tetap terasa seperti kontrol. |
| Kartu | `rounded-2xl` (16px) | Satu tingkat di atas kontrol. |
| Panel besar dan kepala halaman | `rounded-3xl` (24px) | Wadah terluar, paling lembut. |
| Pil status, avatar | `rounded-full` | Hanya untuk penanda kecil. |

- Bayangan besar hanya untuk satu elemen yang diangkat per layar: kartu info butik di Beranda, kartu login, drawer, dan dialog. Kartu admin yang bisa diklik memakai bayangan kecil yang menebal saat hover sebagai tanda bisa diklik.
- Gradasi hanya di panel merek pada halaman login admin. Kepala halaman admin memakai warna rata `#FFFAF4`.

## Motif

- Logo AG asli dari pemilik, dengan bayangan tipis.
- Kartu krem dengan garis tepi `#E8CDB5`.
- Ikon dari Lucide, dipilih sesuai isi (lokasi, baju, gunting untuk fitting). Ikon Sparkles hanya untuk Ringkasan AI.
- Pemisah titik tengah ( · ) di label, misalnya "Wisuda · Kartini · Lamaran · Pernikahan".

## Aturan yang wajib dijaga

- Semua kontrol bisa dipakai dengan keyboard, fokus terlihat (`focus-visible:ring-2 ring-[#8A7252]`), dan drawer bisa ditutup dengan Escape.
- Teks memenuhi WCAG AA (4.5:1 untuk teks biasa).
- Setiap data punya tampilan memuat, kosong, dan gagal.
- Gerak mengikuti pengaturan "kurangi gerak" (`prefers-reduced-motion`), lihat `src/index.css`.
- Tidak memakai tanda pisah panjang (em dash) di teks antarmuka. Nilai kosong ditulis `-`.
