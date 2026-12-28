import React from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  IdCard,
  CalendarClock,
  Shirt,
  ShieldAlert,
  Ban,
  PackageCheck,
  CheckCircle2,
  MessageCircle,
  Scissors,
} from 'lucide-react';
import { ADMIN_WHATSAPP_DISPLAY, ADMIN_WHATSAPP_URL } from '../../constants/contact';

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
      desc: 'Admin menghubungi untuk janji temu fitting, rincian biaya, dan DP.',
    },
    {
      num: '4',
      title: 'Pakai & kembalikan',
      desc: 'Diambil H-1 dan dikembalikan H+1 acara sesuai arahan admin.',
    },
  ];

  const rules = [
    {
      num: '01',
      title: 'DP Minimal 50% & Pelunasan',
      icon: Wallet,
      points: [
        'Fix booking wajib DP minimal 50% dari harga sewa (tanpa DP dianggap belum booking).',
        'Pelunasan dilakukan saat pengambilan baju.',
      ],
    },
    {
      num: '02',
      title: 'Jaminan Identitas (E-KTP / E-SIM)',
      icon: IdCard,
      points: [
        'Wajib mengirimkan foto E-KTP atau E-SIM melalui WhatsApp sebagai jaminan.',
        'Jika belum memiliki KTP, bersedia mengirimkan foto E-KTP orang tua/wali.',
      ],
    },
    {
      num: '03',
      title: 'Jadwal Ambil, Kembali & Denda',
      icon: CalendarClock,
      points: [
        'Kebaya diambil pada H-1 dan dikembalikan pada H+1 acara.',
        'Keterlambatan pengembalian dikenakan denda Rp50.000/hari.',
      ],
    },
    {
      num: '04',
      title: 'Kelengkapan & Sudah Termasuk Laundry',
      icon: Shirt,
      points: [
        'Harga sewa sudah termasuk jilbab, rok, kamisol (serta selendang jika ada).',
        'Harga sewa sudah termasuk biaya laundry, sehingga kebaya tidak perlu dicuci customer.',
      ],
    },
    {
      num: '05',
      title: 'Tanggung Jawab Kerusakan & Kehilangan',
      icon: ShieldAlert,
      points: [
        'Jika terjadi kerusakan (seperti robek dan sebagainya) atau hilang, menjadi tanggung jawab penyewa.',
        'Penyewa wajib mengganti kebaya yang sama atau membayar denda sesuai tingkat kerusakan.',
      ],
    },
    {
      num: '06',
      title: 'Larangan Mencuci & Menyetrika Kebaya',
      icon: Ban,
      points: [
        'Dilarang mencuci atau menyetrika kebaya.',
        'Khusus rok dan jilbab boleh disetrika menggunakan suhu sedang.',
      ],
    },
    {
      num: '07',
      title: 'Aturan Pengembalian Kebaya',
      icon: PackageCheck,
      points: [
        'Kembalikan kebaya dalam keadaan rapi, dilipat, dan dimasukkan kembali ke dalam tas yang sama.',
        'Pengembalian boleh via ekspedisi, Grab, atau Gojek; sebelum kirim wajib mengirim foto dan video kebaya secara detail.',
      ],
    },
    {
      num: '08',
      title: 'Ketentuan Fitting & Penyesuaian Ukuran',
      icon: Scissors,
      points: [
        'Ukuran kebaya dapat disesuaikan melalui proses fitting (free resize) apabila ukuran busana lebih besar dari ukuran tubuh penyewa (contohnya, badan ukuran M dapat memakai kebaya ukuran L yang disesuaikan).',
        'Fitting bersifat opsional dan wajib membuat janji temu terlebih dahulu dengan admin melalui WhatsApp.',
      ],
    },
    {
      num: '09',
      title: 'Janji Temu & Persetujuan Transaksi',
      icon: CheckCircle2,
      points: [
        'Kunjungan ke butik wajib membuat janji temu terlebih dahulu melalui WhatsApp.',
        'Dengan melakukan transaksi, penyewa dianggap menyetujui seluruh syarat dan ketentuan ini.',
      ],
    },
  ];

  return (
    <div className="space-y-8 py-3 sm:py-6">
      <div className="space-y-1.5">
        <span className="text-xs sm:text-sm font-bold text-[#7A6549] block">
          Informasi penyewaan · By Ariegunarti
        </span>
        <h1 className="font-serif text-2xl sm:text-4xl font-bold text-[#23201D]">
          Panduan &amp; Syarat Sewa
        </h1>
        <p className="text-xs sm:text-sm text-[#605C58] max-w-2xl">
          Ikuti 4 langkah mudah berikut dan perhatikan syarat ketentuan penyewaan agar proses sewa berjalan lancar.
        </p>
      </div>

      {/* 4 Langkah Alur Sewa */}
      <section className="space-y-3 sm:space-y-4">
        <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#23201D]">
          Alur penyewaan
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {steps.map((step) => (
            <div
              key={step.num}
              className="bg-[#FFFAF4] p-4 sm:p-5 rounded-2xl border border-[#E8CDB5] space-y-1.5 sm:space-y-2.5"
            >
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#8A7252] text-white text-xs font-bold">
                {step.num}
              </span>
              <h3 className="font-serif text-sm sm:text-lg font-bold text-[#23201D] leading-snug">
                {step.title}
              </h3>
              <p className="text-[11px] sm:text-sm text-[#605C58] leading-relaxed">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 8 Poin Syarat dan Ketentuan Resmi Owner */}
      <section className="space-y-3 sm:space-y-4">
        <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#23201D]">
          Syarat &amp; Ketentuan Sewa
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-5">
          {rules.map((rule) => {
            const Icon = rule.icon;
            return (
              <div
                key={rule.num}
                className="bg-white p-4 sm:p-6 rounded-2xl border border-[#E8CDB5] flex gap-3.5 sm:gap-4 items-start"
              >
                <div className="shrink-0 flex flex-col items-center gap-1">
                  <div className="w-10 h-10 rounded-xl bg-[#F5ECE1] text-[#7A6549] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold tracking-wider text-[#7A6549]">
                    {rule.num}
                  </span>
                </div>

                <div className="space-y-1.5 min-w-0">
                  <h3 className="font-serif text-base sm:text-lg font-bold text-[#23201D] leading-snug">
                    {rule.title}
                  </h3>
                  <ul className="space-y-1 text-xs sm:text-sm text-[#605C58] leading-relaxed list-disc pl-4">
                    {rule.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Tombol Jelajahi Katalog & Kontak Admin */}
      <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <Link
          to="/katalog"
          className="btn-ag-primary w-full sm:w-auto px-7 py-3.5 rounded-xl text-sm font-bold inline-flex items-center justify-center"
        >
          Cek tanggal &amp; ukuran
        </Link>
        <a
          href={ADMIN_WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full sm:w-auto px-6 py-3.5 rounded-xl text-sm font-bold border border-[#E8CDB5] text-[#23201D] hover:bg-[#FAF7F2] transition inline-flex items-center justify-center gap-2 bg-white"
        >
          <MessageCircle className="w-4 h-4 text-[#7A6549]" aria-hidden="true" />
          <span>Chat admin ({ADMIN_WHATSAPP_DISPLAY})</span>
        </a>
      </div>
    </div>
  );
}
