import React from 'react';
import { Link } from 'react-router-dom';

export default function PanduanSewaPage() {
  const steps = [
    {
      num: '1',
      title: 'Pilih kebaya & tanggal',
      desc: 'Lihat koleksi dan tentukan tanggal pemakaian.',
    },
    {
      num: '2',
      title: 'Isi data & kirim',
      desc: 'Isi nama, WhatsApp aktif, dan ukuran tubuh. Simpan nomor pengajuan.',
    },
    {
      num: '3',
      title: 'Konfirmasi lewat WhatsApp',
      desc: 'Admin menghubungi untuk fitting (jika perlu), biaya, dan DP.',
    },
    {
      num: '4',
      title: 'Pakai & kembalikan',
      desc: 'Jadwal pengambilan dan pengembalian disepakati dengan admin.',
    },
  ];

  const terms = [
    'DP 50% — Bayar DP sebesar 50% dari total biaya sewa sesuai arahan admin.',
    'Denda keterlambatan — Denda Rp50.000/barang/hari untuk keterlambatan pengembalian.',
    'Kunjungan dengan janji temu — Wajib membuat janji temu melalui WhatsApp sebelum datang ke butik.',
    'Tunggu arahan admin. Perubahan atau pembatalan juga lewat WhatsApp.',
  ];

  return (
    <div className="space-y-8 py-4 sm:py-6">
      <div>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#24221F]">
          Panduan sewa
        </h1>
      </div>

      {/* 4 Kartu Panduan */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {steps.map((step) => (
          <div
            key={step.num}
            className="bg-white p-6 rounded-2xl border border-[#E8CDB5] space-y-3"
          >
            <h2 className="font-serif text-lg sm:text-xl font-bold text-[#24221F] leading-snug">
              {step.num}. {step.title}
            </h2>
            <p className="text-xs sm:text-sm text-[#605C58] leading-relaxed">
              {step.desc}
            </p>
          </div>
        ))}
      </div>

      {/* Card Persyaratan & Syarat Sewa */}
      <div className="bg-white p-6 rounded-2xl border border-[#E8CDB5] space-y-2.5">
        <h3 className="font-serif font-bold text-base sm:text-lg text-[#24221F]">
          Persyaratan &amp; syarat sewa
        </h3>
        <div className="space-y-2 text-xs sm:text-sm text-[#605C58] leading-relaxed">
          {terms.map((item) => (
            <p key={item}>{item}</p>
          ))}
        </div>
      </div>

      {/* Tombol Jelajahi Katalog */}
      <div>
        <Link
          to="/katalog"
          className="btn-ag-primary w-full sm:w-auto px-7 py-3 rounded-[14px] text-xs sm:text-sm font-bold tracking-wide uppercase inline-flex items-center justify-center"
        >
          JELAJAHI KATALOG
        </Link>
      </div>
    </div>
  );
}
