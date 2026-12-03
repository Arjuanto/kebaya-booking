import React from 'react';
import { Link } from 'react-router-dom';

export default function HomePage() {
  const steps = [
    {
      num: '1',
      title: 'Pilih kebaya',
      desc: 'Lihat koleksi dan tentukan tanggal pemakaian yang Anda inginkan.',
    },
    {
      num: '2',
      title: 'Ajukan sewa',
      desc: 'Isi data diri, WhatsApp aktif, dan ukuran tubuh untuk ditinjau admin.',
    },
    {
      num: '3',
      title: 'Konfirmasi dengan admin',
      desc: 'Sepakati biaya dan jadwal. Jadwal dikunci setelah DP tercatat.',
    },
  ];

  const occasions = [
    {
      title: 'Wisuda & Kartini',
      desc: 'Pilihan kebaya anggun dan nyaman untuk acara akademik maupun perayaan resmi.',
    },
    {
      title: 'Lamaran & Pernikahan',
      desc: 'Model elegan untuk momen spesial bersama pasangan dan keluarga.',
    },
  ];

  return (
    <div className="space-y-8 sm:space-y-12 py-2 sm:py-6">
      {/* Hero Section */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-center">
        <div className="md:col-span-7 space-y-4 sm:space-y-5">
          <span className="text-[11px] sm:text-xs tracking-[0.06em] uppercase font-bold text-[#7A6549] block">
            SELAMAT DATANG DI BY ARIE GUNARTI
          </span>

          <h1 className="font-serif text-[28px] sm:text-5xl font-bold text-[#24221F] leading-[1.2] sm:leading-[1.08]">
            Kebaya pilihan untuk momen istimewa Anda.
          </h1>

          <p className="text-sm sm:text-base text-[#605C58] leading-relaxed max-w-xl">
            Temukan kebaya untuk hari spesial Anda. Pilih koleksi, tentukan tanggal, dan ajukan sewa langsung tanpa membuat akun.
          </p>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
            <Link
              to="/katalog"
              className="btn-ag-primary px-6 py-3 rounded-[14px] text-xs sm:text-sm font-bold tracking-wide uppercase inline-flex items-center justify-center"
            >
              JELAJAHI KATALOG
            </Link>
            <Link
              to="/panduan-sewa"
              className="px-6 py-3 rounded-[14px] text-xs sm:text-sm font-bold tracking-wide uppercase border border-[#E8CDB5] text-[#111111] hover:bg-[#FAF7F2] transition inline-flex items-center justify-center bg-white"
            >
              BACA PANDUAN SEWA
            </Link>
          </div>
        </div>

        {/* Kartu Ringkas Butik (Foto dikosongkan sesuai arahan tim) */}
        <div className="md:col-span-5">
          <div className="rounded-[24px] bg-[#FFFAF4] border border-[#E8CDB5] p-6 sm:p-8 shadow-[0_16px_36px_rgba(102,77,51,0.10)] flex flex-col justify-between gap-4 min-h-[180px] sm:min-h-[240px]">
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A6549] block">
                KOLEKSI &amp; LAYANAN
              </span>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#24221F]">
                Sewa Kebaya By Ariegunarti
              </h2>
              <p className="text-xs sm:text-sm text-[#605C58] leading-relaxed">
                Cek ketersediaan kebaya sesuai tanggal acara dan ukuran tubuh Anda secara langsung dari katalog butik.
              </p>
            </div>
            <div className="pt-2 border-t border-[#F0E1D2] flex items-center justify-between text-xs text-[#7A6549] font-semibold">
              <span>Wisuda · Kartini · Lamaran · Pernikahan</span>
            </div>
          </div>
        </div>
      </section>

      {/* Sewa dalam 3 langkah */}
      <section className="space-y-4 sm:space-y-5">
        <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#24221F]">
          Sewa dalam 3 langkah
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-5">
          {steps.map((step) => (
            <div
              key={step.num}
              className="bg-[#FFFAF4] p-4 sm:p-6 rounded-2xl border border-[#E8CDB5] shadow-[0_10px_28px_rgba(102,77,51,0.08)] space-y-1.5 sm:space-y-2.5"
            >
              <h3 className="font-serif text-base sm:text-lg font-bold text-[#24221F]">
                {step.num}. {step.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#605C58] leading-relaxed">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Koleksi kebaya sesuai ketersediaan */}
      <section className="space-y-4 sm:space-y-5">
        <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#24221F]">
          Koleksi kebaya
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {occasions.map((item) => (
            <div
              key={item.title}
              className="bg-white rounded-[20px] sm:rounded-[24px] border border-[#E8CDB5] p-5 sm:p-7 shadow-[0_12px_28px_rgba(102,77,51,0.08)] flex flex-col justify-between gap-4 sm:gap-5"
            >
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A6549] block">
                  KOLEKSI BUTIK
                </span>
                <h3 className="font-serif font-bold text-xl text-[#24221F]">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#605C58] leading-relaxed">
                  {item.desc}
                </p>
              </div>

              <div>
                <Link
                  to="/katalog"
                  className="w-full btn-ag-primary py-3 rounded-[14px] text-xs sm:text-sm font-bold flex items-center justify-center"
                >
                  Cek koleksi tersedia
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Tombol Lihat Semua Koleksi */}
        <div className="pt-2">
          <Link
            to="/katalog"
            className="w-full btn-ag-primary py-3.5 rounded-[14px] text-xs sm:text-sm font-bold tracking-wide uppercase flex items-center justify-center"
          >
            LIHAT SEMUA KOLEKSI
          </Link>
        </div>
      </section>
    </div>
  );
}
