import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart2,
  CalendarCheck,
  Clock,
  LayoutGrid,
  Plus,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';
import Footer from '../../components/Footer';
import apiClient from '../../services/api';

const STATUS_BADGE = {
  pending: { label: 'Menunggu', className: 'bg-[#EEE7DC] text-[#7A5E3B]' },
  dp_paid: { label: 'DP tercatat', className: 'bg-[#DCEAE2] text-[#2F684E]' },
  paid_off: { label: 'Lunas', className: 'bg-emerald-100 text-emerald-800' },
  handed_over: { label: 'Diserahkan', className: 'bg-sky-100 text-sky-800' },
  returned: { label: 'Dikembalikan', className: 'bg-stone-200 text-stone-700' },
  rejected: { label: 'Ditolak', className: 'bg-rose-100 text-rose-700' },
  cancelled: { label: 'Dibatalkan', className: 'bg-stone-100 text-stone-500' },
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
      ? new Date(`${value}T12:00:00+07:00`)
      : new Date(value);
  return Number.isNaN(dateObj.getTime()) ? String(value) : shortDateFormatter.format(dateObj);
}

function getJakartaDateLabel() {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  })
    .format(new Date())
    .toUpperCase();
}

function getJakartaGreeting() {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      hour12: false,
      timeZone: 'Asia/Jakarta',
    }).format(new Date())
  );
  if (hour >= 4 && hour < 11) return 'Selamat pagi';
  if (hour >= 11 && hour < 15) return 'Selamat siang';
  if (hour >= 15 && hour < 18) return 'Selamat sore';
  return 'Selamat malam';
}

export default function DashboardPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [stats, setStats] = useState({
    pending: null,
    duplicate: null,
    active: null,
    kebayaCount: null,
  });
  const [recentBookings, setRecentBookings] = useState([]);
  const [recentError, setRecentError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    setRecentError('');
    try {
      const [pendingRes, duplicateRes, activeRes, kebayaRes, recentRes] =
        await Promise.allSettled([
          apiClient.get('/admin/bookings', { params: { status: 'pending', limit: 1 } }),
          apiClient.get('/admin/bookings', { params: { hasDuplicate: true, limit: 1 } }),
          apiClient.get('/admin/bookings', {
            params: { status: 'dp_paid,paid_off,handed_over', limit: 1 },
          }),
          apiClient.get('/admin/kebaya'),
          apiClient.get('/admin/bookings', { params: { limit: 4 } }),
        ]);

      const firstFailed = [pendingRes, duplicateRes, activeRes, kebayaRes, recentRes].find(
        (res) => res.status === 'rejected'
      );
      if (firstFailed) {
        setLoadError(
          firstFailed.reason?.message || 'Gagal memuat sebagian atau seluruh data dari server.'
        );
      }

      setStats({
        pending:
          pendingRes.status === 'fulfilled'
            ? pendingRes.value?.data?.pagination?.total ?? 0
            : null,
        duplicate:
          duplicateRes.status === 'fulfilled'
            ? duplicateRes.value?.data?.pagination?.total ?? 0
            : null,
        active:
          activeRes.status === 'fulfilled'
            ? activeRes.value?.data?.pagination?.total ?? 0
            : null,
        kebayaCount:
          kebayaRes.status === 'fulfilled'
            ? kebayaRes.value?.data?.kebaya?.length ?? 0
            : null,
      });

      if (recentRes.status === 'fulfilled') {
        setRecentBookings(recentRes.value?.data?.bookings ?? []);
      } else {
        setRecentBookings([]);
        setRecentError(
          recentRes.reason?.message || 'Gagal memuat daftar pengajuan terbaru.'
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const statCards = [
    {
      to: '/admin/bookings',
      title: 'Pengajuan menunggu',
      value: stats.pending,
      subtitle: 'Belum DP · perlu ditinjau',
      icon: Clock,
      iconWrap: 'bg-[#EEE7DC] text-[#7A5E3B]',
    },
    {
      to: '/admin/bookings',
      title: 'Pengajuan ganda',
      value: stats.duplicate,
      subtitle: 'Berpotensi double booking',
      icon: AlertTriangle,
      iconWrap: 'bg-[#F3E6D8] text-[#8B6443]',
    },
    {
      to: '/admin/bookings',
      title: 'Pengajuan aktif',
      value: stats.active,
      subtitle: 'Sedang berjalan di jadwal',
      icon: CalendarCheck,
      iconWrap: 'bg-[#DCEAE2] text-[#2F684E]',
    },
    {
      to: '/admin/katalog',
      title: 'Koleksi busana',
      value: stats.kebayaCount,
      subtitle: 'Jumlah item di katalog',
      icon: LayoutGrid,
      iconWrap: 'bg-[#EDE6DC] text-[#6E5946]',
    },
  ];

  return (
    <div className="min-h-screen flex bg-[#F7F3ED] text-[#23201D]">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <Navbar
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        />

        <main className="flex-1 w-full max-w-[1220px] mx-auto px-5 sm:px-8 pt-6 pb-28 md:pb-10">
          <div className="space-y-6 sm:space-y-7">
            {/* Hero Sambutan Admin */}
            <section className="rounded-[20px] bg-gradient-to-br from-[#FFFEFC] via-[#FFFAF4] to-[#F2E9DC] border border-[#E6DFD3] shadow-[0_8px_24px_rgba(102,77,51,0.08)] p-5 sm:p-7">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEE7DC] text-[#7A5E3B] text-[10.5px] font-semibold tracking-[0.08em] uppercase">
                      <Sparkles className="w-3 h-3" strokeWidth={2} />
                      <span>Portal Admin</span>
                    </span>
                    <span className="text-[11px] font-semibold tracking-[0.06em] uppercase text-[#7A7065]">
                      {getJakartaDateLabel()}
                    </span>
                  </div>

                  <h2 className="font-serif text-[28px] sm:text-[34px] font-normal text-[#23201D] leading-tight">
                    {getJakartaGreeting()}, Admin
                  </h2>

                  <p className="text-[12.5px] sm:text-[13.5px] text-[#605C58] max-w-xl leading-relaxed">
                    Pantau pengajuan sewa masuk, jadwal busana yang dikunci, dan ringkasan ketersediaan
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <Link
                    to="/admin/bookings"
                    className="inline-flex items-center justify-center gap-2 bg-[#8A7252] hover:bg-[#776145] text-white text-[12.5px] sm:text-[13px] font-semibold px-4 sm:px-5 py-2.5 rounded-[12px] shadow-[0_3px_10px_rgba(138,114,82,0.25)] transition"
                  >
                    <span>Tinjau Pengajuan</span>
                    <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
                  </Link>
                </div>
              </div>
            </section>

            {/* Banner Error Server */}
            {loadError && (
              <div
                role="alert"
                className="rounded-[14px] bg-rose-50 border border-rose-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <p className="text-xs text-rose-700">{loadError}</p>
                <button
                  type="button"
                  onClick={loadDashboard}
                  className="px-3.5 py-1.5 rounded-lg bg-[#8A7252] text-white text-xs font-semibold hover:bg-[#776145] transition cursor-pointer"
                >
                  Coba lagi
                </button>
              </div>
            )}

            {/* 4 Kartu Ringkasan */}
            <section className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-5">
              {statCards.map((card) => {
                const Icon = card.icon;
                return (
                  <Link
                    key={card.title}
                    to={card.to}
                    className="bg-[#FFFEFC] rounded-[16px] border border-[#E6DFD3] hover:border-[#CBBBA3] shadow-[0_4px_14px_rgba(35,32,29,0.06)] hover:shadow-[0_8px_20px_rgba(102,77,51,0.10)] p-4 sm:p-5 flex flex-col justify-between min-h-[124px] transition-all duration-200 hover:-translate-y-0.5 group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[12px] sm:text-[13px] font-medium text-[#605C58] leading-snug">
                        {card.title}
                      </span>
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${card.iconWrap}`}
                      >
                        <Icon className="w-4 h-4" strokeWidth={1.8} />
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between my-2">
                      <span className="font-serif text-[30px] sm:text-[34px] leading-none text-[#23201D] tabular-nums">
                        {loading || card.value === null ? '—' : card.value}
                      </span>
                      <ArrowRight
                        className="w-4 h-4 text-[#8A7252] opacity-75 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
                        strokeWidth={1.75}
                      />
                    </div>

                    <span className="text-[11px] sm:text-[11.5px] text-[#7A7065]">
                      {card.subtitle}
                    </span>
                  </Link>
                );
              })}
            </section>

            {/* Pengajuan Terbaru & Panel Pintasan */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
              {/* Daftar Pengajuan Terbaru */}
              <div className="lg:col-span-8">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-serif text-[22px] sm:text-[23px] font-normal text-[#23201D]">
                      Pengajuan terbaru
                    </h3>
                    <p className="text-[11.5px] text-[#7A7065]">
                      Klik pengajuan untuk melihat detail dan mencatat tindak lanjut.
                    </p>
                  </div>

                  <Link
                    to="/admin/bookings"
                    className="text-[12px] font-semibold text-[#6E5946] hover:text-[#23201D] inline-flex items-center gap-1 transition shrink-0"
                  >
                    <span>Lihat semua</span>
                    <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </Link>
                </div>

                <div className="bg-[#FFFEFC] rounded-[16px] border border-[#E6DFD3] shadow-[0_4px_14px_rgba(35,32,29,0.06)] divide-y divide-[#EAE3D7] overflow-hidden">
                  {loading ? (
                    <div className="p-5 space-y-3">
                      {[1, 2, 3].map((item) => (
                        <div
                          key={item}
                          className="h-12 rounded-xl bg-[#F3EFE8] animate-pulse"
                        />
                      ))}
                    </div>
                  ) : recentError ? (
                    <div className="py-8 px-5 text-xs text-rose-700 text-center">
                      {recentError}
                    </div>
                  ) : recentBookings.length === 0 ? (
                    <div className="py-8 px-5 text-xs text-[#7A7065] text-center">
                      Belum ada pengajuan sewa masuk.
                    </div>
                  ) : (
                    recentBookings.map((booking) => {
                      const badge = STATUS_BADGE[booking.status] ?? {
                        label: booking.status,
                        className: 'bg-[#EEE7DC] text-[#7A5E3B]',
                      };

                      return (
                        <Link
                          key={booking.id}
                          to={`/admin/bookings/${booking.id}`}
                          className="px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#FAF6F0] transition group"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-[14px] sm:text-[14.5px] font-semibold text-[#23201D] truncate">
                                {booking.customerName}
                              </p>
                              {booking.hasDuplicate && (
                                <span className="px-2 py-0.5 rounded-full bg-[#F5E8D8] text-[#8B6443] text-[10px] font-semibold shrink-0">
                                  Ganda
                                </span>
                              )}
                            </div>
                            <p className="text-[12px] text-[#7A7065] mt-0.5 truncate">
                              #{booking.id} · {booking.kebaya?.name || booking.kebaya?.code} ·{' '}
                              Pakai {formatDisplayDate(booking.useDate)}
                            </p>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            <span
                              className={`px-3 py-1 rounded-full text-[11.5px] font-medium whitespace-nowrap ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                            <ArrowRight
                              className="w-3.5 h-3.5 text-[#8A7252] opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all hidden sm:block"
                              strokeWidth={1.8}
                            />
                          </div>
                        </Link>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Kolom Kanan: Kartu Analisis + Aksi Cepat */}
              <div className="lg:col-span-4 space-y-4">
                <Link
                  to="/admin/analisis"
                  className="block rounded-[16px] bg-gradient-to-br from-[#EFE6D8] to-[#E5D9C5] hover:from-[#EAE0CF] hover:to-[#DFD1BA] border border-[#DED1BC] shadow-[0_4px_14px_rgba(102,77,51,0.08)] p-5 transition group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="w-9 h-9 rounded-xl bg-[#FFFEFC]/80 text-[#7A5E3B] flex items-center justify-center shadow-sm">
                      <BarChart2 className="w-4 h-4" strokeWidth={1.8} />
                    </span>
                    <ArrowRight
                      className="w-4 h-4 text-[#7A6447] shrink-0 group-hover:translate-x-0.5 transition-transform mt-1"
                      strokeWidth={1.8}
                    />
                  </div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#7A6447] mt-4">
                    Analisis &amp; Persediaan
                  </p>
                  <p className="font-serif text-[20px] text-[#23201D] mt-0.5 leading-snug">
                    Riwayat, prediksi &amp; ringkasan AI
                  </p>
                  <p className="text-[12px] text-[#605C58] mt-1.5">
                    Lihat busana terlaris dan estimasi pengajuan bulan depan.
                  </p>
                </Link>

                <div className="bg-[#FFFEFC] rounded-[16px] border border-[#E6DFD3] shadow-[0_4px_14px_rgba(35,32,29,0.06)] p-5 space-y-3">
                  <h4 className="font-serif text-[18px] font-normal text-[#23201D]">
                    Pintasan kelola
                  </h4>

                  <div className="space-y-2">
                    <Link
                      to="/admin/katalog"
                      className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F7F3ED] hover:bg-[#EFE7DC] text-[12.5px] font-medium text-[#342F2B] transition"
                    >
                      <span>Kelola katalog busana</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#8A7252]" strokeWidth={1.8} />
                    </Link>

                    <Link
                      to="/admin/katalog/tambah"
                      className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F7F3ED] hover:bg-[#EFE7DC] text-[12.5px] font-medium text-[#342F2B] transition"
                    >
                      <span>Tambah busana baru</span>
                      <Plus className="w-3.5 h-3.5 text-[#8A7252]" strokeWidth={1.8} />
                    </Link>

                    <Link
                      to="/admin/bookings"
                      className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F7F3ED] hover:bg-[#EFE7DC] text-[12.5px] font-medium text-[#342F2B] transition"
                    >
                      <span>Semua daftar pengajuan</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#8A7252]" strokeWidth={1.8} />
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </main>

        <div className="fixed bottom-0 inset-x-0 z-30 bg-[#F7F3ED] md:static md:bg-transparent mt-auto">
          <Footer />
        </div>
      </div>
    </div>
  );
}
