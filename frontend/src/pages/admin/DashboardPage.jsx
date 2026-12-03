import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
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

function getJakartaDateLabel() {
  return new Intl.DateTimeFormat('id-ID', {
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
          apiClient.get('/admin/bookings', { params: { limit: 2 } }),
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

  return (
    <div className="min-h-screen flex bg-[#F7F3ED] text-[#23201D]">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <Navbar
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        />

        <main className="flex-1 w-full max-w-[1220px] mx-auto px-5 sm:px-8 pt-6 pb-28 md:pb-10">
          <div className="space-y-7">
      {/* Tanggal & Sapaan */}
      <div>
        <p className="text-[11px] font-semibold tracking-[0.05em] uppercase text-[#7A7065]">
          {getJakartaDateLabel()}
        </p>
        <h2 className="font-serif text-[28px] sm:text-[32px] font-normal text-[#23201D] mt-1 leading-tight">
          {getJakartaGreeting()}, Admin
        </h2>
      </div>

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
        <Link
          to="/admin/bookings"
          className="bg-[#FFFEFC] rounded-[14px] border border-[#E6DFD3] hover:border-[#D3C7B4] shadow-[0_2px_8px_rgba(35,32,29,0.07)] p-4 sm:px-5 sm:py-4 flex flex-col justify-between min-h-[108px] transition group"
        >
          <span className="text-[12px] sm:text-[13px] text-[#7A7065]">
            Pengajuan menunggu
          </span>
          <div className="flex items-center justify-between my-1.5">
            <span className="font-serif text-[28px] sm:text-[30px] leading-none text-[#23201D]">
              {loading || stats.pending === null ? '—' : stats.pending}
            </span>
            <ArrowRight
              className="w-4 h-4 text-[#8A7252] group-hover:translate-x-0.5 transition-transform"
              strokeWidth={1.75}
            />
          </div>
          <span className="text-[11px] sm:text-[11.5px] text-[#7A7065]">Belum DP</span>
        </Link>

        <div className="bg-[#FFFEFC] rounded-[14px] border border-[#E6DFD3] shadow-[0_2px_8px_rgba(35,32,29,0.07)] p-4 sm:px-5 sm:py-4 flex flex-col justify-between min-h-[108px]">
          <span className="text-[12px] sm:text-[13px] text-[#7A7065]">
            Pengajuan ganda
          </span>
          <span className="font-serif text-[28px] sm:text-[30px] leading-none text-[#23201D] my-1.5">
            {loading || stats.duplicate === null ? '—' : stats.duplicate}
          </span>
          <span className="text-[11px] sm:text-[11.5px] text-[#7A7065]">
            berpotensi double booking
          </span>
        </div>

        <div className="bg-[#FFFEFC] rounded-[14px] border border-[#E6DFD3] shadow-[0_2px_8px_rgba(35,32,29,0.07)] p-4 sm:px-5 sm:py-4 flex flex-col justify-between min-h-[108px]">
          <span className="text-[12px] sm:text-[13px] text-[#7A7065]">
            Pengajuan aktif
          </span>
          <span className="font-serif text-[28px] sm:text-[30px] leading-none text-[#23201D] my-1.5">
            {loading || stats.active === null ? '—' : stats.active}
          </span>
          <span className="text-[11px] sm:text-[11.5px] text-[#7A7065]">
            pengajuan sedang berjalan
          </span>
        </div>

        <Link
          to="/admin/katalog"
          className="bg-[#FFFEFC] rounded-[14px] border border-[#E6DFD3] hover:border-[#D3C7B4] shadow-[0_2px_8px_rgba(35,32,29,0.07)] p-4 sm:px-5 sm:py-4 flex flex-col justify-between min-h-[108px] transition"
        >
          <span className="text-[12px] sm:text-[13px] text-[#7A7065]">
            Koleksi kebaya
          </span>
          <span className="font-serif text-[28px] sm:text-[30px] leading-none text-[#23201D] my-1.5">
            {loading || stats.kebayaCount === null ? '—' : stats.kebayaCount}
          </span>
          <span className="text-[11px] sm:text-[11.5px] text-[#7A7065]">
            jumlah katalog
          </span>
        </Link>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Daftar Pengajuan Terbaru */}
        <div className="lg:col-span-8">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-[21px] sm:text-[22px] font-normal text-[#23201D]">
              Pengajuan terbaru
            </h3>
            <Link
              to="/admin/bookings"
              className="text-[12px] font-medium text-[#6E5946] hover:text-[#23201D] flex items-center gap-1 transition"
            >
              <span>Lihat semua</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </Link>
          </div>

          <div className="mt-3 bg-[#FFFEFC] rounded-[14px] border border-[#E6DFD3] shadow-[0_2px_8px_rgba(35,32,29,0.07)] px-5 py-1 divide-y divide-[#EAE3D7]">
            {loading ? (
              <div className="py-6 text-xs text-[#7A7065] text-center">
                Memuat pengajuan terbaru...
              </div>
            ) : recentError ? (
              <div className="py-6 text-xs text-rose-700 text-center">
                {recentError}
              </div>
            ) : recentBookings.length === 0 ? (
              <div className="py-6 text-xs text-[#7A7065] text-center">
                Belum ada pengajuan sewa masuk.
              </div>
            ) : (
              recentBookings.map((booking) => {
                const badge = STATUS_BADGE[booking.status] ?? {
                  label: booking.status,
                  className: 'bg-[#EEE7DC] text-[#7A5E3B]',
                };
                return (
                  <div
                    key={booking.id}
                    className="py-3.5 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-[#23201D] truncate">
                        {booking.customerName}
                      </p>
                      <p className="text-[12px] text-[#7A7065] mt-0.5 truncate">
                        #{booking.id} · {booking.kebaya?.name || booking.kebaya?.code}
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-[11.5px] font-medium whitespace-nowrap shrink-0 ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Kartu Analisis & Persediaan */}
        <div className="lg:col-span-4 lg:mt-[38px]">
          <Link
            to="/admin/analisis"
            className="block bg-[#EEE7DC] hover:bg-[#E7DEC9] rounded-[14px] border border-[#E2D9CB] shadow-[0_2px_8px_rgba(35,32,29,0.06)] px-5 py-4 transition group"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11.5px] text-[#7A7065]">
                  Analisis dan persediaan
                </p>
                <p className="text-[14px] sm:text-[14.5px] font-medium text-[#23201D] mt-1">
                  Riwayat, prediksi &amp; ringkasan AI
                </p>
              </div>
              <ArrowRight
                className="w-4 h-4 text-[#7A6447] shrink-0 group-hover:translate-x-0.5 transition-transform"
                strokeWidth={1.75}
              />
            </div>
          </Link>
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
