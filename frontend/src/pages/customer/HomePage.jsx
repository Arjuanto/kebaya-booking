import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Shirt, Scissors, MessageCircle } from 'lucide-react';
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
          <span className="text-xs sm:text-sm font-bold text-[#7A6549] block">
            Sewa kebaya · Pangkalpinang, Bangka
          </span>

          <h1 className="font-serif text-[28px] sm:text-5xl font-bold text-[#23201D] leading-[1.2] sm:leading-[1.08]">
            Kebaya pilihan untuk momen istimewa Anda.
          </h1>

          <p className="text-sm sm:text-base text-[#605C58] leading-relaxed max-w-xl">
            Pilih koleksi kebaya dan kemeja couple, cek ketersediaan tanggal, lalu ajukan sewa langsung untuk hari spesial Anda.
          </p>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
            <Link
              to="/katalog"
              className="btn-ag-primary px-6 py-3 rounded-xl text-sm font-bold inline-flex items-center justify-center"
            >
              Cek tanggal &amp; ukuran
            </Link>
            <Link
              to="/panduan-sewa"
              className="px-6 py-3 rounded-xl text-sm font-bold border border-[#E8CDB5] text-[#23201D] hover:bg-[#FAF7F2] transition inline-flex items-center justify-center bg-white"
            >
              Baca panduan sewa
            </Link>
          </div>
        </div>

        {/* Kartu Info Butik & Fasilitas Sewa: satu-satunya kartu yang diangkat dengan bayangan */}
        <div className="md:col-span-5">
          <div className="rounded-3xl bg-[#FFFAF4] border border-[#E8CDB5] p-5 sm:p-7 shadow-[0_16px_36px_rgba(102,77,51,0.10)] flex flex-col justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-bold text-[#7A6549] block">
                Info butik &amp; fasilitas
              </span>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#23201D]">
                By Ariegunarti
              </h2>
            </div>

            <ul className="space-y-3 text-xs sm:text-sm text-[#605C58]">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#7A6549] shrink-0 mt-0.5" aria-hidden="true" />
                <span>Jl. KH. Abdul Hamid (Jl. Balai), Pangkalpinang, Bangka</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Shirt className="w-4 h-4 text-[#7A6549] shrink-0 mt-0.5" aria-hidden="true" />
                <span>Termasuk jilbab, rok, kamisol, dan biaya laundry (tidak perlu dicuci)</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Scissors className="w-4 h-4 text-[#7A6549] shrink-0 mt-0.5" aria-hidden="true" />
                <span>Free resize &amp; fitting dengan janji temu via WhatsApp</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MessageCircle className="w-4 h-4 text-[#7A6549] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  WhatsApp Admin:{' '}
                  <a
                    href={ADMIN_WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[#7A6549] underline underline-offset-2 hover:text-[#23201D] transition"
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

      {/* Cara sewa: ringkas sampai konfirmasi; alur lengkap (pakai & kembalikan) ada di Panduan Sewa */}
      <section className="space-y-4 sm:space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#23201D]">
            Cara sewa
          </h2>
          <Link
            to="/panduan-sewa"
            className="text-xs sm:text-sm font-bold text-[#7A6549] underline underline-offset-2 hover:text-[#23201D] transition"
          >
            Lihat alur lengkap &amp; syarat sewa
          </Link>
        </div>

        <ol className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-5">
          {steps.map((step) => (
            <li
              key={step.num}
              className="bg-[#FFFAF4] p-4 sm:p-6 rounded-2xl border border-[#E8CDB5] space-y-1.5 sm:space-y-2.5"
            >
              <h3 className="font-serif text-base sm:text-lg font-bold text-[#23201D]">
                {step.num}. {step.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#605C58] leading-relaxed">
                {step.desc}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Koleksi butik untuk acara apa saja; satu ajakan karena katalog tidak dipilah per acara */}
      <section className="space-y-4 sm:space-y-5">
        <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#23201D]">
          Koleksi butik
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-6">
          {occasions.map((item) => (
            <div
              key={item.title}
              className="bg-white rounded-2xl sm:rounded-3xl border border-[#E8CDB5] p-4 sm:p-7 space-y-1 sm:space-y-2"
            >
              <h3 className="font-serif font-bold text-base sm:text-xl text-[#23201D] leading-snug">
                {item.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#605C58] leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>

        <Link
          to="/katalog"
          className="btn-ag-primary w-full sm:w-auto px-6 py-3 rounded-xl text-sm font-bold inline-flex items-center justify-center"
        >
          Lihat koleksi &amp; cek tanggal
        </Link>
      </section>
    </div>
  );
}
