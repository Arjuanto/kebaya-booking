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

  const featuredKebaya = [
    {
      id: 1,
      name: 'Kebaya Ayu Ivory',
      code: 'KBY-001',
      size: 'M',
      image: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80',
    },
    {
      id: 2,
      name: 'Kebaya Laras Sage',
      code: 'KBY-002',
      size: 'S',
      image: 'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80',
    },
  ];

  return (
    <div className="space-y-12 sm:space-y-14 py-4 sm:py-6">
      {/* Hero Section */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
        <div className="md:col-span-7 space-y-5">
          <span className="text-[11px] sm:text-xs tracking-[0.06em] uppercase font-bold text-[#7A6549] block">
            SELAMAT DATANG DI BY ARIE GUNARTI
          </span>

          <h1 className="font-serif text-[32px] sm:text-5xl font-bold text-[#24221F] leading-[1.2] sm:leading-[1.06]">
            Kebaya pilihan untuk momen istimewa Anda.
          </h1>

          <p className="text-base text-[#605C58] leading-relaxed max-w-xl">
            Temukan kebaya untuk hari spesial Anda. Pilih koleksi, tentukan tanggal, dan ajukan sewa langsung tanpa membuat akun.
          </p>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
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

        {/* Foto Utama Koleksi */}
        <div className="md:col-span-5">
          <div className="aspect-[4/3] rounded-[24px] overflow-hidden bg-[#F5ECE1] shadow-[0_24px_48px_rgba(102,77,51,0.22)] relative group">
            <img
              src="https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=900&q=80"
              alt="Foto model kebaya ivory"
              className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
            />
          </div>
        </div>
      </section>

      {/* Sewa dalam 3 langkah */}
      <section className="space-y-5">
        <h2 className="font-serif text-2xl font-bold text-[#24221F]">
          Sewa dalam 3 langkah
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {steps.map((step) => (
            <div
              key={step.num}
              className="bg-[#FFFAF4] p-6 rounded-2xl border border-[#E8CDB5] shadow-[0_10px_28px_rgba(102,77,51,0.10)] space-y-2.5"
            >
              <h3 className="font-serif text-lg font-bold text-[#24221F]">
                {step.num}. {step.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#605C58] leading-relaxed">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Koleksi kebaya preview */}
      <section className="space-y-5">
        <h2 className="font-serif text-2xl font-bold text-[#24221F]">
          Koleksi kebaya
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {featuredKebaya.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-[24px] border border-[#E8CDB5] overflow-hidden shadow-[0_16px_36px_rgba(102,77,51,0.14)] flex flex-col"
            >
              <div className="h-64 sm:h-72 bg-[#F5ECE1] overflow-hidden relative">
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-5 sm:p-6 flex flex-col flex-1 gap-3">
                <div>
                  <h3 className="font-serif font-bold text-lg sm:text-xl text-[#24221F]">
                    {item.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#77716B] mt-0.5">
                    {item.code} · Ukuran {item.size}
                  </p>
                </div>

                <div className="pt-1 mt-auto">
                  <Link
                    to={`/katalog?kebaya=${encodeURIComponent(item.code)}`}
                    className="w-full btn-ag-primary py-3 rounded-[14px] text-xs sm:text-sm font-bold flex items-center justify-center"
                  >
                    Lihat detail
                  </Link>
                </div>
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
