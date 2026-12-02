import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  ChevronLeft,
  AlertCircle,
  Info,
} from 'lucide-react';
import { apiClient, API_BASE_URL } from '../../services/api';

const EVENT_PURPOSES = [
  { value: 'wisuda', label: 'Wisuda' },
  { value: 'kartini', label: 'Kartini' },
  { value: 'pernikahan', label: 'Pernikahan' },
  { value: 'lamaran', label: 'Lamaran' },
  { value: 'lainnya', label: 'Lainnya' },
];

const DEFAULT_KEBAYA = [
  {
    id: 1,
    name: 'Kebaya Ayu Ivory',
    code: 'KBY-001',
    size: 'M',
    color: 'Ivory / Natural',
    photoUrl: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 2,
    name: 'Kebaya Laras Sage',
    code: 'KBY-002',
    size: 'S',
    color: 'Sage',
    photoUrl: 'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80',
  },
];

const EMPTY_CRITERIA = { useDate: '', ld: '', tb: '', bb: '' };
const EMPTY_BOOKING = {
  customerName: '',
  customerContact: '',
  eventPurpose: 'wisuda',
  notes: '',
  agreeFitting: true,
  agreeTerms: false,
};

const STORAGE_KEY = 'kebaya_customer_bookings';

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

const getJakartaTomorrow = () => {
  const parts = jakartaDateFormatter.formatToParts(new Date());
  const part = (type) => parts.find((item) => item.type === type).value;
  const tomorrow = new Date(
    Date.UTC(Number(part('year')), Number(part('month')) - 1, Number(part('day')) + 1)
  );
  return tomorrow.toISOString().slice(0, 10);
};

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
  if (!parsed) return isoDate || '—';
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

const photoUrlOf = (photoUrl, fallbackCode) => {
  if (photoUrl) {
    if (/^(https?:|data:|\/assets\/)/i.test(photoUrl)) return photoUrl;
    return `${API_BASE_URL.replace(/\/+$/, '')}${photoUrl}`;
  }
  const fallback = DEFAULT_KEBAYA.find((item) => item.code === fallbackCode);
  return fallback?.photoUrl || '';
};

const inferColor = (k) => {
  if (k?.color) return k.color;
  if (k?.name?.toLowerCase().includes('sage')) return 'Sage';
  return 'Ivory / Natural';
};

const isItemAvailable = (item) => {
  if (typeof item?.isAvailable === 'boolean') return item.isAvailable;
  if (typeof item?.available === 'boolean') return item.available;
  if (item?.status === 'unavailable' || item?.status === 'locked') return false;
  return true;
};

const saveBookingLocally = (record) => {
  try {
    const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    const next = [record, ...existing.filter((item) => item.bookingNumber !== record.bookingNumber)].slice(0, 20);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }
};

const FieldError = ({ message }) =>
  message ? (
    <p role="alert" className="mt-1.5 text-xs text-[#9A352B] font-medium">
      {message}
    </p>
  ) : null;

const TextField = ({ id, label, hint, error, ...input }) => (
  <div>
    <label htmlFor={id} className="block text-xs sm:text-sm font-bold text-[#111111] mb-2">
      {label}
    </label>
    <input
      id={id}
      {...input}
      className="w-full text-sm sm:text-base px-4 py-3 rounded-[14px] border border-[#E8CDB5] bg-[#FCFAF7] text-[#111111] placeholder:text-[#77716B] outline-none focus:bg-white focus:border-[#8A7252] focus:ring-1 focus:ring-[#8A7252] font-sans transition"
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
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const minUseDate = getJakartaTomorrow();

  // flow steps: 'catalog' | 'detail' | 'form' | 'confirmation' | 'locked'
  const [step, setStep] = useState('catalog');
  const [criteria, setCriteria] = useState({ ...EMPTY_CRITERIA });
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

  useEffect(() => {
    const kebayaParam = searchParams.get('kebaya');
    if (kebayaParam && !selectedKebaya && step === 'catalog') {
      const matched = DEFAULT_KEBAYA.find(
        (item) => item.code.toLowerCase() === kebayaParam.toLowerCase() || String(item.id) === kebayaParam
      );
      if (matched) {
        setSelectedKebaya(matched);
        setStep('detail');
      }
    }
  }, [searchParams]);

  const updateCriteria = (key) => (event) =>
    setCriteria((current) => ({ ...current, [key]: event.target.value }));

  const updateBooking = (key) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    if (key === 'agreeTerms' && value) setTermsError('');
    setBooking((current) => ({ ...current, [key]: value }));
  };

  const runAvailabilityCheck = async (e, overrideDate) => {
    if (e) e.preventDefault();
    const targetDate = overrideDate || criteria.useDate;
    if (overrideDate) {
      setCriteria((current) => ({ ...current, useDate: overrideDate }));
    }
    setFieldErrors({});
    setRequestError('');
    setChecking(true);
    try {
      const envelope = await apiClient.get('/kebaya/available', {
        params: {
          useDate: targetDate,
          ld: Number(criteria.ld),
          tb: Number(criteria.tb),
          bb: Number(criteria.bb),
        },
      });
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

  const handleSubmitBooking = async (event) => {
    event.preventDefault();
    if (!selectedKebaya) return;
    if (!booking.agreeTerms) {
      setTermsError('Setujui penggunaan data sebelum mengirim pengajuan.');
      return;
    }
    setBookingErrors({});
    setTermsError('');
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
        notes: booking.notes.trim() || undefined,
      });
      const data = envelope.data;
      const bookingNumber = data.id ? String(data.id) : '261';
      saveBookingLocally({
        bookingNumber,
        customerContact: booking.customerContact.trim(),
        customerName: booking.customerName.trim(),
        kebayaName: data.kebaya?.name || selectedKebaya.name,
        kebayaCode: data.kebaya?.code || selectedKebaya.code,
        estimatedSize: data.estimatedSize || selectedKebaya.size,
        useDate: criteria.useDate,
        rentalPeriod: resolveRentalPeriod(criteria.useDate, data.rentalPeriod || availability?.rentalPeriod),
        status: data.status || 'Menunggu konfirmasi',
        dpStatus: data.dpPaid ? 'Diterima' : 'Belum tercatat',
        dpConfirmed: Boolean(data.dpPaid),
        adminApproved: Boolean(data.adminApproved),
      });
      setConfirmation(data);
      setStep('confirmation');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      const envelope = toEnvelope(error);
      if (envelope.code === 'VALIDATION_ERROR' && Array.isArray(envelope.errors)) {
        setBookingErrors(mapFieldErrors(envelope.errors));
      } else if (envelope.code === 'KEBAYA_NOT_AVAILABLE') {
        setSubmitError(envelope.message || 'Kebaya ini sudah tidak tersedia.');
        setStep('locked');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setSubmitError(envelope.message || 'Gagal mengirim pengajuan sewa.');
      }
    } finally {
      setSaving(false);
    }
  };

  // Hitung daftar kebaya dengan status ketersediaan
  const hasChecked = Boolean(availability);
  const rawApiList = Array.isArray(availability?.kebaya) ? availability.kebaya : null;

  const kebayaList = (() => {
    if (!rawApiList) return DEFAULT_KEBAYA;
    if (rawApiList.length === 0) {
      return DEFAULT_KEBAYA.map((item) => ({ ...item, isAvailable: false }));
    }
    const normalizedApi = rawApiList.map((item) => ({
      ...item,
      isAvailable: isItemAvailable(item),
    }));
    // Jika API hanya mengembalikan kebaya yang tersedia dan menyembunyikan kebaya bawaan yang bentrok,
    // tampilkan juga status "tidak tersedia" agar konsisten dengan layar Hasil cek ketersediaan di Figcraft
    const existingCodes = new Set(normalizedApi.map((item) => item.code));
    const missingDefaults = DEFAULT_KEBAYA.filter((item) => !existingCodes.has(item.code)).map((item) => ({
      ...item,
      isAvailable: false,
    }));
    return [...normalizedApi, ...missingDefaults];
  })();

  const availableKebayas = kebayaList.filter((item) => item.isAvailable !== false);
  const unavailableKebayas = kebayaList.filter((item) => item.isAvailable === false);
  const formattedUseDate = criteria.useDate ? formatIndoDate(criteria.useDate) : '';
  const rentalPeriod = resolveRentalPeriod(criteria.useDate, availability?.rentalPeriod);

  // =========================================================================
  // 1. TAMPILAN: DETAIL KEBAYA (Tersedia & Tidak Tersedia)
  // =========================================================================
  if (step === 'detail' && selectedKebaya) {
    const k = selectedKebaya;
    const isUnavailable = hasChecked && k.isAvailable === false;
    const suggestedNext1 = criteria.useDate ? addDaysIso(criteria.useDate, 7) : addDaysIso(minUseDate, 7);
    const suggestedNext2 = criteria.useDate ? addDaysIso(criteria.useDate, 14) : addDaysIso(minUseDate, 14);

    return (
      <div className="space-y-6 py-2 sm:py-4">
        <button
          type="button"
          onClick={() => setStep('catalog')}
          className="text-xs sm:text-sm font-bold text-[#605C58] hover:text-[#24221F] transition inline-flex items-center gap-1"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Kembali ke katalog</span>
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Foto Kebaya Besar */}
          <div className="md:col-span-6 bg-white rounded-[24px] border border-[#E8CDB5] overflow-hidden aspect-[4/3] sm:aspect-square shadow-sm">
            <img
              src={photoUrlOf(k.photoUrl, k.code)}
              alt={k.name}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Rincian Spesifikasi */}
          <div className="md:col-span-6 space-y-6">
            <div className="space-y-2">
              <span className="text-xs font-bold tracking-wider text-[#7A6549] uppercase block">
                {k.code} · KOLEKSI KEBAYA
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#24221F] leading-tight">
                {k.name}
              </h1>
              <p className="text-sm text-[#605C58] leading-relaxed">
                {k.description || 'Kebaya bernuansa elegan untuk melengkapi momen spesial Anda.'}
              </p>
            </div>

            {/* Tabel Spesifikasi */}
            <div className="bg-white rounded-2xl border border-[#E8CDB5] px-5 py-2 divide-y divide-[#F0E1D2] text-sm">
              <div className="flex justify-between items-center py-3">
                <span className="text-[#77716B]">Ukuran</span>
                <span className="font-bold text-[#111111]">{k.size}</span>
              </div>
              <div className="flex justify-between items-center py-3">
                <span className="text-[#77716B]">Warna</span>
                <span className="font-bold text-[#111111]">{inferColor(k)}</span>
              </div>
              <div className="flex justify-between items-center py-3">
                <span className="text-[#77716B]">Tanggal pemakaian</span>
                <span className="font-bold text-[#111111]">{formattedUseDate || 'Sesuai input'}</span>
              </div>
              <div className="flex justify-between items-center py-3">
                <span className="text-[#77716B]">Biaya sewa</span>
                <span className="font-bold text-[#111111]">Dikonfirmasi admin</span>
              </div>
            </div>

            <p className="text-xs text-[#77716B]">
              Ukuran akhir dibantu admin. Fitting bersifat opsional.
            </p>

            {/* Banner Ketersediaan */}
            {isUnavailable ? (
              <>
                <div className="bg-[#FBEFEC] rounded-2xl p-4 sm:p-5 text-xs sm:text-sm text-[#9A352B] leading-relaxed">
                  Tidak tersedia di tanggal ini. Periode {rentalPeriod} sudah terkunci (ambil sampai kembali + jeda laundry).
                </div>

                <button
                  type="button"
                  disabled
                  className="w-full py-3.5 rounded-[14px] bg-[#DED8D0] text-[#605C58] text-xs sm:text-sm font-bold tracking-wide uppercase flex items-center justify-center cursor-not-allowed"
                >
                  AJUKAN SEWA · TIDAK TERSEDIA
                </button>

                {/* Saran tanggal lain */}
                <div className="space-y-3 pt-2">
                  <div>
                    <h2 className="font-sans text-sm sm:text-base font-bold text-[#24221F]">
                      Coba pemakaian {formatIndoDate(suggestedNext1)}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#24221F] mt-0.5">
                      Periode {resolveRentalPeriod(suggestedNext1)} tersedia saat ini. Cek ulang sebelum mengajukan.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setCriteria((current) => ({ ...current, useDate: suggestedNext1 }));
                        setStep('catalog');
                      }}
                      className="flex-1 btn-ag-primary py-3.5 rounded-[14px] text-xs sm:text-sm font-bold tracking-wide uppercase flex items-center justify-center"
                    >
                      PILIH TANGGAL LAIN
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (criteria.ld && criteria.tb && criteria.bb) {
                          const data = await runAvailabilityCheck(null, suggestedNext2);
                          if (data) {
                            const updated = (data.kebaya || []).find((item) => item.code === k.code);
                            if (updated) {
                              setSelectedKebaya({ ...updated, isAvailable: isItemAvailable(updated) });
                            }
                          }
                        } else {
                          setCriteria((current) => ({ ...current, useDate: suggestedNext2 }));
                          setStep('catalog');
                        }
                      }}
                      className="px-5 py-3.5 rounded-[14px] border border-[#EFD5BF] bg-white hover:bg-[#FAF7F2] text-[#24221F] text-xs sm:text-sm font-bold flex items-center justify-center transition"
                    >
                      Cek {formatIndoDate(suggestedNext2)}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="bg-[#F3F7EF] rounded-2xl p-4 sm:p-5 text-xs sm:text-sm text-[#2F6B3A] leading-relaxed">
                  Tersedia saat ini, belum terkunci sampai DP tercatat.{' '}
                  {rentalPeriod
                    ? `Periode dicek: ${rentalPeriod} (ambil sampai kembali + jeda laundry).`
                    : 'Periode ambil sampai kembali + jeda laundry akan dicek saat pengajuan.'}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setStep('form');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="w-full btn-ag-primary py-3.5 rounded-[14px] text-xs sm:text-sm font-bold tracking-wide uppercase flex items-center justify-center"
                >
                  AJUKAN SEWA
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. TAMPILAN: AJUKAN SEWA (Form + Ringkasan Sewa)
  // =========================================================================
  if (step === 'form' && selectedKebaya) {
    const k = selectedKebaya;
    return (
      <div className="space-y-6 py-2 sm:py-4">
        <button
          type="button"
          onClick={() => setStep('detail')}
          className="text-xs sm:text-sm font-bold text-[#605C58] hover:text-[#24221F] transition inline-flex items-center gap-1"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Kembali ke detail</span>
        </button>

        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#24221F]">
            Ajukan sewa
          </h1>
          <p className="text-xs sm:text-sm text-[#77716B] mt-1">Tanda * wajib diisi.</p>
        </div>

        <form onSubmit={handleSubmitBooking} className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Kolom Kiri: Data Diri, Ukuran Tubuh, & Pemakaian */}
          <div className="md:col-span-8 space-y-6">
            <Alert message={submitError} />

            {/* Box 1: Data Diri */}
            <section className="bg-white p-6 sm:p-7 rounded-[24px] border border-[#E8CDB5] space-y-5">
              <h2 className="font-serif text-xl font-bold text-[#24221F]">Data diri</h2>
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
                  type="text"
                  required
                  maxLength={50}
                  placeholder="0812 0000 0000"
                  hint="Admin menghubungi kamu lewat nomor ini."
                  value={booking.customerContact}
                  onChange={updateBooking('customerContact')}
                  error={bookingErrors.customerContact}
                />
              </div>
            </section>

            {/* Box 2: Ukuran Tubuh */}
            <section className="bg-white p-6 sm:p-7 rounded-[24px] border border-[#E8CDB5] space-y-4">
              <h2 className="font-serif text-xl font-bold text-[#24221F]">Ukuran tubuh</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <TextField
                  id="ld"
                  label="Lingkar dada (cm) *"
                  type="number"
                  required
                  min="60"
                  max="150"
                  placeholder="90"
                  value={criteria.ld}
                  onChange={updateCriteria('ld')}
                  error={fieldErrors.ld || bookingErrors.ld}
                />
                <TextField
                  id="tb"
                  label="Tinggi badan (cm) *"
                  type="number"
                  required
                  min="130"
                  max="200"
                  placeholder="160"
                  value={criteria.tb}
                  onChange={updateCriteria('tb')}
                  error={fieldErrors.tb || bookingErrors.tb}
                />
                <TextField
                  id="bb"
                  label="Berat badan (kg) *"
                  type="number"
                  required
                  min="30"
                  max="150"
                  placeholder="52"
                  value={criteria.bb}
                  onChange={updateCriteria('bb')}
                  error={fieldErrors.bb || bookingErrors.bb}
                />
              </div>
              <p className="text-xs text-[#77716B]">Ukur lingkar dada pada bagian terlebar.</p>
            </section>

            {/* Box 3: Pemakaian */}
            <section className="bg-white p-6 sm:p-7 rounded-[24px] border border-[#E8CDB5] space-y-5">
              <h2 className="font-serif text-xl font-bold text-[#24221F]">Pemakaian</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <TextField
                  id="useDate"
                  label="Tanggal pemakaian *"
                  type="date"
                  required
                  min={minUseDate}
                  value={criteria.useDate}
                  onChange={updateCriteria('useDate')}
                  error={fieldErrors.useDate || bookingErrors.useDate}
                />
                <div>
                  <label htmlFor="eventPurpose" className="block text-xs sm:text-sm font-bold text-[#111111] mb-2">
                    Keperluan *
                  </label>
                  <select
                    id="eventPurpose"
                    required
                    value={booking.eventPurpose}
                    onChange={updateBooking('eventPurpose')}
                    className="w-full text-sm sm:text-base px-4 py-3 rounded-[14px] border border-[#E8CDB5] bg-[#FCFAF7] text-[#111111] outline-none focus:bg-white focus:border-[#8A7252] focus:ring-1 focus:ring-[#8A7252] cursor-pointer font-sans transition"
                  >
                    {EVENT_PURPOSES.map((purpose) => (
                      <option key={purpose.value} value={purpose.value}>
                        {purpose.label}
                      </option>
                    ))}
                  </select>
                  <FieldError message={bookingErrors.eventPurpose} />
                </div>
              </div>

              <div>
                <label htmlFor="notes" className="block text-xs sm:text-sm font-bold text-[#111111] mb-2">
                  Catatan (opsional)
                </label>
                <input
                  id="notes"
                  type="text"
                  placeholder="Misal: fitting ukuran terlebih dahulu"
                  value={booking.notes}
                  onChange={updateBooking('notes')}
                  className="w-full text-sm sm:text-base px-4 py-3 rounded-[14px] border border-[#E8CDB5] bg-[#FCFAF7] text-[#111111] placeholder:text-[#77716B] outline-none focus:bg-white focus:border-[#8A7252] focus:ring-1 focus:ring-[#8A7252] font-sans transition"
                />
              </div>

              <div className="space-y-2.5 pt-1 text-xs sm:text-sm text-[#111111]">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={booking.agreeFitting}
                    onChange={updateBooking('agreeFitting')}
                    className="w-4 h-4 rounded border-stone-400 text-[#8A7252] focus:ring-[#8A7252]"
                  />
                  <span>Saya bersedia fitting jika diperlukan.</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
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
            <div className="bg-white p-6 rounded-[24px] border border-[#E8CDB5] space-y-5">
              <h2 className="font-serif text-xl font-bold text-[#24221F]">Ringkasan sewa</h2>

              <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#F5ECE1] border border-[#F0E1D2]">
                <img
                  src={photoUrlOf(k.photoUrl, k.code)}
                  alt={k.name}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="space-y-2.5 text-xs sm:text-sm text-[#605C58] border-t border-b border-[#F0E1D2] py-4">
                <div className="flex justify-between gap-3">
                  <span>Kebaya</span>
                  <strong className="text-[#111111] text-right">{k.name}</strong>
                </div>
                <div className="flex justify-between gap-3">
                  <span>Kode</span>
                  <strong className="text-[#111111] text-right">{k.code}</strong>
                </div>
                <div className="flex justify-between gap-3">
                  <span>Tanggal</span>
                  <strong className="text-[#111111] text-right">{formattedUseDate || '—'}</strong>
                </div>
                <div className="flex justify-between gap-3">
                  <span>Periode dicek</span>
                  <strong className="text-[#111111] text-right">{rentalPeriod || '—'}</strong>
                </div>
                <div className="flex justify-between gap-3">
                  <span>Perkiraan ukuran</span>
                  <strong className="text-[#111111] text-right">{k.size}</strong>
                </div>
              </div>

              <p className="text-xs text-[#77716B] leading-relaxed">
                Tersedia saat ini, belum terkunci sampai DP tercatat. Ketersediaan dicek ulang saat kirim. Jangan membayar sebelum diminta admin.
              </p>

              <button
                type="submit"
                disabled={saving}
                className="w-full btn-ag-primary py-3.5 rounded-[14px] text-xs sm:text-sm font-bold tracking-wide uppercase flex items-center justify-center disabled:opacity-60"
              >
                {saving ? 'MENGIRIM...' : 'KIRIM PENGAJUAN'}
              </button>
            </div>
          </div>
        </form>
      </div>
    );
  }

  // =========================================================================
  // 3. TAMPILAN: PENGAJUAN TERKIRIM (Sesuai Figcraft Customer · Pengajuan terkirim)
  // =========================================================================
  if (step === 'confirmation' && confirmation) {
    const bookingNumber = confirmation.id ? String(confirmation.id) : '261';
    const kebayaName = confirmation.kebaya?.name || selectedKebaya?.name;
    const kebayaCode = confirmation.kebaya?.code || selectedKebaya?.code;
    const kebayaSize = confirmation.estimatedSize || selectedKebaya?.size || 'M';

    return (
      <div className="py-4 sm:py-8">
        <div className="max-w-2xl mx-auto bg-white rounded-[24px] border border-[#E8CDB5] p-6 sm:p-10 space-y-6">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#7A6549] block">
              PENGAJUAN DITERIMA
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#24221F] leading-tight">
              Pengajuan berhasil dikirim
            </h1>
            <p className="text-sm text-[#605C58] leading-relaxed">
              Simpan nomor pengajuan Anda. Admin akan menghubungi melalui nomor WhatsApp yang diisi untuk konfirmasi ketersediaan, ukuran, biaya, dan jadwal.
            </p>
          </div>

          <div className="bg-[#F5EBDF] rounded-2xl p-5 sm:p-6 space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-[#605C58]">Nomor pengajuan</span>
              <strong className="text-[#24221F]">#{bookingNumber}</strong>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#605C58]">Kebaya</span>
              <strong className="text-[#24221F] text-right">{kebayaName}</strong>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#605C58]">Kode</span>
              <strong className="text-[#24221F]">{kebayaCode}</strong>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#605C58]">Ukuran</span>
              <strong className="text-[#24221F]">{kebayaSize}</strong>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#605C58]">Status</span>
              <strong className="text-[#24221F]">{confirmation.status || 'Menunggu konfirmasi'}</strong>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-[#77716B]">
            Belum ada pembayaran. Jadwal baru dikunci setelah DP tercatat oleh admin.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            <button
              type="button"
              onClick={() =>
                navigate('/cek-status', {
                  state: {
                    bookingNumber: `#${bookingNumber}`,
                    contact: booking.customerContact.trim(),
                  },
                })
              }
              className="btn-ag-primary py-3.5 px-6 rounded-[14px] text-xs sm:text-sm font-bold tracking-wide uppercase flex items-center justify-center"
            >
              CEK STATUS PENGAJUAN
            </button>
            <Link
              to="/panduan-sewa"
              className="py-3.5 px-6 rounded-[14px] border border-[#E8CDB5] bg-white hover:bg-[#FAF7F2] text-[#111111] text-xs sm:text-sm font-bold tracking-wide uppercase flex items-center justify-center transition"
            >
              PANDUAN SEWA
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. TAMPILAN: PENGAJUAN GAGAL · JADWAL TERKUNCI (Sesuai Figcraft 8:4279)
  // =========================================================================
  if (step === 'locked' && selectedKebaya) {
    const k = selectedKebaya;
    return (
      <div className="space-y-6 py-4 sm:py-6">
        <div className="space-y-2">
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#24221F]">
            Jadwal baru saja terkunci
          </h1>
          <p className="text-sm sm:text-base text-[#605C58]">
            Ketersediaan berubah saat pengajuan Anda dikirim.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
          {/* Box Kiri: Pesan Bentrok */}
          <div className="bg-[#FBEFEC] border border-[#EFD5BF] rounded-2xl p-6 sm:p-8 space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[#9A352B] block">
              PENGAJUAN BELUM DIKIRIM
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#24221F] leading-snug">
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
                  setStep('catalog');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="w-full btn-ag-primary py-3.5 rounded-[14px] text-xs sm:text-sm font-bold tracking-wide uppercase flex items-center justify-center"
              >
                UBAH TANGGAL &amp; CEK ULANG
              </button>
              <button
                type="button"
                onClick={() => {
                  setSubmitError('');
                  setStep('form');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="w-full py-3.5 rounded-[14px] border border-[#EFD5BF] bg-white hover:bg-[#FAF7F2] text-[#24221F] text-xs sm:text-sm font-bold tracking-wide uppercase flex items-center justify-center transition"
              >
                KEMBALI KE FORM
              </button>
            </div>
          </div>

          {/* Box Kanan: Ringkasan Pilihan */}
          <div className="bg-white border border-[#EFD5BF] rounded-2xl p-6 sm:p-8 space-y-4">
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#24221F]">
              Ringkasan pilihan
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-[#605C58]">Kebaya</span>
                <strong className="text-[#24221F] text-right">{k.name}</strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#605C58]">Kode</span>
                <strong className="text-[#24221F] text-right">
                  {k.code} · Ukuran {k.size}
                </strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#605C58]">Pemakaian</span>
                <strong className="text-[#24221F] text-right">{formattedUseDate || '—'}</strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#605C58]">Periode bentrok</span>
                <strong className="text-[#9A352B] text-right">{rentalPeriod || '—'}</strong>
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
  const availableNames = availableKebayas.map((item) => item.name).join(', ');
  const unavailableNames = unavailableKebayas.map((item) => item.name).join(', ');

  return (
    <div className="space-y-8 py-2 sm:py-4">
      <div className="space-y-1.5">
        <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#24221F] leading-tight">
          {hasChecked ? 'Hasil cek ketersediaan' : 'Kebaya untuk momen istimewamu'}
        </h1>
        <p className="text-xs sm:text-base text-[#605C58]">
          {hasChecked
            ? `Pakai ${formattedUseDate} · LD ${criteria.ld} · TB ${criteria.tb} · BB ${criteria.bb}. Rentang yang dicek: ${rentalPeriod}.`
            : 'Pilih koleksi, tentukan tanggal, dan ajukan sewa tanpa membuat akun.'}
        </p>
      </div>

      {/* Filter Tanggal & Ukuran Tubuh */}
      <form
        onSubmit={runAvailabilityCheck}
        className="bg-white p-5 sm:p-6 rounded-[24px] border border-[#E8CDB5] space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <TextField
            id="useDate"
            label="Tanggal pemakaian *"
            type="date"
            required
            min={minUseDate}
            value={criteria.useDate}
            onChange={updateCriteria('useDate')}
            error={fieldErrors.useDate}
          />
          <TextField
            id="ld"
            label="Lingkar dada (LD cm) *"
            type="number"
            required
            min="60"
            max="150"
            placeholder="90"
            value={criteria.ld}
            onChange={updateCriteria('ld')}
            error={fieldErrors.ld}
          />
          <TextField
            id="tb"
            label="Tinggi badan (TB cm) *"
            type="number"
            required
            min="130"
            max="200"
            placeholder="160"
            value={criteria.tb}
            onChange={updateCriteria('tb')}
            error={fieldErrors.tb}
          />
          <TextField
            id="bb"
            label="Berat badan (BB kg) *"
            type="number"
            required
            min="30"
            max="150"
            placeholder="52"
            value={criteria.bb}
            onChange={updateCriteria('bb')}
            error={fieldErrors.bb}
          />
        </div>

        <Alert message={requestError} />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#F0E1D2]">
          <p className="text-xs sm:text-sm text-[#77716B]">
            {hasChecked
              ? `${availableKebayas.length} koleksi tersedia. Biaya dan ketersediaan final dikonfirmasi admin.`
              : 'Isi tanggal dan ukuran tubuh untuk cek ketersediaan dari butik.'}
          </p>

          <button
            type="submit"
            disabled={checking}
            className="btn-ag-primary px-6 py-3 rounded-[14px] text-xs sm:text-sm font-bold tracking-wide uppercase inline-flex items-center justify-center gap-2 shrink-0"
          >
            <Search className="w-4 h-4" />
            <span>{checking ? 'MEMERIKSA...' : 'CEK KETERSEDIAAN'}</span>
          </button>
        </div>
      </form>

      {/* Banner Ringkasan Hasil Cek Ketersediaan (Sesuai Figcraft 8:4042 & 8:4175) */}
      {hasChecked && (
        availableKebayas.length > 0 ? (
          <div className="bg-[#F3F7EF] border border-[#B7D1AC] rounded-[24px] p-5 sm:p-6 space-y-3.5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="bg-[#2F6B3A] text-white text-[11px] font-bold tracking-wider uppercase px-3.5 py-1 rounded-full">
                TERSEDIA
              </span>
              <h2 className="font-serif text-lg sm:text-xl font-bold text-[#24221F]">
                {availableNames} tersedia untuk {formattedUseDate}
              </h2>
            </div>

            <p className="text-xs sm:text-sm text-[#605C58] leading-relaxed">
              Rentang yang dicek: {rentalPeriod} (ambil sampai kembali + jeda laundry).
              {unavailableKebayas.length > 0 ? ` ${unavailableNames} tidak tersedia pada rentang ini.` : ''}
            </p>

            <div className="bg-[#FFF7E6] border border-[#ECD29A] rounded-[14px] p-3.5 sm:p-4 flex items-start gap-2.5 text-xs sm:text-sm text-[#5A4512]">
              <Info className="w-4 h-4 text-[#8A6A1F] shrink-0 mt-0.5" />
              <span>
                Tersedia saat ini, belum terkunci sampai DP tercatat. Pelanggan lain masih bisa mengajukan kebaya dan tanggal yang sama sebelum DP masuk.
              </span>
            </div>
          </div>
        ) : (
          <div className="bg-[#FBEFEC] border border-[#EFD5BF] rounded-[24px] p-5 sm:p-6 space-y-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-[#9A352B] block">
              TIDAK TERSEDIA
            </span>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#24221F]">
              Tidak tersedia di tanggal ini
            </h2>
            <p className="text-xs sm:text-sm text-[#605C58] leading-relaxed">
              Periode {rentalPeriod} sudah terkunci. Pengajuan tidak dapat dilanjutkan untuk pemakaian {formattedUseDate}.
            </p>
            <p className="text-xs text-[#605C58]">
              Pengecekan memakai seluruh periode ambil sampai kembali + jeda laundry, bukan hanya tanggal pemakaian.
            </p>
          </div>
        )
      )}

      {/* Grid Koleksi Kebaya */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {kebayaList.map((k) => {
          const itemAvailable = !hasChecked || k.isAvailable !== false;
          return (
            <div
              key={k.id}
              className="bg-white rounded-[24px] border border-[#E8CDB5] overflow-hidden flex flex-col"
            >
              <div className="h-64 sm:h-80 bg-[#F5ECE1] overflow-hidden relative">
                <img
                  src={photoUrlOf(k.photoUrl, k.code)}
                  alt={k.name}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-5 sm:p-6 flex flex-col flex-1 gap-3">
                <div>
                  <h2 className="font-serif font-bold text-xl text-[#24221F] leading-snug">
                    {k.name}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#77716B] mt-0.5">
                    {k.code} · Ukuran {k.size}
                  </p>
                </div>

                {!hasChecked ? (
                  <p className="text-xs sm:text-sm font-bold text-[#8A7252]">
                    Pilih tanggal untuk cek ketersediaan
                  </p>
                ) : itemAvailable ? (
                  <div className="bg-[#F3F7EF] rounded-[14px] px-4 py-2.5 text-xs sm:text-sm text-[#2F6B3A]">
                    TERSEDIA · {formattedUseDate}
                  </div>
                ) : (
                  <div className="bg-[#FBEFEC] rounded-[14px] px-4 py-2.5 text-xs sm:text-sm text-[#9A352B]">
                    TIDAK TERSEDIA · {formattedUseDate}
                  </div>
                )}

                <div className="pt-1 mt-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedKebaya(k);
                      setStep('detail');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="w-full py-3 rounded-[14px] border border-[#E8CDB5] hover:border-[#8A7252] bg-white hover:bg-[#FAF7F2] text-[#111111] text-xs sm:text-sm font-bold flex items-center justify-center transition"
                  >
                    Lihat detail
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
