import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';
import Footer from '../../components/Footer';
import apiClient from '../../services/api';

const PAGE_SIZE = 6;

const STATUS_OPTIONS = [
  { value: '', label: 'Semua' },
  { value: 'pending', label: 'Menunggu' },
  { value: 'dp_paid', label: 'DP tercatat' },
  { value: 'paid_off', label: 'Lunas' },
  { value: 'handed_over', label: 'Diserahkan' },
  { value: 'returned', label: 'Dikembalikan' },
  { value: 'rejected', label: 'Ditolak' },
  { value: 'cancelled', label: 'Dibatalkan' },
];

const STATUS_BADGE = {
  pending: { label: 'Menunggu', className: 'bg-[#EEE7DC] text-[#7A5E3B]' },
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

const shortDateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
});

function formatDisplayDate(value) {
  if (!value) return '—';
  const dateObj =
    typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? new Date(`${value}T00:00:00+07:00`)
      : new Date(value);
  if (Number.isNaN(dateObj.getTime())) return String(value);
  return shortDateFormatter.format(dateObj);
}

function formatEventLabel(purpose) {
  if (!purpose) return '—';
  return EVENT_LABELS[purpose] || purpose.charAt(0).toUpperCase() + purpose.slice(1);
}

function getBookingNote(booking) {
  if (booking.hasDuplicate && Array.isArray(booking.duplicateWith) && booking.duplicateWith.length > 0) {
    const ids = booking.duplicateWith.map((id) => `#${id}`).join(', ');
    return {
      text: `! Ganda dengan ${ids} · belum ada DP`,
      className: 'text-[#8B6443]',
    };
  }
  if (booking.status === 'dp_paid') {
    return {
      text: 'DP tercatat · periode sewa dikunci',
      className: 'text-[#23201D]',
    };
  }
  if (booking.status === 'paid_off') {
    return {
      text: 'Lunas · periode sewa dikunci',
      className: 'text-[#23201D]',
    };
  }
  if (booking.status === 'handed_over') {
    return {
      text: 'Busana sedang diserahkan kepada penyewa',
      className: 'text-[#23201D]',
    };
  }
  if (booking.status === 'returned') {
    return {
      text: 'Busana sudah dikembalikan',
      className: 'text-[#7A7065]',
    };
  }
  if (booking.status === 'rejected') {
    return {
      text: 'Pengajuan ditolak',
      className: 'text-[#7A7065]',
    };
  }
  if (booking.status === 'cancelled') {
    return {
      text: 'Pengajuan dibatalkan',
      className: 'text-[#7A7065]',
    };
  }
  return {
    text: 'Menunggu konfirmasi DP',
    className: 'text-[#7A7065]',
  };
}

function getPaginationItems(currentPage, totalPages) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  if (currentPage <= 3) {
    return [1, 2, 3, '...', totalPages];
  }
  if (currentPage >= totalPages - 2) {
    return [1, '...', totalPages - 2, totalPages - 1, totalPages];
  }
  return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
}

export default function PengajuanAdminPage() {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const dateInputRef = useRef(null);

  // Filter & pagination state
  const [selectedDate, setSelectedDate] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [onlyDuplicate, setOnlyDuplicate] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // List state
  const [bookings, setBookings] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setListError('');
    try {
      const params = {
        page: currentPage,
        limit: PAGE_SIZE,
      };
      if (selectedDate) {
        params.from = selectedDate;
        params.to = selectedDate;
      }
      if (statusFilter) {
        params.status = statusFilter;
      }
      if (onlyDuplicate) {
        params.hasDuplicate = true;
      }

      const res = await apiClient.get('/admin/bookings', { params });
      setBookings(res?.data?.bookings ?? []);
      setTotalItems(res?.data?.pagination?.total ?? 0);
    } catch (err) {
      setListError(err?.message || 'Gagal memuat daftar pengajuan.');
    } finally {
      setLoading(false);
    }
  }, [currentPage, selectedDate, statusFilter, onlyDuplicate]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (!loading && currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [loading, currentPage, totalPages]);

  const paginationItems = useMemo(
    () => getPaginationItems(safePage, totalPages),
    [safePage, totalPages]
  );

  const openDatePicker = () => {
    const input = dateInputRef.current;
    if (!input) return;
    if (typeof input.showPicker === 'function') {
      try {
        input.showPicker();
        return;
      } catch {
      }
    }
    input.focus();
    input.click();
  };

  const resetAllFilters = () => {
    setSelectedDate('');
    setStatusFilter('');
    setOnlyDuplicate(false);
    setCurrentPage(1);
  };

  return (
    <div className="min-h-screen flex bg-[#F7F3ED] text-[#23201D]">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <Navbar
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        />

        <main className="flex-1 w-full max-w-[1220px] mx-auto px-5 sm:px-8 pt-6 pb-28 md:pb-10">
          {/* Bar Filter */}
          <div className="flex flex-wrap md:flex-nowrap items-end gap-2.5 sm:gap-4">
            {/* Tanggal Pakai */}
            <div className="flex-1 min-w-[138px] md:max-w-[330px]">
              <label
                htmlFor="filter-tanggal-pakai"
                className="block text-[12px] font-medium text-[#6E5946] mb-1.5"
              >
                Tanggal Pakai
              </label>
              <div className="relative flex items-center bg-[#FFFEFC] border border-[#E6DFD3] rounded-[12px] shadow-[0_2px_8px_rgba(35,32,29,0.06)] px-3.5 py-2.5">
                <button
                  type="button"
                  onClick={openDatePicker}
                  className={`flex-1 text-left text-[12.5px] sm:text-[13px] truncate cursor-pointer pr-2 ${
                    selectedDate ? 'text-[#23201D]' : 'text-[#5C5349]'
                  }`}
                >
                  {selectedDate ? formatDisplayDate(selectedDate) : 'Pilih Tanggal'}
                </button>

                <input
                  ref={dateInputRef}
                  id="filter-tanggal-pakai"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    setSelectedDate(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Filter tanggal pakai"
                  className="sr-only"
                />

                {selectedDate ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDate('');
                      setCurrentPage(1);
                    }}
                    aria-label="Hapus filter tanggal"
                    className="text-[#7A7065] hover:text-[#23201D] p-0.5 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" strokeWidth={1.8} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={openDatePicker}
                    aria-label="Buka pemilih tanggal"
                    className="text-[#6E5946] hover:text-[#23201D] cursor-pointer shrink-0"
                  >
                    <Calendar className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                )}
              </div>
            </div>

            {/* Status */}
            <div className="flex-1 min-w-[124px] md:max-w-[270px]">
              <label
                htmlFor="filter-status"
                className="block text-[12px] font-medium text-[#6E5946] mb-1.5"
              >
                Status
              </label>
              <div className="relative">
                <select
                  id="filter-status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full appearance-none bg-[#FFFEFC] border border-[#E6DFD3] rounded-[12px] shadow-[0_2px_8px_rgba(35,32,29,0.06)] pl-3.5 pr-9 py-2.5 text-[12.5px] sm:text-[13px] text-[#23201D] outline-none focus:border-[#B6A186] cursor-pointer"
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.value || 'all'} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="w-4 h-4 text-[#6E5946] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={1.8}
                />
              </div>
            </div>

            {/* Tombol Filter Pengajuan Ganda */}
            <div className="shrink-0 md:ml-auto">
              <button
                type="button"
                onClick={() => {
                  setOnlyDuplicate((prev) => !prev);
                  setCurrentPage(1);
                }}
                aria-pressed={onlyDuplicate}
                className={`rounded-full px-4 sm:px-6 py-2.5 text-[12.5px] sm:text-[13px] font-medium shadow-[0_2px_8px_rgba(35,32,29,0.12)] transition cursor-pointer whitespace-nowrap ${
                  onlyDuplicate
                    ? 'bg-[#5B4832] text-white ring-2 ring-[#C5B39A]'
                    : 'bg-[#8A7252] hover:bg-[#776145] text-white'
                }`}
              >
                {onlyDuplicate ? 'Pengajuan Ganda ✓' : 'Pengajuan Ganda'}
              </button>
            </div>
          </div>

          {/* Daftar Pengajuan */}
          {loading ? (
            <div className="mt-5 bg-[#FFFEFC] rounded-[16px] border border-[#E6DFD3] p-8 text-center text-xs text-[#7A7065]">
              Memuat daftar pengajuan...
            </div>
          ) : listError ? (
            <div className="mt-5 bg-[#FFFEFC] rounded-[16px] border border-rose-200 p-6 text-center space-y-3">
              <p className="text-xs text-rose-700">{listError}</p>
              <button
                type="button"
                onClick={loadBookings}
                className="px-4 py-2 rounded-xl bg-[#8A7252] text-white text-xs font-semibold hover:bg-[#776145] transition cursor-pointer"
              >
                Coba lagi
              </button>
            </div>
          ) : bookings.length === 0 ? (
            <div className="mt-5 bg-[#FFFEFC] rounded-[16px] border border-[#E6DFD3] p-8 text-center space-y-2">
              <p className="text-sm font-medium text-[#23201D]">
                {selectedDate || statusFilter || onlyDuplicate
                  ? 'Tidak ada pengajuan yang sesuai dengan filter.'
                  : 'Belum ada pengajuan sewa masuk.'}
              </p>
              {(selectedDate || statusFilter || onlyDuplicate) && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-xs font-medium text-[#6E5946] hover:text-[#23201D] underline cursor-pointer"
                >
                  Reset semua filter
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="mt-5 space-y-3.5 sm:space-y-4">
                {bookings.map((booking) => {
                  const badge = STATUS_BADGE[booking.status] ?? {
                    label: booking.status,
                    className: 'bg-[#EEE7DC] text-[#7A5E3B]',
                  };
                  const note = getBookingNote(booking);

                  return (
                    <article
                      key={booking.id}
                      className="bg-[#FFFEFC] rounded-[16px] border border-[#E6DFD3] shadow-[0_2px_8px_rgba(35,32,29,0.07)] px-4 sm:px-5 py-4"
                    >
                      {/* ID & Tanggal Masuk + Badge Status */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[11.5px] sm:text-[12px] text-[#7A7065]">
                            #{booking.id} · {formatDisplayDate(booking.createdAt)}
                          </p>
                          <h2 className="font-serif text-[21px] sm:text-[22px] font-normal text-[#23201D] leading-snug mt-0.5 truncate">
                            {booking.customerName}
                          </h2>
                          <p className="text-[12.5px] sm:text-[13px] text-[#7A7065] mt-0.5 truncate">
                            {booking.kebaya?.code} · {booking.kebaya?.name}
                          </p>
                        </div>

                        <span
                          className={`px-3.5 py-1 rounded-full text-[11.5px] font-medium whitespace-nowrap shrink-0 ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>

                      {/* Garis Pemisah */}
                      <div className="my-3 border-t border-[#EAE3D7]" />

                      {/* Tanggal Pakai & Tombol Detail */}
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-[13px] font-medium text-[#23201D]">
                          {formatDisplayDate(booking.useDate)} ·{' '}
                          {formatEventLabel(booking.eventPurpose)}
                        </p>

                        <button
                          type="button"
                          onClick={() => navigate(`/admin/bookings/${booking.id}`)}
                          className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#6E5946] hover:text-[#23201D] transition cursor-pointer shrink-0"
                        >
                          <span>Detail</span>
                          <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </button>
                      </div>

                      {/* Keterangan Bawah */}
                      <p className={`text-[12px] mt-1.5 ${note.className}`}>
                        {note.text}
                      </p>
                    </article>
                  );
                })}
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-end gap-1 sm:gap-1.5 mt-6 text-[12px]">
                <button
                  type="button"
                  onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                  disabled={safePage === 1}
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-[#6E5946] hover:bg-[#EAE3D7] disabled:text-[#B5AAA0] disabled:hover:bg-transparent disabled:cursor-not-allowed transition cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.8} />
                  <span>Previous</span>
                </button>

                {paginationItems.map((item, idx) =>
                  item === '...' ? (
                    <span key={`ellipsis-${idx}`} className="px-1.5 text-[#7A7065]">
                      ...
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setCurrentPage(item)}
                      aria-current={item === safePage ? 'page' : undefined}
                      className={`w-7 h-7 rounded-md font-medium transition cursor-pointer ${
                        item === safePage
                          ? 'bg-[#23201D] text-white'
                          : 'text-[#23201D] hover:bg-[#EAE3D7]'
                      }`}
                    >
                      {item}
                    </button>
                  )
                )}

                <button
                  type="button"
                  onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                  disabled={safePage === totalPages}
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-[#23201D] hover:bg-[#EAE3D7] disabled:text-[#B5AAA0] disabled:hover:bg-transparent disabled:cursor-not-allowed transition cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.8} />
                </button>
              </div>
            </>
          )}
        </main>

        <div className="fixed bottom-0 inset-x-0 z-30 bg-[#F7F3ED] md:static md:bg-transparent mt-auto">
          <Footer />
        </div>
      </div>
    </div>
  );
}
