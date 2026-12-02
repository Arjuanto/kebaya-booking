import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { apiClient } from '../../services/api';

const STORAGE_KEY = 'kebaya_customer_bookings';

const indoShortDateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const formatIndoDate = (isoDate) => {
  if (!isoDate || typeof isoDate !== 'string') return '—';
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return isoDate;
  const parsed = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return indoShortDateFormatter.format(parsed);
};

const normalizeNumber = (raw) => String(raw || '').replace(/^#/, '').trim();
const normalizePhone = (raw) => String(raw || '').replace(/\D/g, '');

const loadLocalBookings = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
};

const normalizeApiBooking = (data, fallbackNumber, fallbackContact) => {
  const statusStr = String(data?.status || '').toLowerCase();
  const dpConfirmed = Boolean(
    data?.dpPaid ||
      data?.dpConfirmed ||
      statusStr.includes('terkonfirmasi') ||
      statusStr.includes('dp') ||
      statusStr.includes('locked') ||
      statusStr.includes('confirmed')
  );
  const adminApproved = Boolean(
    dpConfirmed ||
      data?.adminApproved ||
      statusStr.includes('disetujui') ||
      statusStr.includes('approved')
  );
  return {
    bookingNumber: String(data?.id || data?.bookingNumber || fallbackNumber),
    customerContact: data?.customerContact || fallbackContact,
    kebayaName: data?.kebaya?.name || data?.kebayaName || 'Kebaya Pilihan',
    kebayaCode: data?.kebaya?.code || data?.kebayaCode || '—',
    estimatedSize: data?.estimatedSize || data?.kebaya?.size || '—',
    useDate: data?.useDate || '',
    rentalPeriod: data?.rentalPeriod || '—',
    status: data?.status || 'Menunggu konfirmasi',
    dpConfirmed,
    adminApproved,
  };
};

export default function CekStatusPage() {
  const location = useLocation();
  const [bookingNumberInput, setBookingNumberInput] = useState('');
  const [contactInput, setContactInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState(null);

  const lookupStatus = async (numRaw, phoneRaw) => {
    const cleanNum = normalizeNumber(numRaw);
    const cleanPhone = normalizePhone(phoneRaw);

    if (!cleanNum || !cleanPhone) {
      setErrorMsg('Isi nomor pengajuan dan nomor WhatsApp saat mengajukan.');
      setResult(null);
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const envelope = await apiClient.get('/bookings/status', {
        params: {
          bookingNumber: cleanNum,
          contact: phoneRaw.trim(),
        },
      });
      if (envelope?.data) {
        setResult(normalizeApiBooking(envelope.data, cleanNum, phoneRaw.trim()));
        return;
      }
    } catch {
      // Fallback ke data pengajuan lokal jika endpoint publik status belum tersedia
    } finally {
      setLoading(false);
    }

    const localList = loadLocalBookings();
    const found = localList.find(
      (item) =>
        normalizeNumber(item.bookingNumber) === cleanNum &&
        normalizePhone(item.customerContact) === cleanPhone
    );

    if (found) {
      setResult(found);
    } else {
      setResult(null);
      setErrorMsg(
        'Pengajuan tidak ditemukan. Periksa kembali nomor pengajuan dan nomor WhatsApp yang digunakan saat mengisi form.'
      );
    }
  };

  useEffect(() => {
    const state = location.state;
    if (state?.bookingNumber) {
      setBookingNumberInput(state.bookingNumber);
      setContactInput(state.contact || '');
      if (state.contact) {
        lookupStatus(state.bookingNumber, state.contact);
      }
    } else {
      const recent = loadLocalBookings();
      if (recent.length > 0) {
        setBookingNumberInput(`#${recent[0].bookingNumber}`);
        setContactInput(recent[0].customerContact || '');
        setResult(recent[0]);
      }
    }
  }, [location.state]);

  const handleSubmit = (event) => {
    event.preventDefault();
    lookupStatus(bookingNumberInput, contactInput);
  };

  const whatsappHref = result
    ? `https://wa.me/6281234567890?text=${encodeURIComponent(
        `Halo Admin Sewa Kebaya by Ariegunarti, saya ingin menanyakan status pengajuan #${result.bookingNumber}.`
      )}`
    : 'https://wa.me/6281234567890';

  return (
    <div className="space-y-8 py-4 sm:py-6">
      <div className="space-y-2">
        <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#24221F] leading-tight">
          Cek status pengajuan
        </h1>
        <p className="text-sm sm:text-base text-[#605C58]">
          Pantau pengajuan tanpa perlu membuat akun.
        </p>
      </div>

      {/* Form Pencarian Pengajuan */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#EFD5BF] rounded-2xl p-5 sm:p-7 space-y-4"
      >
        <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#24221F]">
          Temukan pengajuan Anda
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label
              htmlFor="bookingNumber"
              className="block text-xs sm:text-sm font-bold text-[#24221F] mb-2"
            >
              Nomor pengajuan
            </label>
            <input
              id="bookingNumber"
              type="text"
              placeholder="#261"
              value={bookingNumberInput}
              onChange={(e) => setBookingNumberInput(e.target.value)}
              className="w-full text-sm sm:text-base px-4 py-3.5 rounded-[14px] border border-[#EFD5BF] bg-[#FCFAF7] text-[#24221F] placeholder:text-[#77716B] outline-none focus:bg-white focus:border-[#8A7252] focus:ring-1 focus:ring-[#8A7252] transition"
            />
          </div>

          <div>
            <label
              htmlFor="customerWhatsapp"
              className="block text-xs sm:text-sm font-bold text-[#24221F] mb-2"
            >
              Nomor WhatsApp saat mengajukan
            </label>
            <input
              id="customerWhatsapp"
              type="text"
              placeholder="0812 0000 0000"
              value={contactInput}
              onChange={(e) => setContactInput(e.target.value)}
              className="w-full text-sm sm:text-base px-4 py-3.5 rounded-[14px] border border-[#EFD5BF] bg-[#FCFAF7] text-[#24221F] placeholder:text-[#77716B] outline-none focus:bg-white focus:border-[#8A7252] focus:ring-1 focus:ring-[#8A7252] transition"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-ag-primary w-full py-3.5 px-5 rounded-[14px] text-xs sm:text-sm font-bold tracking-wide uppercase flex items-center justify-center disabled:opacity-60"
          >
            {loading ? 'MEMERIKSA...' : 'CEK STATUS'}
          </button>
        </div>

        <p className="text-xs sm:text-sm text-[#605C58]">
          Gunakan nomor pengajuan dan WhatsApp yang sama saat mengisi form. Hasil hanya menampilkan pengajuan Anda.
        </p>
      </form>

      {errorMsg && (
        <div
          role="alert"
          className="bg-[#FBEFEC] border border-[#EFD5BF] rounded-2xl p-4 text-sm text-[#9A352B] flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Hasil Pencarian dan Tahapan */}
      {result && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          {/* Kartu Kiri: Hasil Cek Status */}
          <div className="bg-white border border-[#EFD5BF] rounded-2xl p-6 sm:p-8 space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[#7A6549] block">
              PENGAJUAN #{result.bookingNumber}
            </span>

            <h2
              className={`font-serif text-2xl sm:text-3xl font-bold leading-snug ${
                result.dpConfirmed ? 'text-[#2F6B3A]' : 'text-[#24221F]'
              }`}
            >
              {result.dpConfirmed
                ? 'Kebaya berhasil disewa!'
                : result.adminApproved
                  ? 'Pengajuan disetujui admin'
                  : 'Menunggu konfirmasi admin'}
            </h2>

            {result.dpConfirmed ? (
              <div className="bg-[#F3F7EF] rounded-2xl p-5 space-y-2 text-[#2F6B3A]">
                <p className="text-xs sm:text-sm font-bold uppercase tracking-wide">
                  TERKONFIRMASI · Jadwal terkunci
                </p>
                <p className="text-xs sm:text-sm leading-relaxed">
                  Pengajuan Anda telah disetujui dan DP sudah diterima. Kebaya pilihan Anda telah kami amankan untuk hari istimewa Anda.
                </p>
              </div>
            ) : (
              <div className="bg-[#FFF7E6] border border-[#ECD29A] rounded-2xl p-5 space-y-2 text-[#5A4512]">
                <p className="text-xs sm:text-sm font-bold uppercase tracking-wide">
                  {result.adminApproved
                    ? 'DISETUJUI · Menunggu pembayaran DP'
                    : 'MENUNGGU TINJAUAN · Jadwal belum terkunci'}
                </p>
                <p className="text-xs sm:text-sm leading-relaxed">
                  Pengajuan diterima, tetapi kebaya dan tanggal masih dapat dipesan pelanggan lain sebelum DP tercatat oleh admin.
                </p>
              </div>
            )}

            <div className="space-y-3 text-sm pt-1">
              <div className="flex justify-between gap-4">
                <span className="text-[#605C58]">Kebaya</span>
                <strong className="text-[#24221F] text-right">{result.kebayaName}</strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#605C58]">Kode</span>
                <strong className="text-[#24221F] text-right">
                  {result.kebayaCode} · Ukuran {result.estimatedSize}
                </strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#605C58]">Pemakaian</span>
                <strong className="text-[#24221F] text-right">
                  {formatIndoDate(result.useDate)}
                </strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#605C58]">Periode reservasi</span>
                <strong className="text-[#24221F] text-right">{result.rentalPeriod}</strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#605C58]">Pembayaran DP</span>
                <strong
                  className={`text-right ${
                    result.dpConfirmed ? 'text-[#2F6B3A]' : 'text-[#8A6A1F]'
                  }`}
                >
                  {result.dpConfirmed ? 'Diterima' : 'Belum tercatat'}
                </strong>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[#605C58] leading-relaxed">
              {result.dpConfirmed
                ? 'Reservasi dikonfirmasi untuk periode di atas, termasuk pengambilan, pengembalian, dan jeda laundry.'
                : 'Periode mencakup ambil sampai kembali + jeda laundry. Jadwal baru terkunci setelah DP tercatat.'}
            </p>
          </div>

          {/* Kartu Kanan: Tahapan Pengajuan */}
          <div className="bg-white border border-[#EFD5BF] rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#24221F]">
                {result.dpConfirmed ? 'Siap untuk momen istimewa' : 'Tahapan pengajuan'}
              </h2>

              <div className="space-y-4">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-[#2F6B3A]">✓ Pengajuan terkirim</p>
                  <p className="text-xs sm:text-sm text-[#605C58]">
                    Data penyewaan Anda telah kami terima.
                  </p>
                </div>

                <div className="space-y-1">
                  <p
                    className={`text-sm font-bold ${
                      result.adminApproved ? 'text-[#2F6B3A]' : 'text-[#24221F]'
                    }`}
                  >
                    {result.adminApproved
                      ? '✓ Disetujui admin'
                      : '2 · Menunggu konfirmasi admin'}
                  </p>
                  <p className="text-xs sm:text-sm text-[#605C58]">
                    {result.adminApproved
                      ? 'Kebaya dan jadwal pemakaian telah dikonfirmasi.'
                      : 'Admin menghubungi WhatsApp Anda untuk ukuran, biaya, dan jadwal.'}
                  </p>
                </div>

                <div className="space-y-1">
                  <p
                    className={`text-sm font-bold ${
                      result.dpConfirmed ? 'text-[#2F6B3A]' : 'text-[#24221F]'
                    }`}
                  >
                    {result.dpConfirmed
                      ? '✓ DP diterima · Reservasi dikonfirmasi'
                      : '3 · DP tercatat → jadwal terkunci'}
                  </p>
                  <p className="text-xs sm:text-sm text-[#605C58]">
                    Jadwal terkunci untuk Anda, tidak dapat dipesan pelanggan lain.
                  </p>
                </div>

                <div className="space-y-1">
                  <p className="text-sm font-bold text-[#24221F]">
                    Selanjutnya · Pengambilan kebaya
                  </p>
                  <p className="text-xs sm:text-sm text-[#605C58]">
                    Ambil kebaya sesuai jadwal yang disepakati melalui WhatsApp.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => lookupStatus(bookingNumberInput, contactInput)}
                disabled={loading}
                className="w-full py-3.5 px-5 rounded-[14px] border border-[#EFD5BF] bg-white hover:bg-[#FAF7F2] text-[#24221F] text-xs sm:text-sm font-bold tracking-wide uppercase transition disabled:opacity-60"
              >
                {loading ? 'MEMUAT ULANG...' : 'MUAT ULANG STATUS'}
              </button>

              <p className="text-xs sm:text-sm text-[#605C58] leading-relaxed">
                Ada pertanyaan?{' '}
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-[#8A7252] underline hover:text-[#24221F]"
                >
                  Hubungi admin melalui WhatsApp
                </a>{' '}
                dengan menyebut nomor pengajuan #{result.bookingNumber}.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
