import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Sparkles, Scissors, MessageCircle } from 'lucide-react';
import { ADMIN_WHATSAPP_DISPLAY, ADMIN_WHATSAPP_URL } from '../../constants/contact';

export default function HomePage() {
  const steps = [
    {
      num: '1',
      title: 'Cek & pilih koleksi',
      desc: 'Masukkan tanggal pemakaian dan ukuran tubuh, lalu pilih kebaya yang tersedia.',
    },
    {
      num: '2',
      title: 'Ajukan sewa',
      desc: 'Lengkapi nama dan nomor WhatsApp aktif untuk mengirim pengajuan sewa.',
    },
    {
      num: '3',
      title: 'Konfirmasi dengan admin',
      desc: 'Sepakati rincian biaya dan jadwal via WhatsApp. Jadwal dikunci setelah DP dikonfirmasi admin.',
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
            SEWA KEBAYA · PANGKALPINANG, BANGKA
          </span>

          <h1 className="font-serif text-[28px] sm:text-5xl font-bold text-[#24221F] leading-[1.2] sm:leading-[1.08]">
            Kebaya pilihan untuk momen istimewa Anda.
          </h1>

          <p className="text-sm sm:text-base text-[#605C58] leading-relaxed max-w-xl">
            Pilih koleksi kebaya dan kemeja couple, cek ketersediaan tanggal, lalu ajukan sewa langsung untuk hari spesial Anda.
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

        {/* Kartu Info Butik & Fasilitas Sewa */}
        <div className="md:col-span-5">
          <div className="rounded-[24px] bg-[#FFFAF4] border border-[#E8CDB5] p-5 sm:p-7 shadow-[0_16px_36px_rgba(102,77,51,0.10)] flex flex-col justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A6549] block">
                INFO BUTIK &amp; FASILITAS
              </span>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#24221F]">
                By Ariegunarti
              </h2>
            </div>

            <ul className="space-y-3 text-xs sm:text-sm text-[#605C58]">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#7A6549] shrink-0 mt-0.5" />
                <span>Jl. KH. Abdul Hamid (Jl. Balai), Pangkalpinang, Bangka</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-[#7A6549] shrink-0 mt-0.5" />
                <span>Termasuk jilbab, rok, kamisol, dan biaya laundry (tidak perlu dicuci)</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Scissors className="w-4 h-4 text-[#7A6549] shrink-0 mt-0.5" />
                <span>Free resize &amp; fitting dengan janji temu via WhatsApp</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MessageCircle className="w-4 h-4 text-[#7A6549] shrink-0 mt-0.5" />
                <span>
                  WhatsApp Admin:{' '}
                  <a
                    href={ADMIN_WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[#7A6549] underline underline-offset-2 hover:text-[#24221F] transition"
                  >
                    {ADMIN_WHATSAPP_DISPLAY}
                  </a>
                </span>
              </li>
            </ul>

            <div className="pt-2.5 border-t border-[#F0E1D2] text-xs text-[#7A6549] font-semibold">
              Wisuda · Kartini · Lamaran · Pernikahan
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

      {/* Koleksi Butik sesuai ketersediaan */}
      <section className="space-y-4 sm:space-y-5">
        <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#24221F]">
          Koleksi Butik
        </h2>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-6">
          {occasions.map((item) => (
            <div
              key={item.title}
              className="bg-white rounded-[16px] sm:rounded-[24px] border border-[#E8CDB5] p-3.5 sm:p-7 shadow-[0_12px_28px_rgba(102,77,51,0.08)] flex flex-col justify-between gap-3 sm:gap-5"
            >
              <div className="space-y-1 sm:space-y-2">
                <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#7A6549] block">
                  KOLEKSI BUTIK
                </span>
                <h3 className="font-serif font-bold text-sm sm:text-xl text-[#24221F] leading-snug">
                  {item.title}
                </h3>
                <p className="text-[11px] sm:text-sm text-[#605C58] leading-relaxed">
                  {item.desc}
                </p>
              </div>

              <div>
                <Link
                  to="/katalog"
                  className="w-full btn-ag-primary py-2.5 sm:py-3 px-2 rounded-[12px] sm:rounded-[14px] text-[11px] sm:text-sm font-bold flex items-center justify-center text-center"
                >
                  Cek koleksi
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
