import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ClipboardList,
  User,
} from 'lucide-react';
import Footer from '../../components/Footer';
import apiClient from '../../services/api';

const STATUS_BADGE = {
  pending: { label: 'Menunggu', className: 'bg-[#EEE7DC] text-[#6E5946]' },
  dp_paid: { label: 'DP tercatat', className: 'bg-[#DCEAE2] text-[#2F684E]' },
  paid_off: { label: 'Lunas', className: 'bg-emerald-100 text-emerald-800' },
  handed_over: { label: 'Diserahkan', className: 'bg-sky-100 text-sky-800' },
  returned: { label: 'Dikembalikan', className: 'bg-stone-200 text-stone-700' },
  rejected: { label: 'Ditolak', className: 'bg-rose-100 text-rose-700' },
  cancelled: { label: 'Dibatalkan', className: 'bg-stone-100 text-stone-500' },
};

const EVENT_LABELS = {
  wisuda: 'Wisuda',
  kartini: 'Kartini',
  pernikahan: 'Pernikahan',
  lamaran: 'Lamaran',
  lainnya: 'Lainnya',
};

const STEPPER_STAGES = [
  { key: 'pending', label: 'Menunggu' },
  { key: 'dp_paid', label: 'DP tercatat' },
  { key: 'paid_off', label: 'Lunas' },
  { key: 'handed_over', label: 'Diserahkan' },
  { key: 'returned', label: 'Dikembalikan' },
];

const shortDateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
});

const dayMonthFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  timeZone: 'Asia/Jakarta',
});

function parseDateValue(value) {
  if (!value) return null;
  const dateObj =
    typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? new Date(`${value}T12:00:00+07:00`)
      : new Date(value);
  return Number.isNaN(dateObj.getTime()) ? null : dateObj;
}

function formatDisplayDate(value) {
  if (!value) return '-';
  const dateObj = parseDateValue(value);
  return dateObj ? shortDateFormatter.format(dateObj) : String(value);
}

function formatPeriodRange(rentalPeriod) {
  if (!rentalPeriod?.start || !rentalPeriod?.end) return '-';
  const startDate = parseDateValue(rentalPeriod.start);
  const endDate = parseDateValue(rentalPeriod.end);
  if (!startDate || !endDate) {
    return `${rentalPeriod.start}–${rentalPeriod.end}`;
  }
  const startParts = dayMonthFormatter.format(startDate);
  const endParts = shortDateFormatter.format(endDate);
  const sameMonthYear =
    startDate.getUTCFullYear() === endDate.getUTCFullYear() &&
    startDate.getUTCMonth() === endDate.getUTCMonth();

  if (sameMonthYear) {
    return `${startDate.getDate()}–${endParts}`;
  }
  return `${startParts}–${endParts}`;
}

function formatEventLabel(purpose) {
  if (!purpose) return '-';
  return EVENT_LABELS[purpose] || purpose.charAt(0).toUpperCase() + purpose.slice(1);
}

function formatCurrency(amount) {
  if (amount == null) return '-';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function toJakartaIso(dateInput) {
  if (!dateInput) return undefined;
  return `${dateInput}T12:00:00+07:00`;
}

function isOverlappingPeriod(a, b) {
  if (!a?.start || !a?.end || !b?.start || !b?.end) return false;
  return a.start <= b.end && b.start <= a.end;
}

function getStageSubtitle(
  booking,
  dpConflict,
  showFittingForm,
  hasPreflightConflict = false
) {
  if (!booking) return '';
  if (booking.status === 'pending') {
    if (dpConflict) return 'Menunggu · Catat DP gagal';
    if (hasPreflightConflict) return 'Menunggu · Sudah terkonfirmasi DP lain';
    return showFittingForm
      ? 'Menunggu · Fitting opsional'
      : 'Menunggu · Catat uang muka';
  }
  if (booking.status === 'dp_paid') {
    return showFittingForm ? 'DP tercatat · Ubah fitting' : 'DP tercatat · Pelunasan';
  }
  if (booking.status === 'paid_off') return 'Lunas · Penyerahan';
  if (booking.status === 'handed_over') return 'Diserahkan · Pengembalian';
  if (booking.status === 'returned') return 'Pengajuan Selesai';
  if (booking.status === 'rejected') return 'Pengajuan ditolak';
  if (booking.status === 'cancelled') return 'Pengajuan dibatalkan';
  return '';
}

function getStepperIndex(
  booking,
  dpConflict,
  showFittingForm,
  hasPreflightConflict = false
) {
  if (!booking) return 0;
  if (booking.status === 'pending') {
    if (dpConflict || showFittingForm || hasPreflightConflict) return 0;
    return 1;
  }
  if (booking.status === 'dp_paid') return 2;
  if (booking.status === 'paid_off') return 3;
  if (booking.status === 'handed_over') return 4;
  if (booking.status === 'returned') return 5;
  return 0;
}

function DetailHeader({ onBack }) {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-silk-300 px-5 sm:px-8 py-3.5">
      <div className="max-w-[1220px] mx-auto flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          aria-label="Kembali ke daftar pengajuan"
          className="w-10 h-10 rounded-xl flex items-center justify-center text-[#6E5946] hover:bg-[#F5EFE6] transition cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" strokeWidth={1.8} />
        </button>

        <h1 className="font-serif text-[26px] sm:text-[28px] font-normal text-[#23201D] tracking-[-0.01em]">
          Detail pengajuan
        </h1>

        <div className="w-10 h-10" aria-hidden="true" />
      </div>
    </header>
  );
}

function BookingSummaryCard({ booking, canEditFitting = false, onEditFitting }) {
  const fittingText =
    booking.needsFitting === true
      ? 'Perlu fitting'
      : booking.needsFitting === false
        ? 'Tidak perlu'
        : 'Belum diisi';

  const dpText =
    booking.dpAmount != null
      ? booking.dpPaidAt
        ? `${formatCurrency(booking.dpAmount)} · ${formatDisplayDate(booking.dpPaidAt)}`
        : formatCurrency(booking.dpAmount)
      : '-';

  return (
    <div className="bg-[#FFFEFC] rounded-2xl border border-[#E6DFD3] shadow-[0_4px_14px_rgba(35,32,29,0.06)] p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-serif text-[20px] font-normal text-[#23201D]">
          Ringkasan Pengajuan
        </h3>
        <span className="w-8 h-8 rounded-xl bg-[#EEE7DC] text-[#6E5946] flex items-center justify-center shrink-0">
          <ClipboardList className="w-4 h-4" strokeWidth={1.8} />
        </span>
      </div>
      <div className="my-3.5 border-t border-[#EAE3D7]" />

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-4 text-[12.5px]">
        <div>
          <p className="text-[11px] text-[#7A7065]">Diajukan</p>
          <p className="font-semibold text-[#23201D] mt-0.5">
            {formatDisplayDate(booking.createdAt)}
          </p>
        </div>

        <div>
          <div className="flex items-center gap-2">
            <p className="text-[11px] text-[#7A7065]">Fitting</p>
            {canEditFitting && (
              <button
                type="button"
                onClick={onEditFitting}
                className="text-[11px] font-medium text-[#8A7252] hover:text-[#23201D] underline underline-offset-2 cursor-pointer"
              >
                Ubah
              </button>
            )}
          </div>
          <p className="font-semibold text-[#23201D] mt-0.5">{fittingText}</p>
        </div>

        <div>
          <p className="text-[11px] text-[#7A7065]">DP</p>
          <p className="font-semibold text-[#23201D] mt-0.5">{dpText}</p>
        </div>

        <div>
          <p className="text-[11px] text-[#7A7065]">Pelunasan</p>
          <p className="font-semibold text-[#23201D] mt-0.5">
            {booking.paidOffAt ? formatDisplayDate(booking.paidOffAt) : '-'}
          </p>
        </div>

        <div>
          <p className="text-[11px] text-[#7A7065]">Penyerahan</p>
          <p className="font-semibold text-[#23201D] mt-0.5">
            {booking.handedOverAt ? formatDisplayDate(booking.handedOverAt) : '-'}
          </p>
        </div>

        <div>
          <p className="text-[11px] text-[#7A7065]">Pengembalian</p>
          <p className="font-semibold text-[#23201D] mt-0.5">
            {booking.returnedAt ? formatDisplayDate(booking.returnedAt) : '-'}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function DetailPengajuanPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Form states
  const [fittingChoice, setFittingChoice] = useState(null);
  const [fittingNote, setFittingNote] = useState('');
  const [dpAmount, setDpAmount] = useState('');
  const [dpDate, setDpDate] = useState('');
  const [rejectNote, setRejectNote] = useState('');
  const [paidOffDate, setPaidOffDate] = useState('');
  const [cancelNote, setCancelNote] = useState('');
  const [handoverDate, setHandoverDate] = useState('');
  const [returnDate, setReturnDate] = useState('');

  const [actionError, setActionError] = useState('');
  const [dpConflict, setDpConflict] = useState(null);
  const [preflightConflicts, setPreflightConflicts] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [editingFitting, setEditingFitting] = useState(false);
  const [skipFittingStep, setSkipFittingStep] = useState(false);

  const syncFormDefaults = useCallback((data) => {
    setFittingChoice(
      data?.needsFitting === true
        ? true
        : data?.needsFitting === false
          ? false
          : null
    );
    setFittingNote(data?.adminNote || '');
    setRejectNote('');
    setCancelNote('');
    setDpAmount('');
    setDpDate('');
    setPaidOffDate('');
    setHandoverDate('');
    setReturnDate('');
    setActionError('');
    setDpConflict(null);
    setEditingFitting(false);
    setSkipFittingStep(false);
    if (data?.status !== 'pending') {
      setPreflightConflicts([]);
    }
  }, []);

  const loadBooking = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    setPreflightConflicts([]);
    try {
      const res = await apiClient.get(`/admin/bookings/${id}`);
      const data = res?.data ?? null;
      let conflicts = [];
      if (
        data?.status === 'pending' &&
        data?.kebaya?.id &&
        data?.rentalPeriod?.start &&
        data?.rentalPeriod?.end
      ) {
        try {
          const blockingRes = await apiClient.get('/admin/bookings', {
            params: {
              kebayaId: data.kebaya.id,
              status: 'dp_paid,paid_off,handed_over,returned',
              limit: 100,
            },
          });
          conflicts = (blockingRes?.data?.bookings ?? []).filter(
            (other) =>
              other.id !== data.id &&
              isOverlappingPeriod(other.rentalPeriod, data.rentalPeriod)
          );
        } catch {
          conflicts = [];
        }
      }
      setBooking(data);
      setPreflightConflicts(conflicts);
      if (data) syncFormDefaults(data);
    } catch (err) {
      setLoadError(err?.message || 'Gagal memuat detail pengajuan.');
    } finally {
      setLoading(false);
    }
  }, [id, syncFormDefaults]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  useEffect(() => {
    setActionError('');
  }, [editingFitting, skipFittingStep]);

  const handleSaveFitting = async (e) => {
    e.preventDefault();
    setActionError('');
    if (fittingChoice === null) {
      setActionError(
        editingFitting
          ? 'Pilih Perlu Fitting atau Tidak perlu terlebih dahulu.'
          : 'Pilih Perlu Fitting atau Tidak perlu terlebih dahulu, atau klik Lewati.'
      );
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiClient.patch(`/admin/bookings/${id}/fitting`, {
        needsFitting: fittingChoice,
        adminNote: fittingNote.trim(),
      });
      if (res?.data) {
        setBooking(res.data);
        syncFormDefaults(res.data);
      }
    } catch (err) {
      setActionError(err?.message || 'Gagal menyimpan keputusan fitting.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusAction = async (payload) => {
    setActionError('');
    setDpConflict(null);
    setSubmitting(true);
    try {
      const res = await apiClient.patch(`/admin/bookings/${id}/status`, payload);
      if (res?.data) {
        setBooking(res.data);
        syncFormDefaults(res.data);
      }
    } catch (err) {
      if (err?.code === 'KEBAYA_NOT_AVAILABLE') {
        setDpConflict({
          message: err.message,
          conflictWith: err?.data?.conflictWith ?? [],
        });
      } else {
        setActionError(err?.message || 'Gagal memperbarui status pengajuan.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecordDp = (e) => {
    e.preventDefault();
    const numericAmount = Number(dpAmount);
    if (!numericAmount || numericAmount <= 0) {
      setActionError('Masukkan nominal DP.');
      return;
    }
    const payload = { status: 'dp_paid', dpAmount: numericAmount };
    if (dpDate) payload.paidAt = toJakartaIso(dpDate);
    handleStatusAction(payload);
  };

  const handleReject = () => {
    if (
      !window.confirm(
        `Apakah Anda yakin ingin menolak pengajuan #${booking?.id ?? id}? Tindakan ini tidak dapat dibatalkan.`
      )
    ) {
      return;
    }
    const payload = { status: 'rejected' };
    if (rejectNote.trim()) payload.adminNote = rejectNote.trim();
    handleStatusAction(payload);
  };

  const handlePaidOff = (e) => {
    e.preventDefault();
    const payload = { status: 'paid_off' };
    if (paidOffDate) payload.paidAt = toJakartaIso(paidOffDate);
    handleStatusAction(payload);
  };

  const handleCancel = () => {
    if (
      !window.confirm(
        `Apakah Anda yakin ingin membatalkan pengajuan #${booking?.id ?? id}? Periode sewa akan dilepas dan tindakan ini tidak dapat dibatalkan.`
      )
    ) {
      return;
    }
    const payload = { status: 'cancelled' };
    if (cancelNote.trim()) payload.adminNote = cancelNote.trim();
    handleStatusAction(payload);
  };

  const handleHandover = (e) => {
    e.preventDefault();
    const payload = { status: 'handed_over' };
    if (handoverDate) payload.at = toJakartaIso(handoverDate);
    handleStatusAction(payload);
  };

  const handleReturn = (e) => {
    e.preventDefault();
    const payload = { status: 'returned' };
    if (returnDate) payload.at = toJakartaIso(returnDate);
    handleStatusAction(payload);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F7F3ED] text-[#23201D]">
        <DetailHeader onBack={() => navigate('/admin/bookings')} />
        <main className="flex-1 w-full max-w-[1220px] mx-auto px-5 sm:px-8 pt-6 pb-28 md:pb-12 space-y-5 animate-pulse">
          <div className="h-28 rounded-2xl bg-[#FFFEFC] border border-[#E6DFD3]" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="space-y-4">
              <div className="h-44 rounded-2xl bg-[#FFFEFC] border border-[#E6DFD3]" />
              <div className="h-44 rounded-2xl bg-[#FFFEFC] border border-[#E6DFD3]" />
            </div>
            <div className="h-64 rounded-2xl bg-[#FFFEFC] border border-[#E6DFD3]" />
          </div>
        </main>
        <div className="fixed bottom-0 inset-x-0 z-30 bg-[#F7F3ED] md:static md:bg-transparent mt-auto">
          <Footer />
        </div>
      </div>
    );
  }

  if (loadError || !booking) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F7F3ED] text-[#23201D]">
        <DetailHeader onBack={() => navigate('/admin/bookings')} />
        <main className="flex-1 w-full max-w-[1220px] mx-auto px-5 sm:px-8 pt-6 pb-28 md:pb-12">
          <div className="bg-[#FFFEFC] rounded-2xl border border-rose-200 p-8 text-center space-y-3">
            <p className="text-xs text-rose-700">
              {loadError || 'Pengajuan tidak ditemukan.'}
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={loadBooking}
                className="px-4 py-2 rounded-xl bg-[#8A7252] text-white text-xs font-semibold hover:bg-[#6E5946] transition cursor-pointer"
              >
                Coba lagi
              </button>
              <button
                type="button"
                onClick={() => navigate('/admin/bookings')}
                className="px-4 py-2 rounded-xl bg-[#FFFEFC] border border-[#E6DFD3] text-[#6E5946] text-xs font-semibold hover:bg-[#F5EFE6] transition cursor-pointer"
              >
                Kembali ke daftar pengajuan
              </button>
            </div>
          </div>
        </main>
        <div className="fixed bottom-0 inset-x-0 z-30 bg-[#F7F3ED] md:static md:bg-transparent mt-auto">
          <Footer />
        </div>
      </div>
    );
  }

  const badge = STATUS_BADGE[booking.status] ?? {
    label: booking.status,
    className: 'bg-[#EEE7DC] text-[#6E5946]',
  };
  const isTerminalRejectedOrCancelled =
    booking.status === 'rejected' || booking.status === 'cancelled';
  const canEditFitting =
    booking.status === 'pending' || booking.status === 'dp_paid';
  const hasPreflightConflict =
    booking.status === 'pending' && preflightConflicts.length > 0;
  const showFittingForm =
    canEditFitting &&
    !dpConflict &&
    (editingFitting ||
      (booking.status === 'pending' &&
        booking.needsFitting === null &&
        !skipFittingStep &&
        !hasPreflightConflict));
  const activeStepIndex = getStepperIndex(
    booking,
    dpConflict,
    showFittingForm,
    hasPreflightConflict
  );
  const periodRangeText = formatPeriodRange(booking.rentalPeriod);
  const duplicateIdsText =
    booking.hasDuplicate && booking.duplicateWith?.length
      ? booking.duplicateWith.map((itemId) => `#${itemId}`).join(', ')
      : '';

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F3ED] text-[#23201D]">
      <DetailHeader onBack={() => navigate('/admin/bookings')} />

      <main className="flex-1 w-full max-w-[1220px] mx-auto px-5 sm:px-8 pt-6 pb-28 md:pb-12">
        {/* Ringkasan Atas: ID, Status, Subjudul & Stepper */}
        <section className="rounded-3xl bg-[#FFFAF4] border border-[#E6DFD3] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[12px] font-medium text-[#7A7065]">
              #{booking.id} · Diajukan {formatDisplayDate(booking.createdAt)}
            </p>
            <span
              className={`px-4 py-1 rounded-full text-[11.5px] font-medium whitespace-nowrap shrink-0 shadow-sm ${badge.className}`}
            >
              {badge.label}
            </span>
          </div>

          <h2 className="font-serif text-[21px] sm:text-[24px] font-normal text-[#23201D] mt-2">
            {getStageSubtitle(
              booking,
              dpConflict,
              showFittingForm,
              hasPreflightConflict
            )}
          </h2>

          {!isTerminalRejectedOrCancelled && (
            <div className="mt-5 pt-4 border-t border-[#E6DFD3] px-0 sm:px-4 overflow-x-auto">
              <div className="flex items-start justify-between min-w-[336px] sm:min-w-0">
                {STEPPER_STAGES.map((stage, idx) => {
                  const isCompleted = idx < activeStepIndex;
                  const isCurrent = idx === activeStepIndex;
                  const isLast = idx === STEPPER_STAGES.length - 1;

                  return (
                    <React.Fragment key={stage.key}>
                      <div className="flex flex-col items-center text-center shrink-0 w-[68px] sm:w-20">
                        <div
                          className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[11px] sm:text-xs font-medium transition ${
                            isCompleted || isCurrent
                              ? 'bg-[#8A7252] text-white shadow-[0_2px_6px_rgba(138,114,82,0.28)]'
                              : 'bg-[#FFFEFC] border border-[#D7CBB9] text-[#6E5946]'
                          }`}
                        >
                          {isCompleted ? (
                            <Check className="w-3.5 h-3.5" strokeWidth={2.4} />
                          ) : (
                            idx + 1
                          )}
                        </div>
                        <span
                          className={`text-[10.5px] sm:text-[11px] mt-1.5 sm:mt-2 leading-tight whitespace-nowrap ${
                            isCompleted || isCurrent
                              ? 'font-semibold text-[#23201D]'
                              : 'text-[#6E5946]'
                          }`}
                        >
                          {stage.label}
                        </span>
                      </div>

                      {!isLast && (
                        <div
                          className={`flex-1 h-[1.5px] mt-3.5 sm:mt-4 -mx-1 sm:mx-1 ${
                            idx < activeStepIndex ? 'bg-[#8A7252]' : 'bg-[#DFD4C5]'
                          }`}
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Konten Utama 2 Kolom */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start mt-6">
          <div className="space-y-4">
            {/* Kartu Data Pelanggan */}
            <section className="bg-[#FFFEFC] rounded-2xl border border-[#E6DFD3] shadow-[0_4px_14px_rgba(35,32,29,0.06)] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-serif text-[20px] font-normal text-[#23201D]">
                  Data Pelanggan
                </h3>
                <span className="w-8 h-8 rounded-xl bg-[#EEE7DC] text-[#6E5946] flex items-center justify-center shrink-0">
                  <User className="w-4 h-4" strokeWidth={1.8} />
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-3.5">
                <div>
                  <p className="text-[11px] text-[#7A7065]">Nama lengkap</p>
                  <p className="text-[13.5px] font-semibold text-[#23201D] mt-0.5">
                    {booking.customerName}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#7A7065]">Kontak</p>
                  <p className="text-[13.5px] font-semibold text-[#23201D] mt-0.5">
                    {booking.customerContact || 'Kontak tidak diisi'}
                  </p>
                </div>
              </div>

              <div className="my-3.5 border-t border-[#EAE3D7]" />

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <p className="text-[11px] text-[#7A7065]">Lingkar dada</p>
                  <p className="text-[13.5px] font-semibold text-[#23201D] mt-0.5">
                    {booking.ld} cm
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#7A7065]">Tinggi badan</p>
                  <p className="text-[13.5px] font-semibold text-[#23201D] mt-0.5">
                    {booking.tb} cm
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#7A7065]">Berat badan</p>
                  <p className="text-[13.5px] font-semibold text-[#23201D] mt-0.5">
                    {booking.bb} kg
                  </p>
                </div>
              </div>

              <p className="text-[12px] text-[#7A7065] mt-3.5">
                Perkiraan Ukuran: {booking.estimatedSize || 'Perlu fitting'}
              </p>
            </section>

            {/* Kartu Info Busana & Jadwal */}
            <section className="bg-[#FFFEFC] rounded-2xl border border-[#E6DFD3] shadow-[0_4px_14px_rgba(35,32,29,0.06)] p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-serif text-[20px] font-normal text-[#23201D]">
                    {booking.kebaya?.name}
                  </h3>
                  <p className="text-[12.5px] text-[#7A7065] mt-0.5">
                    {booking.kebaya?.code} · {formatEventLabel(booking.eventPurpose)}
                  </p>
                </div>
              </div>

              <div className="my-3.5 border-t border-[#EAE3D7]" />

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <p className="text-[11px] text-[#7A7065]">Ambil</p>
                  <p className="text-[13px] font-semibold text-[#23201D] mt-0.5">
                    {formatDisplayDate(booking.rentalPeriod?.start)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#7A7065]">Pemakaian</p>
                  <p className="text-[13px] font-semibold text-[#23201D] mt-0.5">
                    {formatDisplayDate(booking.useDate)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#7A7065]">
                    {isTerminalRejectedOrCancelled ? 'Akhir rencana' : 'Terblokir s.d.'}
                  </p>
                  <p className="text-[13px] font-semibold text-[#23201D] mt-0.5">
                    {formatDisplayDate(booking.rentalPeriod?.end)}
                  </p>
                </div>
              </div>

              <p className="text-[12px] text-[#7A7065] mt-3.5">
                {isTerminalRejectedOrCancelled
                  ? `Rencana periode: ${periodRangeText}`
                  : `Periode ${periodRangeText} · termasuk laundry`}
              </p>
            </section>

            {/* Pengajuan Ganda (saat Catat DP) atau Periode Terkunci */}
            {booking.status === 'pending' &&
              !showFittingForm &&
              !dpConflict &&
              duplicateIdsText && (
                <div className="rounded-xl bg-[#EFE6D8] border border-[#E0D2BE] px-5 py-4">
                  <p className="text-[13.5px] font-semibold text-[#7A5633]">
                    ! Pengajuan ganda dengan {duplicateIdsText}
                  </p>
                  <p className="text-[12px] text-[#8B6443] mt-1">
                    Terdapat Pengajuan Ganda pada Tanggal yang sama.
                  </p>
                </div>
              )}

            {booking.status === 'dp_paid' && (
              <div className="rounded-xl bg-[#E4EFE9] border border-[#CBE0D5] px-5 py-4">
                <p className="text-[13.5px] font-semibold text-[#2F684E]">
                  ✓ DP tersimpan · periode dikunci
                </p>
                <p className="text-[12px] text-[#2F684E] mt-1">
                  {periodRangeText} tidak tersedia.
                </p>
              </div>
            )}

            {booking.status === 'paid_off' && (
              <div className="rounded-xl bg-[#E4EFE9] border border-[#CBE0D5] px-5 py-4">
                <p className="text-[13.5px] font-semibold text-[#2F684E]">
                  ✓ Pembayaran lunas · siap diserahkan
                </p>
                <p className="text-[12px] text-[#2F684E] mt-1">
                  {periodRangeText} tidak tersedia.
                </p>
              </div>
            )}

            {booking.status === 'handed_over' && (
              <div className="rounded-xl bg-[#E4EFE9] border border-[#CBE0D5] px-5 py-4">
                <p className="text-[13.5px] font-semibold text-[#2F684E]">
                  ✓ Diserahkan pada {formatDisplayDate(booking.handedOverAt)}
                </p>
                <p className="text-[12px] text-[#2F684E] mt-1">
                  {periodRangeText} tidak tersedia.
                </p>
              </div>
            )}
          </div>

          {/* Kolom Kanan: Aksi & Status Tahap */}
          <div className="space-y-4">
            {/* 1. Keputusan Fitting */}
            {showFittingForm && (
              <>
                {booking.status === 'pending' && duplicateIdsText && (
                  <div className="rounded-xl bg-[#EFE6D8] border border-[#E0D2BE] px-5 py-4">
                    <p className="text-[13.5px] font-semibold text-[#7A5633]">
                      ! Pengajuan ganda dengan {duplicateIdsText}
                    </p>
                    <p className="text-[12px] text-[#8B6443] mt-1">
                      Terdapat Pengajuan Ganda pada Tanggal yang sama.
                    </p>
                  </div>
                )}

                <form onSubmit={handleSaveFitting} className="space-y-3">
                  <div className="bg-[#FFFEFC] rounded-2xl border border-[#E6DFD3] shadow-[0_4px_14px_rgba(35,32,29,0.06)] p-5 sm:p-6 space-y-4">
                    <h3 className="font-serif text-[20px] font-normal text-[#23201D]">
                      Keputusan Fitting
                    </h3>

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setFittingChoice((prev) => (prev === true ? null : true));
                          if (actionError) setActionError('');
                        }}
                        className={`rounded-xl border px-4 py-2.5 flex items-center gap-2.5 text-[13px] transition cursor-pointer ${
                          fittingChoice === true
                            ? 'bg-[#EFE9DF] border-[#8A7252] text-[#23201D] font-medium'
                            : 'bg-[#F3EFE8] border-[#E4DDD1] text-[#6E5946] hover:border-[#C9BBA8]'
                        }`}
                      >
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
                            fittingChoice === true
                              ? 'bg-[#6E5946]'
                              : 'border border-[#6E5946] bg-transparent'
                          }`}
                        />
                        <span>Perlu Fitting</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setFittingChoice((prev) => (prev === false ? null : false));
                          if (actionError) setActionError('');
                        }}
                        className={`rounded-xl border px-4 py-2.5 flex items-center gap-2.5 text-[13px] transition cursor-pointer ${
                          fittingChoice === false
                            ? 'bg-[#EFE9DF] border-[#8A7252] text-[#23201D] font-medium'
                            : 'bg-[#F3EFE8] border-[#E4DDD1] text-[#6E5946] hover:border-[#C9BBA8]'
                        }`}
                      >
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
                            fittingChoice === false
                              ? 'bg-[#6E5946]'
                              : 'border border-[#6E5946] bg-transparent'
                          }`}
                        />
                        <span>Tidak perlu</span>
                      </button>
                    </div>

                    <div>
                      <label
                        htmlFor="fitting-note"
                        className="block text-[11.5px] font-medium text-[#6E5946] mb-1.5"
                      >
                        Catatan admin (opsional)
                      </label>
                      <input
                        id="fitting-note"
                        type="text"
                        maxLength={500}
                        value={fittingNote}
                        onChange={(e) => setFittingNote(e.target.value)}
                        placeholder="Cek ukuran bersama pelanggan."
                        className="w-full rounded-xl bg-[#F3EFE8] border border-[#E4DDD1] px-4 py-2.5 text-[13px] text-[#23201D] placeholder:text-[#9A8F83] outline-none focus:bg-[#FFFEFC] focus:border-[#8A7252] transition"
                      />
                    </div>

                    {actionError && (
                      <p role="alert" className="text-xs text-rose-700 font-medium">
                        {actionError}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-[#8A7252] hover:bg-[#6E5946] disabled:opacity-60 text-white text-[13.5px] font-semibold py-3.5 rounded-xl shadow-[0_3px_10px_rgba(138,114,82,0.25)] transition cursor-pointer"
                  >
                    {submitting ? 'Menyimpan...' : 'Simpan'}
                  </button>

                  {editingFitting ? (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingFitting(false);
                        setFittingChoice(
                          booking?.needsFitting === true
                            ? true
                            : booking?.needsFitting === false
                              ? false
                              : null
                        );
                        setFittingNote(booking?.adminNote || '');
                        setActionError('');
                      }}
                      disabled={submitting}
                      className="w-full bg-[#FFFEFC] hover:bg-[#F5EFE6] border border-[#8A7252] text-[#6E5946] text-[13.5px] font-semibold py-3.5 rounded-xl shadow-[0_2px_6px_rgba(35,32,29,0.06)] transition cursor-pointer"
                    >
                      Batal
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSkipFittingStep(true)}
                      disabled={submitting}
                      className="w-full bg-[#FFFEFC] hover:bg-[#F5EFE6] border border-[#8A7252] text-[#6E5946] text-[13.5px] font-semibold py-3.5 rounded-xl shadow-[0_2px_6px_rgba(35,32,29,0.06)] transition cursor-pointer"
                    >
                      Lewati
                    </button>
                  )}
                </form>
              </>
            )}

            {/* 2. Pending -> Bentrok saat Catat DP */}
            {booking.status === 'pending' && dpConflict && (
              <>
                <div className="rounded-xl bg-[#EFE6D8] border border-[#E0D2BE] p-5 space-y-2.5">
                  <p className="text-[14px] font-semibold text-[#7A5633]">
                    Bentrok · Kebaya Tidak Tersedia
                  </p>
                  <p className="text-[13px] text-[#8B6443] leading-relaxed">
                    {dpConflict.message}
                  </p>

                  {dpConflict.conflictWith.length > 0 && (
                    <div className="flex flex-wrap gap-3 pt-1">
                      {dpConflict.conflictWith.map((conflictId) => (
                        <button
                          key={conflictId}
                          type="button"
                          onClick={() => navigate(`/admin/bookings/${conflictId}`)}
                          className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#7A5633] hover:text-[#23201D] transition cursor-pointer"
                        >
                          <span>Lihat pengajuan #{conflictId}</span>
                          <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-[#FFFEFC] rounded-2xl border border-[#E6DFD3] shadow-[0_4px_14px_rgba(35,32,29,0.06)] p-5">
                  <label
                    htmlFor="conflict-reject-note"
                    className="block text-[11.5px] font-medium text-[#6E5946] mb-1.5"
                  >
                    Catatan admin (opsional)
                  </label>
                  <input
                    id="conflict-reject-note"
                    type="text"
                    maxLength={500}
                    value={rejectNote}
                    onChange={(e) => setRejectNote(e.target.value)}
                    placeholder="Konfirmasi ulang jadwal dengan pelanggan."
                    className="w-full rounded-xl bg-[#EAE3D7]/70 border border-[#E2D9CB] px-4 py-2.5 text-[13px] text-[#23201D] placeholder:text-[#8E8479] outline-none focus:bg-[#FFFEFC] focus:border-[#8A7252] transition"
                  />
                </div>

                {actionError && (
                  <p role="alert" className="text-xs text-rose-700 font-medium">
                    {actionError}
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleReject}
                  disabled={submitting}
                  className="w-full bg-[#8A7252] hover:bg-[#6E5946] disabled:opacity-60 text-white text-[13.5px] font-semibold py-3.5 rounded-xl shadow-[0_3px_10px_rgba(138,114,82,0.25)] transition cursor-pointer"
                >
                  {submitting ? 'Memproses...' : 'Tolak pengajuan'}
                </button>
              </>
            )}

            {/* 3. Pending -> Catat DP manual */}
            {booking.status === 'pending' && !showFittingForm && !dpConflict && (
              <>
                {hasPreflightConflict && (
                  <div
                    role="alert"
                    className="rounded-xl bg-[#EFE6D8] border border-[#E0D2BE] p-5 space-y-2.5"
                  >
                    <p className="text-[14px] font-semibold text-[#7A5633]">
                      Kebaya Sudah Terkonfirmasi DP untuk Pengajuan Lain
                    </p>
                    <p className="text-[13px] text-[#8B6443] leading-relaxed">
                      {booking.kebaya?.code || 'Kebaya'} sudah terkonfirmasi DP untuk{' '}
                      {preflightConflicts
                        .map(
                          (conflict) =>
                            `pengajuan #${conflict.id} (${formatPeriodRange(conflict.rentalPeriod)})`
                        )
                        .join(', ')}
                      . Sebaiknya tolak pengajuan ini agar tidak terjadi bentrok jadwal.
                    </p>

                    <div className="flex flex-wrap gap-3 pt-1">
                      {preflightConflicts.map((conflict) => (
                        <button
                          key={conflict.id}
                          type="button"
                          onClick={() => navigate(`/admin/bookings/${conflict.id}`)}
                          className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#7A5633] hover:text-[#23201D] transition cursor-pointer"
                        >
                          <span>Lihat pengajuan #{conflict.id}</span>
                          <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <BookingSummaryCard
                  booking={booking}
                  canEditFitting
                  onEditFitting={() => setEditingFitting(true)}
                />

                <form onSubmit={handleRecordDp} className="space-y-3">
                  <div className="bg-[#FFFEFC] rounded-2xl border border-[#E6DFD3] shadow-[0_4px_14px_rgba(35,32,29,0.06)] p-5 sm:p-6 space-y-4">
                    <h3 className="font-serif text-[20px] font-normal text-[#23201D]">
                      {hasPreflightConflict ? 'Tindak Lanjut Pengajuan' : 'Catat DP'}
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <label
                          htmlFor="dp-amount"
                          className="block text-[11.5px] font-medium text-[#6E5946] mb-1.5"
                        >
                          Nominal DP *
                        </label>
                        <input
                          id="dp-amount"
                          type="number"
                          min="1"
                          step="1"
                          value={dpAmount}
                          onChange={(e) => {
                            setDpAmount(e.target.value);
                            if (actionError) setActionError('');
                          }}
                          placeholder="Contoh: 375000"
                          className="w-full rounded-xl bg-[#EAE3D7]/70 border border-[#E2D9CB] px-4 py-2.5 text-[13px] text-[#23201D] placeholder:text-[#8E8479] outline-none focus:bg-[#FFFEFC] focus:border-[#8A7252] transition"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="dp-date"
                          className="block text-[11.5px] font-medium text-[#6E5946] mb-1.5"
                        >
                          Waktu diterima (opsional)
                        </label>
                        <input
                          id="dp-date"
                          type="date"
                          value={dpDate}
                          onChange={(e) => setDpDate(e.target.value)}
                          className="w-full rounded-xl bg-[#EAE3D7]/70 border border-[#E2D9CB] px-4 py-2.5 text-[13px] text-[#23201D] outline-none focus:bg-[#FFFEFC] focus:border-[#8A7252] transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="reject-note"
                        className="block text-[11.5px] font-medium text-[#6E5946] mb-1.5"
                      >
                        Catatan penolakan (opsional)
                      </label>
                      <input
                        id="reject-note"
                        type="text"
                        maxLength={500}
                        value={rejectNote}
                        onChange={(e) => setRejectNote(e.target.value)}
                        placeholder={
                          hasPreflightConflict
                            ? 'Konfirmasi ulang jadwal dengan pelanggan.'
                            : 'Tulis alasan jika menolak pengajuan.'
                        }
                        className="w-full rounded-xl bg-[#EAE3D7]/70 border border-[#E2D9CB] px-4 py-2.5 text-[13px] text-[#23201D] placeholder:text-[#8E8479] outline-none focus:bg-[#FFFEFC] focus:border-[#8A7252] transition"
                      />
                    </div>

                    {actionError && (
                      <p role="alert" className="text-xs text-rose-700 font-medium">
                        {actionError}
                      </p>
                    )}
                  </div>

                  <div
                    className={`flex gap-3 ${
                      hasPreflightConflict ? 'flex-col-reverse' : 'flex-col'
                    }`}
                  >
                    <button
                      type="submit"
                      disabled={submitting}
                      className={
                        hasPreflightConflict
                          ? 'w-full bg-[#FFFEFC] hover:bg-[#F5EFE6] disabled:opacity-60 border border-[#8A7252] text-[#6E5946] text-[13.5px] font-semibold py-3.5 rounded-xl shadow-[0_2px_6px_rgba(35,32,29,0.06)] transition cursor-pointer'
                          : 'w-full bg-[#8A7252] hover:bg-[#6E5946] disabled:opacity-60 text-white text-[13.5px] font-semibold py-3.5 rounded-xl shadow-[0_3px_10px_rgba(138,114,82,0.25)] transition cursor-pointer'
                      }
                    >
                      {submitting ? 'Menyimpan...' : 'Catat DP & kunci periode'}
                    </button>

                    <button
                      type="button"
                      onClick={handleReject}
                      disabled={submitting}
                      className={
                        hasPreflightConflict
                          ? 'w-full bg-[#8A7252] hover:bg-[#6E5946] disabled:opacity-60 text-white text-[13.5px] font-semibold py-3.5 rounded-xl shadow-[0_3px_10px_rgba(138,114,82,0.25)] transition cursor-pointer'
                          : 'w-full bg-[#FFFEFC] hover:bg-[#F5EFE6] disabled:opacity-60 border border-[#8A7252] text-[#6E5946] text-[13.5px] font-semibold py-3.5 rounded-xl shadow-[0_2px_6px_rgba(35,32,29,0.06)] transition cursor-pointer'
                      }
                    >
                      {submitting ? 'Memproses...' : 'Tolak Pengajuan'}
                    </button>
                  </div>
                </form>
              </>
            )}

            {/* 4. DP tercatat -> Catat Pelunasan */}
            {booking.status === 'dp_paid' && !showFittingForm && (
              <>
                <BookingSummaryCard
                  booking={booking}
                  canEditFitting
                  onEditFitting={() => setEditingFitting(true)}
                />

                <form onSubmit={handlePaidOff} className="space-y-3">
                  <div className="bg-[#FFFEFC] rounded-2xl border border-[#E6DFD3] shadow-[0_4px_14px_rgba(35,32,29,0.06)] p-5 sm:p-6 space-y-4">
                    <h3 className="font-serif text-[20px] font-normal text-[#23201D]">
                      Catat Pelunasan
                    </h3>

                    <div>
                      <label
                        htmlFor="paid-off-date"
                        className="block text-[11.5px] font-medium text-[#6E5946] mb-1.5"
                      >
                        Tanggal pelunasan (opsional)
                      </label>
                      <input
                        id="paid-off-date"
                        type="date"
                        value={paidOffDate}
                        onChange={(e) => setPaidOffDate(e.target.value)}
                        className="w-full rounded-xl bg-[#EAE3D7]/70 border border-[#E2D9CB] px-4 py-2.5 text-[13px] text-[#23201D] outline-none focus:bg-[#FFFEFC] focus:border-[#8A7252] transition"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cancel-note"
                        className="block text-[11.5px] font-medium text-[#6E5946] mb-1.5"
                      >
                        Catatan pembatalan (opsional)
                      </label>
                      <input
                        id="cancel-note"
                        type="text"
                        maxLength={500}
                        value={cancelNote}
                        onChange={(e) => setCancelNote(e.target.value)}
                        placeholder="Tulis alasan jika membatalkan."
                        className="w-full rounded-xl bg-[#EAE3D7]/70 border border-[#E2D9CB] px-4 py-2.5 text-[13px] text-[#23201D] placeholder:text-[#8E8479] outline-none focus:bg-[#FFFEFC] focus:border-[#8A7252] transition"
                      />
                    </div>

                    {actionError && (
                      <p role="alert" className="text-xs text-rose-700 font-medium">
                        {actionError}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-[#8A7252] hover:bg-[#6E5946] disabled:opacity-60 text-white text-[13.5px] font-semibold py-3.5 rounded-xl shadow-[0_3px_10px_rgba(138,114,82,0.25)] transition cursor-pointer"
                  >
                    {submitting ? 'Menyimpan...' : 'Tandai lunas'}
                  </button>

                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={submitting}
                    className="w-full bg-[#FFFEFC] hover:bg-[#F5EFE6] border border-[#8A7252] text-[#6E5946] text-[13.5px] font-semibold py-3.5 rounded-xl shadow-[0_2px_6px_rgba(35,32,29,0.06)] transition cursor-pointer"
                  >
                    Batalkan pengajuan
                  </button>
                </form>
              </>
            )}

            {/* 5. Lunas -> Penyerahan Kebaya */}
            {booking.status === 'paid_off' && (
              <>
                <BookingSummaryCard booking={booking} />

                <form onSubmit={handleHandover} className="space-y-3">
                  <div className="bg-[#FFFEFC] rounded-2xl border border-[#E6DFD3] shadow-[0_4px_14px_rgba(35,32,29,0.06)] p-5 sm:p-6 space-y-4">
                    <h3 className="font-serif text-[20px] font-normal text-[#23201D]">
                      Penyerahan Kebaya
                    </h3>

                    <div>
                      <label
                        htmlFor="handover-date"
                        className="block text-[11.5px] font-medium text-[#6E5946] mb-1.5"
                      >
                        Tanggal penyerahan (opsional)
                      </label>
                      <input
                        id="handover-date"
                        type="date"
                        value={handoverDate}
                        onChange={(e) => setHandoverDate(e.target.value)}
                        className="w-full rounded-xl bg-[#EAE3D7]/70 border border-[#E2D9CB] px-4 py-2.5 text-[13px] text-[#23201D] outline-none focus:bg-[#FFFEFC] focus:border-[#8A7252] transition"
                      />
                    </div>

                    {actionError && (
                      <p role="alert" className="text-xs text-rose-700 font-medium">
                        {actionError}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-[#8A7252] hover:bg-[#6E5946] disabled:opacity-60 text-white text-[13.5px] font-semibold py-3.5 rounded-xl shadow-[0_3px_10px_rgba(138,114,82,0.25)] transition cursor-pointer"
                  >
                    {submitting ? 'Menyimpan...' : 'Catat penyerahan'}
                  </button>
                </form>
              </>
            )}

            {/* 6. Diserahkan -> Pengembalian Kebaya */}
            {booking.status === 'handed_over' && (
              <>
                <BookingSummaryCard booking={booking} />

                <form onSubmit={handleReturn} className="space-y-3">
                  <div className="bg-[#FFFEFC] rounded-2xl border border-[#E6DFD3] shadow-[0_4px_14px_rgba(35,32,29,0.06)] p-5 sm:p-6 space-y-3">
                    <h3 className="font-serif text-[20px] font-normal text-[#23201D]">
                      Pengembalian Kebaya
                    </h3>

                    <div>
                      <label
                        htmlFor="return-date"
                        className="block text-[11.5px] font-medium text-[#6E5946] mb-1.5"
                      >
                        Tanggal kembali (opsional)
                      </label>
                      <input
                        id="return-date"
                        type="date"
                        value={returnDate}
                        onChange={(e) => setReturnDate(e.target.value)}
                        className="w-full rounded-xl bg-[#EAE3D7]/70 border border-[#E2D9CB] px-4 py-2.5 text-[13px] text-[#23201D] outline-none focus:bg-[#FFFEFC] focus:border-[#8A7252] transition"
                      />
                    </div>

                    <p className="text-[11.5px] text-[#7A7065]">
                      Tidak Tersedia Hingga Akhir Jeda Laundry.
                    </p>

                    {actionError && (
                      <p role="alert" className="text-xs text-rose-700 font-medium">
                        {actionError}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-[#8A7252] hover:bg-[#6E5946] disabled:opacity-60 text-white text-[13.5px] font-semibold py-3.5 rounded-xl shadow-[0_3px_10px_rgba(138,114,82,0.25)] transition cursor-pointer"
                  >
                    {submitting ? 'Menyimpan...' : 'Catat pengembalian'}
                  </button>
                </form>
              </>
            )}

            {/* 7. Dikembalikan -> Pengajuan Selesai */}
            {booking.status === 'returned' && (
              <>
                <BookingSummaryCard booking={booking} />

                <div className="rounded-xl bg-[#EFE6D8] border border-[#E0D2BE] p-5">
                  <p className="text-[14px] font-semibold text-[#7A5633]">
                    Pengembalian Tercatat
                  </p>
                  <p className="text-[12.5px] text-[#8B6443] mt-1.5">
                    Tetap terblokir sampai {formatDisplayDate(booking.rentalPeriod?.end)}{' '}
                    (termasuk laundry).
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => navigate('/admin/bookings')}
                  className="w-full bg-[#8A7252] hover:bg-[#6E5946] text-white text-[13.5px] font-semibold py-3.5 rounded-xl shadow-[0_3px_10px_rgba(138,114,82,0.25)] transition cursor-pointer"
                >
                  Kembali ke daftar pengajuan
                </button>
              </>
            )}

            {/* 8. Ditolak / Dibatalkan */}
            {isTerminalRejectedOrCancelled && (
              <>
                <div className="rounded-xl bg-[#EFE6D8] border border-[#E0D2BE] p-5 space-y-1.5">
                  <p className="text-[14px] font-semibold text-[#7A5633]">
                    {booking.status === 'rejected'
                      ? 'Pengajuan ditolak'
                      : 'Pengajuan dibatalkan'}
                  </p>
                  <p className="text-[13px] text-[#8B6443]">
                    {booking.status === 'rejected'
                      ? 'Pengajuan ditolak. Tidak ada periode yang dikunci.'
                      : 'Pengajuan dibatalkan. Periode sewa telah dilepas.'}
                  </p>
                </div>

                <div className="bg-[#FFFEFC] rounded-2xl border border-[#E6DFD3] shadow-[0_4px_14px_rgba(35,32,29,0.06)] p-5">
                  <p className="text-[11px] text-[#7A7065]">Catatan admin</p>
                  <p className="text-[13.5px] font-medium text-[#23201D] mt-1">
                    {booking.adminNote || 'Tidak ada catatan admin.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => navigate('/admin/bookings')}
                  className="w-full bg-[#8A7252] hover:bg-[#6E5946] text-white text-[13.5px] font-semibold py-3.5 rounded-xl shadow-[0_3px_10px_rgba(138,114,82,0.25)] transition cursor-pointer"
                >
                  Kembali ke daftar pengajuan
                </button>
              </>
            )}
          </div>
        </div>
      </main>

      <div className="fixed bottom-0 inset-x-0 z-30 bg-[#F7F3ED] md:static md:bg-transparent mt-auto">
        <Footer />
      </div>
    </div>
  );
}
