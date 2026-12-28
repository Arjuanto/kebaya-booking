import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  ChevronLeft,
  ChevronDown,
  AlertCircle,
  Info,
  Calendar,
  MessageCircle,
} from 'lucide-react';
import { apiClient, API_BASE_URL } from '../../services/api';
import { ADMIN_WHATSAPP_URL } from '../../constants/contact';

// Gulir halus hanya bila pengguna tidak meminta gerak dikurangi
const scrollToTop = () => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
};

const EVENT_PURPOSES = [
  { value: 'wisuda', label: 'Wisuda' },
  { value: 'kartini', label: 'Kartini' },
  { value: 'pernikahan', label: 'Pernikahan' },
  { value: 'lamaran', label: 'Lamaran' },
  { value: 'lainnya', label: 'Lainnya' },
];

const CATEGORY_OPTIONS = [
  { value: '', label: 'Semua' },
  { value: 'kebaya', label: 'Kebaya' },
  { value: 'kemeja_couple', label: 'Kemeja Couple' },
];

const EMPTY_CRITERIA = { useDate: '', ld: '', tb: '', bb: '', category: '' };
const EMPTY_BOOKING = {
  customerName: '',
  customerContact: '',
  eventPurpose: 'wisuda',
  agreeTerms: false,
};

const jakartaDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const indoShortDateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const indoDayMonthFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
});

// Tanggal Asia/Jakarta `days` hari dari hari ini, format YYYY-MM-DD.
const getJakartaDate = (days) => {
  const parts = jakartaDateFormatter.formatToParts(new Date());
  const part = (type) => parts.find((item) => item.type === type).value;
  const date = new Date(
    Date.UTC(Number(part('year')), Number(part('month')) - 1, Number(part('day')) + days)
  );
  return date.toISOString().slice(0, 10);
};

// Sama dengan aturan server: huruf (boleh beraksen), spasi, titik, koma, apostrof, tanda hubung.
const NAME_PATTERN = /^(?=.*\p{L})[\p{L}\p{M} .,'-]+$/u;

const parseIsoDate = (isoDate) => {
  if (!isoDate || typeof isoDate !== 'string') return null;
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
};

const addDaysIso = (isoDate, offset) => {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return '';
  parsed.setUTCDate(parsed.getUTCDate() + offset);
  return parsed.toISOString().slice(0, 10);
};

const formatIndoDate = (isoDate) => {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return isoDate || '-';
  return indoShortDateFormatter.format(parsed);
};

const formatDateRange = (startIso, endIso) => {
  const start = parseIsoDate(startIso);
  const end = parseIsoDate(endIso);
  if (!start || !end) return '';
  const sameYear = start.getUTCFullYear() === end.getUTCFullYear();
  const sameMonth = sameYear && start.getUTCMonth() === end.getUTCMonth();
  if (sameMonth) {
    return `${start.getUTCDate()}–${indoShortDateFormatter.format(end)}`;
  }
  if (sameYear) {
    return `${indoDayMonthFormatter.format(start)}–${indoShortDateFormatter.format(end)}`;
  }
  return `${indoShortDateFormatter.format(start)}–${indoShortDateFormatter.format(end)}`;
};

const resolveRentalPeriod = (useDate, apiPeriod) => {
  if (apiPeriod) {
    if (typeof apiPeriod === 'string') return apiPeriod;
    const start = apiPeriod.start || apiPeriod.mulai || apiPeriod.from || '';
    const end = apiPeriod.end || apiPeriod.selesai || apiPeriod.to || '';
    if (start && end) return formatDateRange(start, end) || `${start} – ${end}`;
  }
  if (!useDate) return '';
  return formatDateRange(addDaysIso(useDate, -1), addDaysIso(useDate, 3));
};

const toEnvelope = (error) =>
  error && typeof error === 'object' && typeof error.message === 'string'
    ? error
    : { status: 'error', code: 'NETWORK_ERROR', message: 'Tidak dapat terhubung ke server backend.' };

const mapFieldErrors = (errors = []) =>
  errors.reduce((result, item) => {
    if (item.field) result[item.field] = item.message;
    return result;
  }, {});

const photoUrlOf = (photoUrl) => {
  if (!photoUrl) return '';
  if (/^(https?:|data:|\/assets\/)/i.test(photoUrl)) return photoUrl;
  return `${API_BASE_URL.replace(/\/+$/, '')}${photoUrl}`;
};

const sizeMatchLabel = (sizeMatch) =>
  sizeMatch === true
    ? 'Sesuai perkiraan'
    : sizeMatch === false
      ? 'Ukuran berbeda'
      : 'Perlu fitting';

const categoryLabel = (category) => {
  if (category === 'kemeja_couple') return 'Kemeja Couple';
  if (category === 'kebaya') return 'Kebaya';
  return category || '';
};

const sizeLabel = (sizes) => sizes.map((s) => (s === 'ALL_SIZE' ? 'All Size' : s)).join(', ');

// Nama kebaya boleh sama dengan kodenya; di kartu kode tidak perlu ditulis dua kali.
const cardMeta = (k) =>
  [k.name === k.code ? null : k.code, `Ukuran ${sizeLabel(k.sizes)}`, categoryLabel(k.category)]
    .filter(Boolean)
    .join(' · ');

const statusLabel = (status) => {
  if (!status || status === 'pending') return 'Menunggu';
  return status;
};

const FieldError = ({ message }) =>
  message ? (
    <p role="alert" className="mt-1.5 text-xs text-[#9A352B] font-medium">
      {message}
    </p>
  ) : null;

const TextField = ({ id, label, hint, error, ...input }) => (
  <div className="min-w-0">
    <label htmlFor={id} className="block text-[11px] sm:text-sm font-bold text-[#23201D] mb-1.5 sm:mb-2 truncate">
      {label}
    </label>
    <input
      id={id}
      {...input}
      className="w-full min-w-0 max-w-full appearance-none h-[44px] sm:h-[48px] text-sm sm:text-base px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl sm:rounded-xl border border-[#E8CDB5] bg-[#FCFAF7] text-[#23201D] placeholder:text-[#77716B] outline-none focus:bg-white focus:border-[#8A7252] focus:ring-1 focus:ring-[#8A7252] font-sans transition"
    />
    {hint && !error ? <p className="text-xs text-[#77716B] mt-1.5">{hint}</p> : null}
    <FieldError message={error} />
  </div>
);

const Alert = ({ message }) =>
  message ? (
    <div
      role="alert"
      className="bg-[#FBEFEC] border border-[#EFD5BF] rounded-2xl p-4 text-sm text-[#9A352B] flex items-start gap-2.5"
    >
      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
      <span>{message}</span>
    </div>
  ) : null;

export default function CatalogPage() {
  const minUseDate = getJakartaDate(1);
  // Server menolak tanggal lebih dari 1 tahun ke depan.
  const maxUseDate = getJakartaDate(365);

  // flow steps: 'catalog' | 'detail' | 'form' | 'confirmation' | 'locked'
  const [step, setStep] = useState('catalog');
  const [criteria, setCriteria] = useState({ ...EMPTY_CRITERIA });
  const [useDateBadInput, setUseDateBadInput] = useState(false);
  const isFirefox = typeof navigator !== 'undefined' && /Firefox/i.test(navigator.userAgent);
  const [availability, setAvailability] = useState(null);
  const [checking, setChecking] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [selectedKebaya, setSelectedKebaya] = useState(null);
  const [booking, setBooking] = useState({ ...EMPTY_BOOKING });
  const [bookingErrors, setBookingErrors] = useState({});
  const [termsError, setTermsError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [previewKebaya, setPreviewKebaya] = useState([]);
  const [previewLoading, setPreviewLoading] = useState(true);
  const [previewError, setPreviewError] = useState(false);
  const [previewAttempt, setPreviewAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const loadPreview = async () => {
      setPreviewLoading(true);
      setPreviewError(false);
      try {
        const envelope = await apiClient.get('/kebaya/available', {
          params: { useDate: maxUseDate, ld: 90, tb: 160, bb: 52 },
        });
        if (active && Array.isArray(envelope?.data?.kebaya)) {
          setPreviewKebaya(envelope.data.kebaya);
        }
      } catch {
        if (active) setPreviewError(true);
      } finally {
        if (active) setPreviewLoading(false);
      }
    };
    loadPreview();
    return () => {
      active = false;
    };
  }, [previewAttempt]);

  const updateCriteria = (key) => (event) => {
    setCriteria((current) => ({ ...current, [key]: event.target.value }));
    setAvailability(null);
    setSelectedKebaya(null);
  };

  const updateBooking = (key) => (event) => {
    let value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    if (key === 'customerContact') {
      value = value.replace(/\D/g, '');
    }
    if (key === 'agreeTerms' && value) setTermsError('');
    setBooking((current) => ({ ...current, [key]: value }));
  };

  const runAvailabilityCheck = async (e) => {
    if (e) e.preventDefault();
    setFieldErrors({});
    setRequestError('');
    setChecking(true);
    try {
      const params = {
        useDate: criteria.useDate,
        ld: Number(criteria.ld),
        tb: Number(criteria.tb),
        bb: Number(criteria.bb),
      };
      if (criteria.category) {
        params.category = criteria.category;
      }
      const envelope = await apiClient.get('/kebaya/available', { params });
      setAvailability(envelope.data);
      return envelope.data;
    } catch (error) {
      const envelope = toEnvelope(error);
      if (envelope.code === 'VALIDATION_ERROR' && Array.isArray(envelope.errors)) {
        setFieldErrors(mapFieldErrors(envelope.errors));
      } else {
        setRequestError(envelope.message || 'Gagal memeriksa ketersediaan kebaya.');
      }
      return null;
    } finally {
      setChecking(false);
    }
  };

  const openDetail = async (kebaya) => {
    setSelectedKebaya(kebaya);
    setStep('detail');
    scrollToTop();
    try {
      const { data } = await apiClient.get(`/kebaya/${kebaya.id}`);
      setSelectedKebaya((current) =>
        current?.id === kebaya.id ? { ...current, description: data.description } : current
      );
    } catch {
      // Deskripsi hanya pelengkap: detail tetap bisa dipakai tanpa deskripsi.
    }
  };

  const handleSubmitBooking = async (event) => {
    event.preventDefault();
    if (!selectedKebaya || !availability) return;
    // Isian dicek bersama: pesan lama hilang dan pesan persetujuan tidak tertutup pesan lain.
    const name = booking.customerName.trim();
    const nameError =
      name.length < 2
        ? 'Nama minimal 2 karakter.'
        : NAME_PATTERN.test(name)
          ? ''
          : 'Nama hanya boleh berisi huruf, spasi, titik, koma, apostrof, atau tanda hubung.';
    const contactValid = /^\d{9,15}$/.test(booking.customerContact.trim());
    setBookingErrors({
      ...(nameError && { customerName: nameError }),
      ...(!contactValid && { customerContact: 'Nomor WhatsApp harus berupa 9–15 digit angka.' }),
    });
    setTermsError(booking.agreeTerms ? '' : 'Setujui penggunaan data sebelum mengirim pengajuan.');
    // Kolom nomor ada di atas form; di HP pesannya baru terlihat setelah kolom difokuskan.
    if (nameError) {
      document.getElementById('customerName')?.focus();
    } else if (!contactValid) {
      document.getElementById('customerContact')?.focus();
    } else if (!booking.agreeTerms) {
      const agreeEl = document.getElementById('agreeTerms');
      agreeEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      agreeEl?.focus({ preventScroll: true });
    }
    if (nameError || !contactValid || !booking.agreeTerms) return;
    setSubmitError('');
    setSaving(true);
    try {
      const envelope = await apiClient.post('/bookings', {
        kebayaId: selectedKebaya.id,
        useDate: criteria.useDate,
        ld: Number(criteria.ld),
        tb: Number(criteria.tb),
        bb: Number(criteria.bb),
        customerName: booking.customerName.trim(),
        customerContact: booking.customerContact.trim() || undefined,
        eventPurpose: booking.eventPurpose,
      });
      const data = envelope.data;
      setConfirmation(data);
      setStep('confirmation');
      scrollToTop();
    } catch (error) {
      const envelope = toEnvelope(error);
      if (envelope.code === 'VALIDATION_ERROR' && Array.isArray(envelope.errors)) {
        setBookingErrors(mapFieldErrors(envelope.errors));
        // Tanggal dan ukuran tidak punya isian di form ini, jadi pesannya ditampilkan di Alert.
        setSubmitError(envelope.errors.map((item) => item.message).join('. '));
        scrollToTop();
      } else if (envelope.code === 'KEBAYA_NOT_AVAILABLE') {
        setSubmitError(envelope.message || 'Kebaya ini sudah tidak tersedia.');
        setStep('locked');
        scrollToTop();
      } else {
        setSubmitError(envelope.message || 'Gagal mengirim pengajuan sewa.');
        scrollToTop();
      }
    } finally {
      setSaving(false);
    }
  };

  const hasChecked = Boolean(availability);
  const kebayaList = Array.isArray(availability?.kebaya) ? availability.kebaya : [];
  const formattedUseDate = criteria.useDate ? formatIndoDate(criteria.useDate) : '';
  const rentalPeriod = resolveRentalPeriod(criteria.useDate, availability?.rentalPeriod);

  // =========================================================================
  // 1. TAMPILAN: DETAIL KEBAYA (Hanya aktif setelah cek ketersediaan)
  // =========================================================================
  if (step === 'detail' && selectedKebaya && hasChecked) {
    const k = selectedKebaya;
    const photoSrc = photoUrlOf(k.photoUrl);

    return (
      <div className="space-y-6 py-2 sm:py-4">
        <button
          type="button"
          onClick={() => setStep('catalog')}
          className="text-xs sm:text-sm font-bold text-[#605C58] hover:text-[#23201D] transition inline-flex items-center gap-1"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Kembali ke katalog</span>
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-8 items-start">
          {/* Foto Kebaya */}
          <div className="md:col-span-5 bg-[#FAF6F0] rounded-3xl sm:rounded-3xl border border-[#E8CDB5] overflow-hidden aspect-[3/4] max-h-[520px] w-full shadow-sm">
            {photoSrc ? (
              <img
                src={photoSrc}
                alt={k.name}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs sm:text-sm text-[#605C58] bg-[#F5ECE1]">
                Foto {k.name}
              </div>
            )}
          </div>

          {/* Rincian Spesifikasi */}
          <div className="md:col-span-7 space-y-5 sm:space-y-6">
            <div className="space-y-2">
              <span className="text-xs sm:text-sm font-bold text-[#7A6549] block">
                {k.code} · {categoryLabel(k.category) || 'Koleksi kebaya'}
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#23201D] leading-tight">
                {k.name}
              </h1>
              {k.description && (
                <p className="text-sm text-[#605C58] leading-relaxed">{k.description}</p>
              )}
            </div>

            {/* Tabel Spesifikasi */}
            <div className="bg-white rounded-2xl border border-[#E8CDB5] px-5 py-2 divide-y divide-[#F0E1D2] text-sm">
              <div className="flex justify-between items-center py-3">
                <span className="text-[#77716B]">Ukuran</span>
                <span className="font-bold text-[#23201D]">{sizeLabel(k.sizes)}</span>
              </div>
              <div className="flex justify-between items-center py-3">
                <span className="text-[#77716B]">Kesesuaian ukuran</span>
                <span className="font-bold text-[#23201D]">{sizeMatchLabel(k.sizeMatch)}</span>
              </div>
              <div className="flex justify-between items-center py-3">
                <span className="text-[#77716B]">Tanggal pemakaian</span>
                <span className="font-bold text-[#23201D]">{formattedUseDate}</span>
              </div>
              <div className="flex justify-between items-center py-3">
                <span className="text-[#77716B]">Biaya sewa</span>
                <span className="font-bold text-[#23201D]">Dikonfirmasi admin</span>
              </div>
            </div>

            <p className="text-xs text-[#77716B]">
              Ukuran akhir dibantu admin. Fitting bersifat opsional.
            </p>

            <div className="bg-[#F3F7EF] rounded-2xl p-4 sm:p-5 text-xs sm:text-sm text-[#2F6B3A] leading-relaxed">
              Tersedia saat ini, jadwal belum terkunci sampai DP dikonfirmasi admin. Periode dicek: {rentalPeriod} (termasuk hari ambil, pengembalian, dan proses cuci).
            </div>

            <button
              type="button"
              onClick={() => {
                setStep('form');
                scrollToTop();
              }}
              className="w-full btn-ag-primary py-3.5 rounded-xl text-sm font-bold flex items-center justify-center"
            >
              Ajukan sewa
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. TAMPILAN: AJUKAN SEWA (Form + Ringkasan Sewa)
  // =========================================================================
  if (step === 'form' && selectedKebaya && hasChecked) {
    const k = selectedKebaya;
    const photoSrc = photoUrlOf(k.photoUrl);

    return (
      <div className="space-y-6 py-2 sm:py-4">
        <button
          type="button"
          onClick={() => setStep('detail')}
          className="text-xs sm:text-sm font-bold text-[#605C58] hover:text-[#23201D] transition inline-flex items-center gap-1"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Kembali ke detail</span>
        </button>

        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#23201D]">
            Ajukan sewa
          </h1>
          <p className="text-xs sm:text-sm text-[#77716B] mt-1">Tanda * wajib diisi.</p>
        </div>

        <form onSubmit={handleSubmitBooking} className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Kolom Kiri: Data Diri, Ukuran Tubuh, & Pemakaian */}
          <div className="md:col-span-8 space-y-6">
            <Alert message={submitError} />

            {/* Box 1: Data Diri */}
            <section className="bg-white p-6 sm:p-7 rounded-3xl border border-[#E8CDB5] space-y-5">
              <h2 className="font-serif text-xl font-bold text-[#23201D]">Data diri</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <TextField
                  id="customerName"
                  label="Nama lengkap *"
                  type="text"
                  required
                  placeholder="Contoh: Siti Rahmawati"
                  value={booking.customerName}
                  onChange={updateBooking('customerName')}
                  error={bookingErrors.customerName}
                />
                <TextField
                  id="customerContact"
                  label="Nomor WhatsApp aktif *"
                  type="tel"
                  inputMode="numeric"
                  required
                  placeholder="081200000000"
                  hint="Admin menghubungi kamu lewat nomor ini."
                  value={booking.customerContact}
                  onChange={updateBooking('customerContact')}
                  error={bookingErrors.customerContact}
                />
              </div>
            </section>

            {/* Box 2: Ukuran Tubuh (Hasil dari cek ketersediaan) */}
            <section className="bg-white p-6 sm:p-7 rounded-3xl border border-[#E8CDB5] space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-serif text-xl font-bold text-[#23201D]">Ukuran tubuh</h2>
                <span className="text-xs text-[#77716B]">Sesuai hasil cek ketersediaan</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="px-4 py-3 rounded-xl border border-[#E8CDB5] bg-[#FAF7F2]">
                  <span className="block text-xs text-[#77716B]">Lingkar dada (LD)</span>
                  <strong className="text-sm sm:text-base text-[#23201D]">{criteria.ld} cm</strong>
                </div>
                <div className="px-4 py-3 rounded-xl border border-[#E8CDB5] bg-[#FAF7F2]">
                  <span className="block text-xs text-[#77716B]">Tinggi badan (TB)</span>
                  <strong className="text-sm sm:text-base text-[#23201D]">{criteria.tb} cm</strong>
                </div>
                <div className="px-4 py-3 rounded-xl border border-[#E8CDB5] bg-[#FAF7F2]">
                  <span className="block text-xs text-[#77716B]">Berat badan (BB)</span>
                  <strong className="text-sm sm:text-base text-[#23201D]">{criteria.bb} kg</strong>
                </div>
              </div>
              <p className="text-xs text-[#77716B]">
                Ingin mengubah ukuran atau tanggal? Kembali ke katalog dan lakukan cek ketersediaan ulang.
              </p>
            </section>

            {/* Box 3: Pemakaian */}
            <section className="bg-white p-6 sm:p-7 rounded-3xl border border-[#E8CDB5] space-y-5">
              <h2 className="font-serif text-xl font-bold text-[#23201D]">Pemakaian</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="block text-xs sm:text-sm font-bold text-[#23201D] mb-2">
                    Tanggal pemakaian
                  </span>
                  <div className="w-full text-sm sm:text-base px-4 py-3 rounded-xl border border-[#E8CDB5] bg-[#FAF7F2] text-[#23201D] font-medium">
                    {formattedUseDate || '-'}
                  </div>
                </div>
                <div>
                  <label htmlFor="eventPurpose" className="block text-xs sm:text-sm font-bold text-[#23201D] mb-2">
                    Keperluan *
                  </label>
                  <div className="relative">
                    <select
                      id="eventPurpose"
                      required
                      value={booking.eventPurpose}
                      onChange={updateBooking('eventPurpose')}
                      className="w-full appearance-none text-sm sm:text-base pl-4 pr-10 py-3 rounded-xl border border-[#E8CDB5] bg-[#FCFAF7] text-[#23201D] outline-none focus:bg-white focus:border-[#8A7252] focus:ring-1 focus:ring-[#8A7252] cursor-pointer font-sans transition"
                    >
                      {EVENT_PURPOSES.map((purpose) => (
                        <option key={purpose.value} value={purpose.value}>
                          {purpose.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-[#7A6549] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
                  </div>
                  <FieldError message={bookingErrors.eventPurpose} />
                </div>
              </div>

              <div className="space-y-2 pt-1 text-xs sm:text-sm text-[#23201D]">
                <label htmlFor="agreeTerms" className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    id="agreeTerms"
                    type="checkbox"
                    checked={booking.agreeTerms}
                    onChange={updateBooking('agreeTerms')}
                    className="w-4 h-4 rounded border-stone-400 text-[#8A7252] focus:ring-[#8A7252]"
                  />
                  <span>Saya menyetujui data ini digunakan untuk proses penyewaan. *</span>
                </label>
                <FieldError message={termsError} />
              </div>
            </section>
          </div>

          {/* Kolom Kanan: Ringkasan Sewa */}
          <div className="md:col-span-4 space-y-4">
            <div className="bg-white p-6 rounded-3xl border border-[#E8CDB5] space-y-5">
              <h2 className="font-serif text-xl font-bold text-[#23201D]">Ringkasan sewa</h2>

              <div className="h-40 sm:h-44 rounded-2xl overflow-hidden bg-[#F5ECE1] border border-[#F0E1D2]">
                {photoSrc ? (
                  <img
                    src={photoSrc}
                    alt={k.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-[#605C58]">
                    Foto {k.name}
                  </div>
                )}
              </div>

              <div className="space-y-2.5 text-xs sm:text-sm text-[#605C58] border-t border-b border-[#F0E1D2] py-4">
                <div className="flex justify-between gap-3">
                  <span>Kebaya</span>
                  <strong className="text-[#23201D] text-right">{k.name}</strong>
                </div>
                <div className="flex justify-between gap-3">
                  <span>Kode</span>
                  <strong className="text-[#23201D] text-right">{k.code}</strong>
                </div>
                <div className="flex justify-between gap-3">
                  <span>Tanggal</span>
                  <strong className="text-[#23201D] text-right">{formattedUseDate || '-'}</strong>
                </div>
                <div className="flex justify-between gap-3">
                  <span>Periode dicek</span>
                  <strong className="text-[#23201D] text-right">{rentalPeriod || '-'}</strong>
                </div>
                <div className="flex justify-between gap-3">
                  <span>Ukuran kebaya</span>
                  <strong className="text-[#23201D] text-right">{sizeLabel(k.sizes)}</strong>
                </div>
              </div>

              <p className="text-xs text-[#77716B] leading-relaxed">
                Tersedia saat ini, jadwal belum terkunci sampai DP dikonfirmasi admin. Ketersediaan dicek ulang saat pengajuan dikirim. Jangan membayar sebelum dikonfirmasi admin.
              </p>

              <button
                type="submit"
                disabled={saving}
                className="w-full btn-ag-primary py-3.5 rounded-xl text-sm font-bold flex items-center justify-center disabled:opacity-60"
              >
                {saving ? 'Mengirim...' : 'Kirim pengajuan'}
              </button>
            </div>
          </div>
        </form>
      </div>
    );
  }

  // =========================================================================
  // 3. TAMPILAN: PENGAJUAN TERKIRIM
  // =========================================================================
  if (step === 'confirmation' && confirmation) {
    const bookingNumber = confirmation.id ? String(confirmation.id) : '-';
    const kebayaName = confirmation.kebaya?.name || selectedKebaya?.name;
    const kebayaCode = confirmation.kebaya?.code || selectedKebaya?.code;
    // Perkiraan ukuran tubuh pelanggan dari layanan model, bukan ukuran kebaya; kosong bila model tidak tersedia.
    const estimatedSize = confirmation.estimatedSize || 'Dikonfirmasi admin';
    const whatsappLines = [
      'Halo Admin By Ariegunarti, saya baru mengirim pengajuan sewa:',
      `- Nomor pengajuan: #${bookingNumber}`,
      booking.customerName?.trim() ? `- Nama: ${booking.customerName.trim()}` : null,
      kebayaName ? `- Koleksi: ${kebayaName}${kebayaCode ? ` (${kebayaCode})` : ''}` : null,
      formattedUseDate ? `- Tanggal pemakaian: ${formattedUseDate}` : null,
      `- Perkiraan ukuran: ${estimatedSize}`,
      'Mohon konfirmasi ketersediaan, ukuran, dan biaya sewa. Terima kasih.',
    ].filter(Boolean);
    const whatsappConfirmUrl = `${ADMIN_WHATSAPP_URL}?text=${encodeURIComponent(whatsappLines.join('\n'))}`;

    return (
      <div className="py-4 sm:py-8">
        <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-[#E8CDB5] p-6 sm:p-10 space-y-6">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#7A6549] block">
              PENGAJUAN DITERIMA
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#23201D] leading-tight">
              Pengajuan berhasil dikirim
            </h1>
            <p className="text-sm text-[#605C58] leading-relaxed">
              Simpan nomor pengajuan ini. Admin akan menghubungi melalui nomor WhatsApp yang diisi untuk konfirmasi ketersediaan, ukuran, biaya, dan jadwal.
            </p>
          </div>

          <div className="bg-[#F5EBDF] rounded-2xl p-5 sm:p-6 space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-[#605C58]">Nomor pengajuan</span>
              <strong className="text-[#23201D]">#{bookingNumber}</strong>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#605C58]">Kebaya</span>
              <strong className="text-[#23201D] text-right">{kebayaName}</strong>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#605C58]">Kode</span>
              <strong className="text-[#23201D]">{kebayaCode}</strong>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#605C58]">Perkiraan ukuran</span>
              <strong className="text-[#23201D]">{estimatedSize}</strong>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#605C58]">Status</span>
              <strong className="text-[#23201D]">{statusLabel(confirmation.status)}</strong>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-[#77716B]">
            Belum ada pembayaran saat ini. Jadwal baru dikunci setelah DP dibayarkan dan dikonfirmasi admin.
          </p>

          <div className="bg-[#FAF5EE] border border-[#E8CDB5] rounded-2xl p-4 space-y-3">
            <p className="text-xs sm:text-sm text-[#23201D] leading-relaxed">
              Silakan konfirmasi pengajuan kebaya Anda ke WhatsApp admin melalui tombol di bawah ini (nomor pengajuan dan detail sewa akan terisi otomatis).
            </p>
            <a
              href={whatsappConfirmUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ag-primary w-full py-3.5 px-6 rounded-xl text-sm font-bold flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Konfirmasi via WhatsApp Admin</span>
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={() => {
                setStep('catalog');
                setSelectedKebaya(null);
                setConfirmation(null);
                scrollToTop();
              }}
              className="py-3.5 px-6 rounded-xl border border-[#E8CDB5] bg-white hover:bg-[#FAF7F2] text-[#23201D] text-sm font-bold flex items-center justify-center transition"
            >
              Kembali ke katalog
            </button>
            <Link
              to="/panduan-sewa"
              className="py-3.5 px-6 rounded-xl border border-[#E8CDB5] bg-white hover:bg-[#FAF7F2] text-[#23201D] text-sm font-bold flex items-center justify-center transition"
            >
              Baca panduan sewa
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. TAMPILAN: PENGAJUAN GAGAL · JADWAL TERKUNCI
  // =========================================================================
  if (step === 'locked' && selectedKebaya) {
    const k = selectedKebaya;
    return (
      <div className="space-y-6 py-4 sm:py-6">
        <div className="space-y-2">
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#23201D]">
            Jadwal baru saja terkunci
          </h1>
          <p className="text-sm sm:text-base text-[#605C58]">
            Ketersediaan berubah saat pengajuan Anda dikirim.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
          <div className="bg-[#FBEFEC] border border-[#EFD5BF] rounded-2xl p-6 sm:p-8 space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[#9A352B] block">
              PENGAJUAN BELUM DIKIRIM
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#23201D] leading-snug">
              Maaf, tanggal ini sudah tidak tersedia
            </h2>
            <p className="text-sm sm:text-base text-[#9A352B] leading-relaxed">
              {submitError ||
                `Saat dicek ulang, periode ${rentalPeriod || formattedUseDate} untuk ${k.name} sudah terkunci karena DP pelanggan lain telah tercatat.`}
            </p>
            <p className="text-xs sm:text-sm text-[#605C58] leading-relaxed">
              Tidak ada pengajuan baru yang dibuat. Data form tetap dipertahankan; pilih tanggal atau kebaya lain lalu cek ulang.
            </p>

            <div className="space-y-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setSubmitError('');
                  setAvailability(null);
                  setSelectedKebaya(null);
                  setStep('catalog');
                  scrollToTop();
                }}
                className="w-full btn-ag-primary py-3.5 rounded-xl text-sm font-bold flex items-center justify-center"
              >
                Ubah tanggal &amp; cek ulang
              </button>
            </div>
          </div>

          <div className="bg-white border border-[#EFD5BF] rounded-2xl p-6 sm:p-8 space-y-4">
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#23201D]">
              Ringkasan pilihan
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-[#605C58]">Kebaya</span>
                <strong className="text-[#23201D] text-right">{k.name}</strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#605C58]">Kode</span>
                <strong className="text-[#23201D] text-right">
                  {k.code} · Ukuran {sizeLabel(k.sizes)}
                </strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#605C58]">Pemakaian</span>
                <strong className="text-[#23201D] text-right">{formattedUseDate || '-'}</strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#605C58]">Periode bentrok</span>
                <strong className="text-[#9A352B] text-right">{rentalPeriod || '-'}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 5. TAMPILAN: KATALOG & HASIL CEK KETERSEDIAAN
  // =========================================================================

  return (
    <div className="space-y-6 sm:space-y-8 py-2 sm:py-4">
      <div className="space-y-1.5">
        <h1 className="font-serif text-[26px] sm:text-4xl lg:text-5xl font-bold text-[#23201D] leading-tight">
          {hasChecked ? 'Hasil cek ketersediaan' : 'Katalog Kebaya & Kemeja Couple'}
        </h1>
        <p className="text-xs sm:text-base text-[#605C58]">
          {hasChecked
            ? `Pakai ${formattedUseDate} · LD ${criteria.ld} · TB ${criteria.tb} · BB ${criteria.bb}. Rentang yang dicek: ${rentalPeriod}.`
            : 'Pilih kategori, tentukan tanggal dan ukuran tubuh, lalu cek ketersediaan koleksi dari butik.'}
        </p>
      </div>

      {/* Filter Tanggal, Kategori & Ukuran Tubuh */}
      <form
        onSubmit={runAvailabilityCheck}
        className="bg-white p-4 sm:p-6 rounded-3xl sm:rounded-3xl border border-[#E8CDB5] space-y-3.5 sm:space-y-4"
      >
        <fieldset disabled={checking} className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 min-w-0">
          <div className="grid grid-cols-12 gap-2 sm:gap-4 lg:contents min-w-0">
            <div className="col-span-6 lg:col-span-3 lg:order-1 min-w-0">
              <label
                htmlFor="useDate"
                className="block text-[11px] sm:text-sm font-bold text-[#23201D] mb-1.5 sm:mb-2 truncate"
              >
                Tanggal pemakaian *
              </label>
              <div className="relative">
                <input
                  id="useDate"
                  type="date"
                  required
                  min={minUseDate}
                  max={maxUseDate}
                  value={criteria.useDate}
                  onChange={(e) => {
                    setUseDateBadInput(Boolean(e.target.validity?.badInput));
                    updateCriteria('useDate')(e);
                  }}
                  // Chrome tidak mengirim input/change selama tanggal belum lengkap, jadi dicek saat kolom ditinggalkan.
                  onBlur={(e) => setUseDateBadInput(Boolean(e.currentTarget.validity?.badInput))}
                  onClick={(e) => {
                    if (isFirefox) {
                      try {
                        e.currentTarget.showPicker?.();
                      } catch {
                        // Abaikan jika browser membatasi showPicker
                      }
                    }
                  }}
                  className={`peer w-full min-w-0 max-w-full appearance-none h-[44px] sm:h-[48px] text-sm sm:text-base pl-3 sm:pl-4 ${
                    isFirefox ? 'pr-3 sm:pr-4' : 'pr-9 sm:pr-10'
                  } py-2 sm:py-2.5 rounded-xl sm:rounded-xl border border-[#E8CDB5] bg-[#FCFAF7] outline-none focus:bg-white focus:border-[#8A7252] focus:ring-1 focus:ring-[#8A7252] font-sans transition [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:cursor-pointer ${
                    // Saat fokus atau badInput aktif, tanggal yang diketik sebagian tetap terlihat.
                    criteria.useDate || useDateBadInput
                      ? 'text-[#23201D]'
                      : 'text-transparent focus:text-[#23201D]'
                  }`}
                />
                {!criteria.useDate && !useDateBadInput && (
                  <span className="pointer-events-none absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 text-sm sm:text-base text-[#77716B] truncate right-9 peer-focus:hidden">
                    Pilih tanggal
                  </span>
                )}
                {!isFirefox && (
                  <Calendar className="w-4 h-4 text-[#7A6549] pointer-events-none absolute right-3 sm:right-3.5 top-1/2 -translate-y-1/2" />
                )}
              </div>
              <FieldError message={fieldErrors.useDate} />
            </div>
            <div className="col-span-6 lg:col-span-3 lg:order-5 min-w-0">
              <label
                htmlFor="category"
                className="block text-[11px] sm:text-sm font-bold text-[#23201D] mb-1.5 sm:mb-2 truncate"
              >
                Kategori
              </label>
              <div className="relative">
                <select
                  id="category"
                  value={criteria.category}
                  onChange={updateCriteria('category')}
                  className="w-full min-w-0 max-w-full appearance-none h-[44px] sm:h-[48px] text-sm sm:text-base pl-2.5 sm:pl-4 pr-7 sm:pr-10 py-2 sm:py-2.5 rounded-xl sm:rounded-xl border border-[#E8CDB5] bg-[#FCFAF7] text-[#23201D] outline-none focus:bg-white focus:border-[#8A7252] focus:ring-1 focus:ring-[#8A7252] cursor-pointer font-sans transition"
                >
                  {CATEGORY_OPTIONS.map((option) => (
                    <option key={option.value || 'all'} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-[#7A6549] pointer-events-none absolute right-2.5 sm:right-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:gap-4 lg:contents min-w-0">
            <div className="lg:col-span-2 lg:order-2 min-w-0">
              <TextField
                id="ld"
                label="LD (cm) *"
                type="number"
                required
                min="60"
                step="0.1"
                max="150"
                placeholder="90"
                value={criteria.ld}
                onChange={updateCriteria('ld')}
                error={fieldErrors.ld}
              />
            </div>
            <div className="lg:col-span-2 lg:order-3 min-w-0">
              <TextField
                id="tb"
                label="TB (cm) *"
                type="number"
                required
                min="130"
                step="0.1"
                max="200"
                placeholder="160"
                value={criteria.tb}
                onChange={updateCriteria('tb')}
                error={fieldErrors.tb}
              />
            </div>
            <div className="lg:col-span-2 lg:order-4 min-w-0">
              <TextField
                id="bb"
                label="BB (kg) *"
                type="number"
                required
                min="30"
                step="0.1"
                max="150"
                placeholder="52"
                value={criteria.bb}
                onChange={updateCriteria('bb')}
                error={fieldErrors.bb}
              />
            </div>
          </div>
        </fieldset>

        <Alert message={requestError} />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#F0E1D2]">
          <p className="text-xs sm:text-sm text-[#77716B]" aria-live="polite">
            {/* Server gratis Render tidur saat sepi; permintaan pertama bisa sampai ~30 detik. */}
            {checking
              ? 'Sedang memeriksa. Pengecekan pertama bisa butuh hingga 30 detik.'
              : hasChecked
              ? `${kebayaList.length} koleksi tersedia. Biaya dan ketersediaan final dikonfirmasi admin.`
              : 'Isi tanggal dan ukuran tubuh untuk cek ketersediaan dari butik.'}
          </p>

          <button
            type="submit"
            disabled={checking}
            className="btn-ag-primary px-6 py-3 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 shrink-0"
          >
            <Search className="w-4 h-4" />
            <span>{checking ? 'Memeriksa...' : 'Cek ketersediaan'}</span>
          </button>
        </div>
      </form>

      {/* Kondisi Sebelum Cek Tanggal vs Hasil Cek Ketersediaan */}
      {!hasChecked ? (
        <div className="space-y-4 sm:space-y-6">
          <div className="bg-white border border-[#E8CDB5] rounded-3xl sm:rounded-3xl p-4 sm:p-6 text-center space-y-1.5">
            <h2 className="font-serif text-lg sm:text-2xl font-bold text-[#23201D]">
              Koleksi Butik
            </h2>
            <p className="text-xs sm:text-sm text-[#605C58] max-w-xl mx-auto leading-relaxed">
              Pilih tanggal pemakaian dan isi ukuran tubuh di atas, lalu klik{' '}
              <strong className="text-[#23201D]">Cek ketersediaan</strong> untuk melihat pilihan yang tersedia dan mengajukan sewa.
            </p>
          </div>

          {(() => {
            const filteredPreview = criteria.category
              ? previewKebaya.filter((item) => item.category === criteria.category)
              : previewKebaya;

            if (previewLoading) {
              return (
                <p className="text-center text-xs sm:text-sm text-[#77716B] py-4">
                  Memuat daftar koleksi butik...
                </p>
              );
            }

            if (previewError) {
              return (
                <div role="alert" className="text-center space-y-3 py-4">
                  <p className="text-xs sm:text-sm text-[#605C58]">
                    Daftar koleksi belum bisa dimuat. Server mungkin sedang bangun, coba lagi sebentar.
                  </p>
                  <button
                    type="button"
                    onClick={() => setPreviewAttempt((n) => n + 1)}
                    className="min-h-[44px] px-5 rounded-xl border border-[#E8CDB5] bg-white hover:bg-[#FAF7F2] text-[#23201D] text-xs sm:text-sm font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8A7252]"
                  >
                    Muat ulang koleksi
                  </button>
                </div>
              );
            }

            if (filteredPreview.length === 0) {
              return (
                <p className="text-center text-xs sm:text-sm text-[#605C58] py-4">
                  {criteria.category
                    ? `Belum ada koleksi ${categoryLabel(criteria.category)} di butik. Pilih kategori Semua untuk melihat koleksi lain.`
                    : 'Belum ada koleksi di butik.'}
                </p>
              );
            }

            return (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-5">
                {filteredPreview.map((k) => {
                  const photoSrc = photoUrlOf(k.photoUrl);
                  return (
                    <div
                      key={k.id}
                      className="bg-white rounded-2xl sm:rounded-3xl border border-[#E8CDB5] overflow-hidden flex flex-col"
                    >
                      <div className="h-32 sm:h-52 bg-[#F5ECE1] overflow-hidden relative">
                        {photoSrc ? (
                          <img
                            src={photoSrc}
                            alt={k.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[11px] sm:text-xs text-[#605C58] px-2 text-center">
                            Foto {k.name}
                          </div>
                        )}
                      </div>

                      <div className="p-2.5 sm:p-5 flex flex-col flex-1 gap-2 sm:gap-3">
                        <div>
                          <h3 className="font-serif font-bold text-sm sm:text-xl text-[#23201D] leading-snug line-clamp-2">
                            {k.name}
                          </h3>
                          <p className="text-[11px] sm:text-sm text-[#77716B] mt-0.5 leading-snug">
                            {cardMeta(k)}
                          </p>
                        </div>

                        <div className="pt-1 mt-auto">
                          <button
                            type="button"
                            onClick={() => {
                              scrollToTop();
                              document.getElementById('useDate')?.focus();
                            }}
                            className="w-full py-2 sm:py-2.5 px-2 rounded-xl sm:rounded-xl border border-[#E8CDB5] hover:border-[#8A7252] bg-[#FAF7F2] hover:bg-[#F5ECE1] text-[#605C58] text-[11px] sm:text-xs font-bold flex items-center justify-center text-center transition"
                          >
                            Cek tanggal &amp; ukuran
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      ) : kebayaList.length === 0 ? (
        <div className="bg-[#FBEFEC] border border-[#EFD5BF] rounded-3xl p-5 sm:p-6 space-y-2.5">
          <span className="text-xs font-bold uppercase tracking-wider text-[#9A352B] block">
            TIDAK TERSEDIA
          </span>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#23201D]">
            Belum ada koleksi tersedia di tanggal ini
          </h2>
          <p className="text-xs sm:text-sm text-[#605C58] leading-relaxed">
            Untuk pemakaian {formattedUseDate} (rentang dicek: {rentalPeriod}),{' '}
            {criteria.category
              ? `koleksi ${categoryLabel(criteria.category)} sedang tidak tersedia. Silakan coba tanggal lain atau pilih kategori Semua.`
              : 'semua koleksi sedang tidak tersedia. Silakan coba tanggal lain.'}
          </p>
          <p className="text-xs text-[#605C58]">
            Rentang tanggal tersebut sudah termasuk hari ambil, pengembalian, dan proses cuci agar koleksi siap dipakai.
          </p>
        </div>
      ) : (
        <>
          {/* Banner Tersedia */}
          <div className="bg-[#F3F7EF] border border-[#B7D1AC] rounded-3xl p-5 sm:p-6 space-y-3.5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="bg-[#2F6B3A] text-white text-[11px] font-bold tracking-wider uppercase px-3.5 py-1 rounded-full">
                TERSEDIA
              </span>
              <h2 className="font-serif text-lg sm:text-xl font-bold text-[#23201D]">
                {kebayaList.length} koleksi tersedia untuk {formattedUseDate}
              </h2>
            </div>

            <p className="text-xs sm:text-sm text-[#605C58] leading-relaxed">
              Rentang yang dicek: {rentalPeriod} (ambil sampai kembali + jeda laundry).
              {availability?.sizeEstimate?.message ? ` ${availability.sizeEstimate.message}.` : ''}
            </p>

            <div className="bg-[#FFF7E6] border border-[#ECD29A] rounded-xl p-3.5 sm:p-4 flex items-start gap-2.5 text-xs sm:text-sm text-[#5A4512]">
              <Info className="w-4 h-4 text-[#8A6A1F] shrink-0 mt-0.5" />
              <span>
                Tersedia saat ini, belum terkunci sampai DP tercatat. Pelanggan lain masih bisa mengajukan kebaya dan tanggal yang sama sebelum DP masuk.
              </span>
            </div>
          </div>

          {/* Grid Koleksi Tersedia dari Database */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-5">
            {kebayaList.map((k) => {
              const photoSrc = photoUrlOf(k.photoUrl);
              return (
                <div
                  key={k.id}
                  className="bg-white rounded-2xl sm:rounded-3xl border border-[#E8CDB5] overflow-hidden flex flex-col"
                >
                  <div className="h-32 sm:h-52 bg-[#F5ECE1] overflow-hidden relative">
                    {photoSrc ? (
                      <img
                        src={photoSrc}
                        alt={k.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[11px] sm:text-xs text-[#605C58] px-2 text-center">
                        Foto {k.name}
                      </div>
                    )}
                  </div>

                  <div className="p-2.5 sm:p-5 flex flex-col flex-1 gap-2 sm:gap-3">
                    <div>
                      <h2 className="font-serif font-bold text-sm sm:text-xl text-[#23201D] leading-snug line-clamp-2">
                        {k.name}
                      </h2>
                      <p className="text-[11px] sm:text-sm text-[#77716B] mt-0.5 leading-snug">
                        {cardMeta(k)}
                      </p>
                    </div>

                    <div className="bg-[#F3F7EF] rounded-xl sm:rounded-xl px-2.5 sm:px-4 py-1.5 sm:py-2.5 text-[10px] sm:text-sm text-[#2F6B3A] leading-snug">
                      TERSEDIA · {formattedUseDate}
                      {k.sizeMatch !== null && k.sizeMatch !== undefined
                        ? ` · ${sizeMatchLabel(k.sizeMatch)}`
                        : ''}
                    </div>

                    <div className="pt-1 mt-auto">
                      <button
                        type="button"
                        onClick={() => openDetail(k)}
                        className="w-full py-2 sm:py-3 rounded-xl sm:rounded-xl border border-[#E8CDB5] hover:border-[#8A7252] bg-white hover:bg-[#FAF7F2] text-[#23201D] text-[11px] sm:text-sm font-bold flex items-center justify-center transition"
                      >
                        Lihat detail
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
