import React, { useState } from 'react';
import {
  Search,
  Check,
  ArrowRight,
  ChevronLeft,
  Calendar,
  AlertCircle,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { apiClient, API_BASE_URL } from '../../services/api';

const EVENT_PURPOSES = [
  { value: 'wisuda', label: 'Wisuda' },
  { value: 'kartini', label: 'Kartini' },
  { value: 'pernikahan', label: 'Pernikahan' },
  { value: 'lamaran', label: 'Lamaran' },
  { value: 'lainnya', label: 'Lainnya' },
];

const EMPTY_CRITERIA = { useDate: '', ld: '', tb: '', bb: '' };
const EMPTY_BOOKING = { customerName: '', customerContact: '', eventPurpose: 'wisuda' };

const jakartaDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const getJakartaTomorrow = () => {
  const parts = jakartaDateFormatter.formatToParts(new Date());
  const part = (type) => parts.find((item) => item.type === type).value;
  const tomorrow = new Date(
    Date.UTC(Number(part('year')), Number(part('month')) - 1, Number(part('day')) + 1)
  );
  return tomorrow.toISOString().slice(0, 10);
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

const sizeMatchLabel = (sizeMatch) =>
  sizeMatch === true
    ? 'Sesuai perkiraan'
    : sizeMatch === false
      ? 'Ukuran berbeda'
      : 'Perlu fitting';

const sizeMatchStyle = (sizeMatch) =>
  sizeMatch === true
    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
    : sizeMatch === false
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : 'bg-silk-50 text-silk-700 border-silk-300';

const photoUrlOf = (photoUrl) =>
  photoUrl ? `${API_BASE_URL.replace(/\/+$/, '')}${photoUrl}` : '';

const rentalLabels = {
  start: 'Mulai',
  end: 'Selesai',
};

const formatRentalPeriod = (rentalPeriod) => {
  if (!rentalPeriod) return '—';
  if (typeof rentalPeriod === 'string') return rentalPeriod;
  return Object.entries(rentalPeriod)
    .map(([key, value]) => `${rentalLabels[key] || key}: ${value}`)
    .join(' · ');
};

const FieldError = ({ message }) =>
  message ? (
    <p role="alert" className="mt-1 text-[11px] text-silk-700">
      {message}
    </p>
  ) : null;

const TextField = ({ id, label, hint, error, ...input }) => (
  <div>
    <label htmlFor={id} className="block text-xs font-semibold text-charcoal-800 mb-1.5">
      {label}
    </label>
    <input
      id={id}
      {...input}
      className="w-full text-sm px-4 py-3 rounded-xl border border-silk-300 bg-silk-50/50 outline-none focus:bg-white focus:ring-1 focus:ring-silk-500"
    />
    {hint && !error ? <p className="text-[11px] text-stone-400 mt-1">{hint}</p> : null}
    <FieldError message={error} />
  </div>
);

const Alert = ({ message }) =>
  message ? (
    <div
      role="alert"
      className="bg-silk-50 border border-silk-300 rounded-2xl p-4 text-sm text-silk-700 flex items-start gap-2"
    >
      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
      <span>{message}</span>
    </div>
  ) : null;

const InfoRow = ({ label, value, mono = false }) => (
  <div className="flex justify-between gap-4 text-stone-600">
    <span>{label}</span>
    <strong className={`text-charcoal-900 text-right ${mono ? 'font-mono' : ''}`}>
      {value ?? '—'}
    </strong>
  </div>
);

export default function CatalogPage() {
  const minUseDate = getJakartaTomorrow();
  const [step, setStep] = useState('event');
  const [criteria, setCriteria] = useState({ ...EMPTY_CRITERIA });
  const [availability, setAvailability] = useState(null);
  const [checking, setChecking] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [selectedKebaya, setSelectedKebaya] = useState(null);
  const [booking, setBooking] = useState({ ...EMPTY_BOOKING });
  const [bookingErrors, setBookingErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  const updateCriteria = (key) => (event) =>
    setCriteria((current) => ({ ...current, [key]: event.target.value }));

  const updateBooking = (key) => (event) =>
    setBooking((current) => ({ ...current, [key]: event.target.value }));

  const runAvailabilityCheck = async () => {
    setFieldErrors({});
    setRequestError('');
    setAvailability(null);
    setChecking(true);
    setStep('catalog');
    try {
      const envelope = await apiClient.get('/kebaya/available', {
        params: {
          useDate: criteria.useDate,
          ld: Number(criteria.ld),
          tb: Number(criteria.tb),
          bb: Number(criteria.bb),
        },
      });
      setAvailability(envelope.data);
    } catch (error) {
      const envelope = toEnvelope(error);
      if (envelope.code === 'VALIDATION_ERROR' && Array.isArray(envelope.errors)) {
        setFieldErrors(mapFieldErrors(envelope.errors));
        setStep('event');
      }
      setRequestError(envelope.message || 'Gagal memeriksa ketersediaan kebaya.');
    } finally {
      setChecking(false);
    }
  };

  const handleSubmitBooking = async (event) => {
    event.preventDefault();
    setBookingErrors({});
    setSubmitError('');
    setSaving(true);
    try {
      const envelope = await apiClient.post('/bookings', {
        customerName: booking.customerName,
        customerContact: booking.customerContact,
        useDate: criteria.useDate,
        eventPurpose: booking.eventPurpose,
        ld: Number(criteria.ld),
        tb: Number(criteria.tb),
        bb: Number(criteria.bb),
        kebayaId: selectedKebaya.id,
      });
      setConfirmation(envelope.data);
      setStep('success');
    } catch (error) {
      const envelope = toEnvelope(error);
      if (envelope.code === 'VALIDATION_ERROR' && Array.isArray(envelope.errors)) {
        setBookingErrors(mapFieldErrors(envelope.errors));
      } else if (envelope.code === 'KEBAYA_NOT_AVAILABLE') {
        setSubmitError(envelope.message || 'Kebaya ini sudah tidak tersedia.');
        setSelectedKebaya(null);
        setStep('catalog');
      } else {
        setSubmitError(envelope.message || 'Gagal mengirim pengajuan sewa.');
      }
    } finally {
      setSaving(false);
    }
  };

  const resetFlow = () => {
    setStep('event');
    setCriteria({ ...EMPTY_CRITERIA });
    setAvailability(null);
    setChecking(false);
    setRequestError('');
    setFieldErrors({});
    setSelectedKebaya(null);
    setBooking({ ...EMPTY_BOOKING });
    setBookingErrors({});
    setSubmitError('');
    setSaving(false);
    setConfirmation(null);
  };

  const backToCriteria = () => {
    setRequestError('');
    setFieldErrors({});
    setStep('event');
  };

  const backToCatalog = () => {
    setSubmitError('');
    setBookingErrors({});
    setSelectedKebaya(null);
    setStep('catalog');
  };

  if (step === 'event') {
    return (
      <div className="space-y-6 py-2">
        <div className="space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-widest text-silk-700">
            Langkah 1 dari 4
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-charcoal-900">
            Cari Kebaya
          </h1>
          <p className="text-sm text-stone-500">
            Isi tanggal acara dan ukuran tubuh untuk melihat kebaya yang tersedia.
          </p>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            runAvailabilityCheck();
          }}
          className="bg-white p-5 sm:p-6 rounded-3xl border border-silk-300 shadow-sm space-y-5"
        >
          <div className="flex items-center gap-3 border-b border-silk-200 pb-3">
            <Calendar className="w-4 h-4 text-silk-700 shrink-0" />
            <h2 className="font-display text-base font-semibold text-charcoal-900">
              Detail Acara & Ukuran
            </h2>
          </div>

          <Alert message={requestError} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextField
              id="useDate"
              label="Tanggal Pemakaian *"
              type="date"
              required
              min={minUseDate}
              value={criteria.useDate}
              onChange={updateCriteria('useDate')}
              error={fieldErrors.useDate}
              hint="Pilih hari H acara, minimal besok waktu Jakarta."
            />
            <TextField
              id="ld"
              label="Lingkar Dada (LD) *"
              type="number"
              required
              min="60"
              max="150"
              placeholder="Contoh: 92"
              value={criteria.ld}
              onChange={updateCriteria('ld')}
              error={fieldErrors.ld}
            />
            <TextField
              id="tb"
              label="Tinggi Badan (TB) *"
              type="number"
              required
              min="130"
              max="200"
              placeholder="Contoh: 162"
              value={criteria.tb}
              onChange={updateCriteria('tb')}
              error={fieldErrors.tb}
            />
            <TextField
              id="bb"
              label="Berat Badan (BB) *"
              type="number"
              required
              min="30"
              max="150"
              placeholder="Contoh: 55"
              value={criteria.bb}
              onChange={updateCriteria('bb')}
              error={fieldErrors.bb}
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={checking}
              className="btn-ag-primary px-5 py-3 rounded-xl text-xs font-bold tracking-wider uppercase inline-flex items-center gap-2 disabled:opacity-60"
            >
              <Search className="w-3.5 h-3.5" />
              Cek ketersediaan
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (step === 'catalog') {
    const kebayaList = Array.isArray(availability?.kebaya) ? availability.kebaya : [];

    return (
      <div className="space-y-6 py-2">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="space-y-1">
            <button
              type="button"
              onClick={backToCriteria}
              className="text-xs text-stone-500 hover:text-charcoal-900 transition flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Ubah kriteria
            </button>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-charcoal-900">
              Kebaya Tersedia
            </h1>
            <p className="text-xs text-stone-500">
              Periode sewa: {formatRentalPeriod(availability?.rentalPeriod)}
            </p>
          </div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-silk-700">
            Langkah 2 dari 4
          </span>
        </div>

        {availability?.sizeEstimate?.message ? (
          <div className="bg-silk-50 border border-silk-200 rounded-2xl p-4 text-sm text-stone-700 flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-silk-700 mt-0.5 shrink-0" />
            <span>{availability.sizeEstimate.message}</span>
          </div>
        ) : null}

        <Alert message={submitError} />

        {checking ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((key) => (
              <div
                key={key}
                className="bg-white rounded-3xl border border-silk-300 overflow-hidden animate-pulse"
              >
                <div className="h-72 bg-silk-100" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-24 bg-silk-100 rounded" />
                  <div className="h-5 w-3/4 bg-silk-100 rounded" />
                  <div className="h-9 w-full bg-silk-100 rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        ) : requestError ? (
          <div className="bg-white rounded-3xl border border-silk-300 p-10 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-silk-700 mx-auto" />
            <p className="text-sm text-charcoal-900">{requestError}</p>
            <button
              type="button"
              onClick={runAvailabilityCheck}
              className="btn-ag-primary px-5 py-2.5 rounded-xl text-xs font-bold tracking-wider uppercase inline-flex items-center gap-2"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Coba lagi
            </button>
          </div>
        ) : kebayaList.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-silk-300 p-10 text-center space-y-3">
            <p className="font-display text-lg font-bold text-charcoal-900">
              Tidak ada kebaya tersedia untuk tanggal ini
            </p>
            <p className="text-xs text-stone-500">
              Coba ubah tanggal acara atau ukuran tubuh Anda.
            </p>
            <button
              type="button"
              onClick={backToCriteria}
              className="text-xs font-semibold text-silk-700 hover:text-charcoal-900 transition"
            >
              Ubah kriteria pencarian
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {kebayaList.map((k) => (
              <article
                key={k.id}
                className="bg-white rounded-3xl border border-silk-300 overflow-hidden shadow-sm flex flex-col"
              >
                <div className="relative h-72 bg-silk-100 overflow-hidden">
                  {k.photoUrl ? (
                    <img
                      src={photoUrlOf(k.photoUrl)}
                      alt={k.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-stone-400">
                      Foto belum tersedia
                    </div>
                  )}
                  <span
                    className={`absolute top-3 left-3 text-[10px] font-bold px-2.5 py-1 rounded-full border ${sizeMatchStyle(
                      k.sizeMatch
                    )}`}
                  >
                    {sizeMatchLabel(k.sizeMatch)}
                  </span>
                  <span className="absolute top-3 right-3 text-[10px] font-bold px-2.5 py-1 rounded-md bg-white text-charcoal-900 border border-silk-300">
                    Size {k.size}
                  </span>
                </div>
                <div className="p-5 flex flex-col flex-1 gap-3">
                  <div>
                    <div className="text-[11px] font-semibold text-stone-500 mb-0.5">
                      {k.code} · {k.category}
                    </div>
                    <h2 className="font-display font-bold text-xl text-charcoal-900 leading-snug">
                      {k.name}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedKebaya(k);
                      setSubmitError('');
                      setStep('review');
                    }}
                    className="mt-auto text-xs font-semibold text-silk-700 hover:text-charcoal-900 flex items-center gap-1 transition"
                  >
                    Pilih kebaya
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (step === 'review' && selectedKebaya) {
    return (
      <div className="space-y-6 py-2">
        <div className="space-y-1">
          <button
            type="button"
            onClick={backToCatalog}
            className="text-xs text-stone-500 hover:text-charcoal-900 transition flex items-center gap-1"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Katalog
          </button>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-charcoal-900">
            Konfirmasi Sewa
          </h1>
          <p className="text-xs text-stone-500">
            Periksa busana pilihan Anda dan lengkapi data pemesan.
          </p>
        </div>

        <form
          onSubmit={handleSubmitBooking}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          <div className="lg:col-span-7 space-y-5">
            <section className="bg-white rounded-3xl border border-silk-300 p-6 space-y-4 shadow-sm">
              <div className="flex items-center gap-3 border-b border-silk-200 pb-3">
                <span className="w-7 h-7 rounded-full bg-silk-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <h2 className="font-display text-base font-semibold text-charcoal-900">
                  Data Pemesan
                </h2>
              </div>

              <TextField
                id="customerName"
                label="Nama Lengkap *"
                type="text"
                required
                placeholder="Contoh: Siti Rahmawati"
                value={booking.customerName}
                onChange={updateBooking('customerName')}
                error={bookingErrors.customerName}
              />
              <TextField
                id="customerContact"
                label="WhatsApp atau Instagram (opsional)"
                type="text"
                maxLength={50}
                placeholder="Nomor WhatsApp atau Instagram"
                value={booking.customerContact}
                onChange={updateBooking('customerContact')}
                error={bookingErrors.customerContact}
              />
              <div>
                <label
                  htmlFor="eventPurpose"
                  className="block text-xs font-semibold text-charcoal-800 mb-1.5"
                >
                  Keperluan Acara *
                </label>
                <select
                  id="eventPurpose"
                  required
                  value={booking.eventPurpose}
                  onChange={updateBooking('eventPurpose')}
                  className="w-full text-sm px-4 py-3 rounded-xl border border-silk-300 bg-silk-50/50 outline-none focus:bg-white focus:ring-1 focus:ring-silk-500 cursor-pointer"
                >
                  {EVENT_PURPOSES.map((purpose) => (
                    <option key={purpose.value} value={purpose.value}>
                      {purpose.label}
                    </option>
                  ))}
                </select>
                <FieldError message={bookingErrors.eventPurpose} />
              </div>
            </section>

            <Alert message={submitError} />
          </div>

          <div className="lg:col-span-5 space-y-4">
            <section className="bg-white rounded-3xl border border-silk-300 p-6 space-y-4 shadow-sm">
              <h2 className="font-display text-sm font-semibold text-charcoal-900 uppercase tracking-wider border-b border-silk-200 pb-2">
                Ringkasan
              </h2>
              <div className="flex items-center gap-3.5">
                {selectedKebaya.photoUrl ? (
                  <img
                    src={photoUrlOf(selectedKebaya.photoUrl)}
                    alt={selectedKebaya.name}
                    className="w-16 h-20 object-cover rounded-xl border border-silk-300 shrink-0"
                  />
                ) : null}
                <div className="min-w-0">
                  <div className="text-[11px] text-stone-500 font-semibold">
                    {selectedKebaya.code} · {selectedKebaya.category}
                  </div>
                  <h3 className="font-display font-bold text-base text-charcoal-900 leading-tight">
                    {selectedKebaya.name}
                  </h3>
                  <div className="mt-1 text-xs text-silk-700 font-semibold">
                    Ukuran {selectedKebaya.size}
                  </div>
                </div>
              </div>
              <div className="space-y-2 text-xs text-stone-600 border-t border-silk-200 pt-3">
                <InfoRow label="Tanggal acara" value={criteria.useDate} />
                <InfoRow
                  label="LD / TB / BB"
                  value={`${criteria.ld} cm / ${criteria.tb} cm / ${criteria.bb} kg`}
                />
              </div>
            </section>

            <button
              type="submit"
              disabled={saving}
              className="w-full btn-ag-primary py-4 rounded-2xl text-sm font-bold tracking-wider uppercase flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {saving ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Mengirim...
                </>
              ) : (
                <>
                  Kirim Pengajuan <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (step === 'success' && confirmation) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center py-10">
        <div className="max-w-md w-full text-center space-y-6 ">
          <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto border-2 border-emerald-300 shadow-sm">
            <Check className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <div className="text-[11px] tracking-widest uppercase font-bold text-emerald-700">
              Pemesanan berhasil
            </div>
            <h1 className="font-display text-3xl font-bold text-charcoal-900">
              Terima kasih!
            </h1>
          </div>

          <div className="bg-silk-50 rounded-2xl border border-silk-200 p-5 text-left space-y-2 text-sm">
            <InfoRow label="ID Pemesanan" value={confirmation.id} mono />
            <InfoRow label="Status" value={confirmation.status} />
            <InfoRow
              label="Periode sewa"
              value={formatRentalPeriod(confirmation.rentalPeriod)}
            />
            <InfoRow label="Kebaya" value={confirmation.kebaya?.name} />
            <InfoRow
              label="Estimasi ukuran"
              value={confirmation.estimatedSize || 'Perlu fitting'}
            />
          </div>

          <button
            type="button"
            onClick={resetFlow}
            className="w-full btn-ag-primary py-3 rounded-xl text-sm font-bold tracking-wider uppercase"
          >
            Buat pemesanan lagi
          </button>
        </div>
      </div>
    );
  }

  return null;
}
