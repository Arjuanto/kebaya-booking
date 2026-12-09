import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, BarChart2, Calendar, ChevronDown, Loader2, Package, Sparkles, TrendingUp, X } from 'lucide-react';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';
import Footer from '../../components/Footer';
import apiClient from '../../services/api';

const BULAN_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const BULAN_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

function getNextJakartaMonth() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(new Date());

  const year = Number(parts.find((p) => p.type === 'year')?.value || 2026);
  const month = Number(parts.find((p) => p.type === 'month')?.value || 1);
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  return `${nextYear}-${String(nextMonth).padStart(2, '0')}`;
}

function getMonthOptions(baseMonth) {
  const [baseYear, baseM] = baseMonth.split('-').map(Number);
  const options = [];
  for (let offset = -1; offset <= 3; offset += 1) {
    const d = new Date(Date.UTC(baseYear, baseM - 1 + offset, 1));
    const value = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    options.push({
      value,
      label: formatMonthLong(value),
    });
  }
  return options;
}

function formatMonthLong(yyyyMm) {
  if (!yyyyMm) return '—';
  const [year, month] = String(yyyyMm).split('-').map(Number);
  if (!BULAN_ID[month - 1]) return String(yyyyMm);
  return `${BULAN_ID[month - 1]} ${year}`;
}

function formatPeriodRange(period) {
  if (!period?.from || !period?.to) return null;
  const [fromYear, fromMonth] = String(period.from).split('-').map(Number);
  const [toYear, toMonth] = String(period.to).split('-').map(Number);
  const fromLabel = BULAN_SHORT_ID[fromMonth - 1];
  const toLabel = BULAN_SHORT_ID[toMonth - 1];
  if (!fromLabel || !toLabel) return `${period.from} – ${period.to}`;
  if (fromYear === toYear) {
    return `${fromLabel}–${toLabel} ${toYear}`;
  }
  return `${fromLabel} ${fromYear}–${toLabel} ${toYear}`;
}

function formatDataSourceLabel(dataSource) {
  if (dataSource === 'asli') return 'Data asli';
  if (dataSource === 'contoh') return 'Data contoh';
  if (dataSource === 'campuran') return 'Data campuran';
  return null;
}

function formatDataSourceFooter(dataSource) {
  if (dataSource === 'asli') return 'Data asli pemesanan UMKM';
  if (dataSource === 'campuran') return 'Data campuran · sebagian data contoh';
  if (dataSource === 'contoh') return 'Data contoh · bukan transaksi sebenarnya';
  return 'Sumber data belum tersedia';
}

function formatTimestamp(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(d);
}

export default function AnalisisAdminPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const defaultTargetMonth = useMemo(() => getNextJakartaMonth(), []);
  const monthOptions = useMemo(
    () => getMonthOptions(defaultTargetMonth),
    [defaultTargetMonth]
  );

  const [targetMonth, setTargetMonth] = useState(defaultTargetMonth);
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState('');

  const [prediction, setPrediction] = useState(null);
  const [predictionLoading, setPredictionLoading] = useState(true);
  const [predictionError, setPredictionError] = useState('');

  const [latestSummary, setLatestSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [isFallbackSummary, setIsFallbackSummary] = useState(false);
  const [generatingSummary, setGeneratingSummary] = useState(false);
  const [summaryError, setSummaryError] = useState('');

  // History modal
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [historyList, setHistoryList] = useState([]);

  const loadAnalyticsAndSummary = useCallback(async () => {
    setAnalyticsLoading(true);
    setAnalyticsError('');
    setSummaryLoading(true);
    setSummaryError('');
    setIsFallbackSummary(false);

    const [analyticsRes, summaryRes] = await Promise.allSettled([
      apiClient.get('/admin/analytics'),
      apiClient.get('/admin/ai-summaries/latest'),
    ]);

    if (analyticsRes.status === 'fulfilled') {
      setAnalytics(analyticsRes.value?.data ?? null);
    } else {
      setAnalytics(null);
      setAnalyticsError(
        analyticsRes.reason?.message || 'Data analisis riwayat belum tersedia.'
      );
    }
    setAnalyticsLoading(false);

    if (summaryRes.status === 'fulfilled') {
      setLatestSummary(summaryRes.value?.data ?? null);
    } else if (summaryRes.reason?.code === 'NOT_FOUND') {
      // 404 pada /latest adalah keadaan normal saat belum ada ringkasan berhasil
      setLatestSummary(null);
    } else {
      setLatestSummary(null);
      if (summaryRes.reason?.message) {
        setSummaryError(summaryRes.reason.message);
      }
    }
    setSummaryLoading(false);
  }, []);

  const loadPrediction = useCallback(async (month) => {
    setPredictionLoading(true);
    setPredictionError('');
    try {
      const res = await apiClient.get('/admin/predictions', {
        params: { targetMonth: month },
      });
      setPrediction(res?.data ?? null);
    } catch (err) {
      setPrediction(null);
      setPredictionError(err?.message || 'Prediksi sedang tidak tersedia.');
    } finally {
      setPredictionLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalyticsAndSummary();
  }, [loadAnalyticsAndSummary]);

  useEffect(() => {
    loadPrediction(targetMonth);
  }, [targetMonth, loadPrediction]);

  const handleRefreshAll = () => {
    loadAnalyticsAndSummary();
    loadPrediction(targetMonth);
  };

  const handleGenerateSummary = async () => {
    if (generatingSummary) return;
    setGeneratingSummary(true);
    setSummaryError('');
    setIsFallbackSummary(false);
    try {
      const res = await apiClient.post('/admin/ai-summaries', { targetMonth });
      if (res?.data) {
        setLatestSummary(res.data);
        setIsFallbackSummary(false);
      }
    } catch (err) {
      setSummaryError(err?.message || 'Gagal membuat ringkasan AI.');
      const fallback = err?.data?.lastSummary ?? null;
      if (fallback) {
        setLatestSummary((prev) => ({
          ...fallback,
          input:
            fallback.input ??
            (prev?.id && prev.id === fallback.id ? prev.input : undefined),
        }));
        setIsFallbackSummary(true);
      } else {
        setLatestSummary(null);
        setIsFallbackSummary(false);
      }
    } finally {
      setGeneratingSummary(false);
    }
  };

  const openHistoryModal = async () => {
    setHistoryOpen(true);
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const res = await apiClient.get('/admin/ai-summaries', {
        params: { page: 1, limit: 15 },
      });
      setHistoryList(res?.data?.summaries ?? []);
    } catch (err) {
      setHistoryError(err?.message || 'Gagal memuat riwayat ringkasan.');
    } finally {
      setHistoryLoading(false);
    }
  };

  const periodText = formatPeriodRange(analytics?.period);
  const analyticsSourceLabel = formatDataSourceLabel(analytics?.dataSource);
  const analyticsSourceBadgeClass =
    analytics?.dataSource === 'asli'
      ? 'bg-[#DCEAE2] border-[#BBD6C7] text-[#2F684E]'
      : 'bg-[#FFFEFC] border-[#E6DFD3] text-[#6E5946]';

  const busyPeriods = analytics?.busyPeriods ?? [];
  const topKebaya = analytics?.topKebaya ?? [];
  const recommendations =
    analytics?.dataSource === 'asli' ? analytics?.recommendations ?? [] : [];

  const validPrediction =
    Boolean(prediction) &&
    prediction.sizeBreakdown !== 'tiruan' &&
    prediction.totalPredicted !== null &&
    prediction.totalPredicted !== undefined;
  const predictedCount = validPrediction
    ? Math.round(Number(prediction.totalPredicted))
    : null;
  const maeRaw = prediction?.model?.maeValidasi;
  const maeValue =
    validPrediction &&
    maeRaw !== null &&
    maeRaw !== undefined &&
    Number.isFinite(Number(maeRaw))
      ? Math.round(Number(maeRaw))
      : null;
  const predictionSourceLabel = formatDataSourceLabel(prediction?.dataSource);
  const sizePredictions = Array.isArray(prediction?.predictions)
    ? prediction.predictions.filter(
        (item) => String(item?.size || '').trim().toUpperCase() !== 'TOTAL'
      )
    : [];

  return (
    <div className="min-h-screen flex bg-[#F7F3ED] text-[#23201D]">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <Navbar
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        />

        <main className="flex-1 w-full max-w-[1220px] mx-auto px-5 sm:px-8 pt-6 pb-28 md:pb-10">
          {/* Header Banner Analisis */}
          <section className="rounded-[20px] bg-gradient-to-br from-[#FFFEFC] via-[#FFFAF4] to-[#F2E9DC] border border-[#E6DFD3] shadow-[0_8px_24px_rgba(102,77,51,0.08)] p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEE7DC] text-[#7A5E3B] text-[10.5px] font-semibold tracking-[0.08em] uppercase">
                    <BarChart2 className="w-3 h-3" strokeWidth={2} />
                    <span>Analisis &amp; Prediksi</span>
                  </span>
                  {analyticsSourceLabel && (
                    <span
                      className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold tracking-[0.02em] ${analyticsSourceBadgeClass}`}
                    >
                      {analyticsSourceLabel}
                    </span>
                  )}
                </div>

                <h2 className="font-serif text-[25px] sm:text-[28px] font-normal text-[#23201D] leading-tight">
                  Riwayat dan perkiraan pengajuan
                </h2>
                <p className="text-[12.5px] text-[#605C58]">
                  {periodText
                    ? `Periode analisis: ${periodText}`
                    : analyticsLoading
                      ? 'Memuat periode analisis...'
                      : 'Periode analisis belum tersedia'}
                </p>
              </div>
            </div>
          </section>

          {/* Baris 1: Riwayat Pengajuan + Perkiraan Bulan Berikutnya */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-5 items-stretch">
            {/* Kartu Riwayat Pengajuan */}
            <div className="lg:col-span-5 bg-[#FFFEFC] rounded-[16px] border border-[#E6DFD3] shadow-[0_4px_14px_rgba(35,32,29,0.06)] p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-serif text-[20px] sm:text-[21px] font-normal text-[#23201D]">
                    Riwayat pengajuan
                  </h3>
                  <span className="w-8 h-8 rounded-xl bg-[#EEE7DC] text-[#7A5E3B] flex items-center justify-center shrink-0">
                    <Calendar className="w-4 h-4" strokeWidth={1.8} />
                  </span>
                </div>

                {analyticsLoading ? (
                  <div className="mt-4 space-y-3 animate-pulse">
                    <div className="h-4 bg-[#EFE8DD] rounded w-full" />
                    <div className="h-4 bg-[#EFE8DD] rounded w-5/6" />
                    <div className="h-4 bg-[#EFE8DD] rounded w-4/5" />
                  </div>
                ) : analyticsError || busyPeriods.length === 0 ? (
                  <p className="text-xs text-[#7A7065] mt-4">
                    {analyticsError || 'Belum ada data riwayat pengajuan.'}
                  </p>
                ) : (
                  <div className="mt-4 divide-y divide-[#F0E9DE]">
                    {busyPeriods.map((item, idx) => (
                      <div
                        key={`${item.month || item.label}-${idx}`}
                        className="py-2.5 flex items-center justify-between gap-4 text-[13px]"
                      >
                        <span className="text-[#5C5349]">
                          {item.label || formatMonthLong(item.month)}
                        </span>
                        <span className="text-[#23201D] font-semibold tabular-nums shrink-0">
                          {item.count} pengajuan
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <p className="mt-5 pt-3 border-t border-[#F0E9DE] text-[11px] text-[#7A7065]">
                {analytics?.dataSource
                  ? formatDataSourceFooter(analytics.dataSource)
                  : 'Menunggu hasil analisis'}
              </p>
            </div>

            {/* Kartu Perkiraan Bulan Berikutnya */}
            <div className="lg:col-span-7 bg-[#FFFEFC] rounded-[16px] border border-[#E6DFD3] shadow-[0_4px_14px_rgba(35,32,29,0.06)] p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-serif text-[20px] sm:text-[21px] font-normal text-[#23201D]">
                    Perkiraan bulan berikutnya
                  </h3>
                  <span className="w-8 h-8 rounded-xl bg-[#DCEAE2] text-[#2F684E] flex items-center justify-center shrink-0">
                    <TrendingUp className="w-4 h-4" strokeWidth={1.8} />
                  </span>
                </div>

                {/* Pemilih Bulan Target */}
                <div className="mt-3.5">
                  <label htmlFor="target-month-select" className="sr-only">
                    Pilih bulan perkiraan
                  </label>
                  <div className="relative">
                    <select
                      id="target-month-select"
                      value={targetMonth}
                      onChange={(e) => setTargetMonth(e.target.value)}
                      className="w-full appearance-none rounded-[12px] bg-[#8A7252] hover:bg-[#776145] text-white text-center text-[13px] font-semibold py-2.5 px-10 shadow-[0_3px_10px_rgba(138,114,82,0.22)] outline-none transition cursor-pointer"
                    >
                      {monthOptions.map((opt) => (
                        <option
                          key={opt.value}
                          value={opt.value}
                          className="bg-[#FFFEFC] text-[#23201D]"
                        >
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="w-4 h-4 text-white absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      strokeWidth={1.8}
                    />
                  </div>
                </div>

                {predictionLoading ? (
                  <div className="mt-4 space-y-2 animate-pulse">
                    <div className="h-7 w-48 bg-[#EFE8DD] rounded" />
                    <div className="h-4 w-64 bg-[#EFE8DD] rounded" />
                  </div>
                ) : validPrediction ? (
                  <div className="mt-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-medium text-amber-800">
                      Perkiraan awal: data masih terbatas
                    </span>
                    <p className="font-serif text-[28px] sm:text-[32px] font-normal text-[#23201D] leading-tight mt-2">
                      Sekitar {predictedCount} pengajuan
                    </p>
                    {maeValue !== null && (
                      <p className="text-[12.5px] text-[#5C5349] mt-1.5">
                        Rata-rata meleset sekitar {maeValue} pemesanan per minggu
                      </p>
                    )}
                    {prediction.sizeBreakdown !== 'tidak_tersedia' &&
                      sizePredictions.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {sizePredictions.map((item) => (
                            <span
                              key={item.size}
                              className="px-2.5 py-1 rounded-lg bg-[#F7F3ED] border border-[#E6DFD3] text-[11.5px] text-[#5C4934]"
                            >
                              Ukuran {item.size}:{' '}
                              <span className="font-semibold text-[#23201D]">
                                {Math.round(Number(item.predictedCount ?? 0))}
                              </span>
                            </span>
                          ))}
                        </div>
                      )}
                    {predictionSourceLabel && (
                      <p className="text-[11.5px] text-[#7A7065] mt-3">
                        Sumber data:{' '}
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full font-semibold ${
                            prediction.dataSource === 'asli'
                              ? 'bg-[#DCEAE2] text-[#2F684E]'
                              : 'bg-[#EEE7DC] text-[#5C4934]'
                          }`}
                        >
                          {predictionSourceLabel}
                        </span>
                      </p>
                    )}
                  </div>
                ) : (
                  <div
                    role="alert"
                    className="mt-4 rounded-[12px] bg-amber-50 border border-amber-200 px-4 py-3 text-[12.5px] text-amber-800"
                  >
                    {predictionError || 'Prediksi sedang tidak tersedia.'}
                  </div>
                )}
              </div>

              {/* Catatan Model */}
              <div className="mt-4 rounded-[12px] bg-[#F5EFE6] border border-[#E5DDD0] px-4 py-3 text-[11.5px] leading-relaxed">
                <p className="font-semibold text-[#5C4934]">Catatan model</p>
                <p className="text-[#7A7065] mt-1">
                  Perkiraan, bukan jaminan.
                </p>
                {prediction?.note && (
                  <p className="text-[#5C4934] mt-1.5 font-medium">
                    {prediction.note}
                  </p>
                )}
                {validPrediction && prediction.dataSource !== 'asli' && (
                  <p className="text-[#7A7065] mt-1">
                    Data contoh tidak menghasilkan rekomendasi.
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Baris 2: Kebaya Terlaris + Rekomendasi Persiapan Stok */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-5">
            {/* Busana / Kebaya Terlaris */}
            <div className="bg-[#FFFEFC] rounded-[16px] border border-[#E6DFD3] shadow-[0_4px_14px_rgba(35,32,29,0.06)] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-serif text-[20px] sm:text-[21px] font-normal text-[#23201D]">
                  Kebaya terlaris
                </h3>
                <span className="w-8 h-8 rounded-xl bg-[#EEE7DC] text-[#7A5E3B] flex items-center justify-center shrink-0">
                  <Award className="w-4 h-4" strokeWidth={1.8} />
                </span>
              </div>

              {analyticsLoading ? (
                <div className="mt-4 space-y-2.5 animate-pulse">
                  <div className="h-4 bg-[#EFE8DD] rounded w-full" />
                  <div className="h-4 bg-[#EFE8DD] rounded w-5/6" />
                  <div className="h-4 bg-[#EFE8DD] rounded w-4/5" />
                </div>
              ) : topKebaya.length === 0 ? (
                <p className="text-[12.5px] text-[#7A7065] mt-3.5">
                  Belum ada data busana terlaris.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-[#F0E9DE]">
                  {topKebaya.map((item, idx) => (
                    <div
                      key={`${item.code}-${idx}`}
                      className="py-2.5 flex items-center justify-between gap-4 text-[13px]"
                    >
                      <span className="text-[#5C5349] truncate">
                        <span className="inline-block w-5 text-[11px] font-semibold text-[#8A7252]">
                          #{idx + 1}
                        </span>
                        {item.name && item.name !== item.code ? `${item.code} · ${item.name}` : item.code}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F7F3ED] border border-[#E6DFD3] text-[#23201D] text-[12px] font-semibold tabular-nums shrink-0">
                        {item.count}x
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Rekomendasi Persiapan Stok */}
            <div className="bg-[#FFFEFC] rounded-[16px] border border-[#E6DFD3] shadow-[0_4px_14px_rgba(35,32,29,0.06)] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-serif text-[20px] sm:text-[21px] font-normal text-[#23201D]">
                  Rekomendasi persiapan stok
                </h3>
                <span className="w-8 h-8 rounded-xl bg-[#DCEAE2] text-[#2F684E] flex items-center justify-center shrink-0">
                  <Package className="w-4 h-4" strokeWidth={1.8} />
                </span>
              </div>

              {analyticsLoading ? (
                <div className="mt-4 space-y-2.5 animate-pulse">
                  <div className="h-4 bg-[#EFE8DD] rounded w-full" />
                  <div className="h-4 bg-[#EFE8DD] rounded w-3/4" />
                </div>
              ) : recommendations.length === 0 ? (
                <div className="mt-4 rounded-[12px] bg-[#F7F3ED] border border-[#EAE3D7] px-4 py-3 text-[12.5px] text-[#7A7065]">
                  {analytics?.dataSource && analytics.dataSource !== 'asli'
                    ? 'Data contoh tidak menghasilkan rekomendasi stok.'
                    : 'Rekomendasi hanya tersedia dari data asli.'}
                </div>
              ) : (
                <ul className="mt-4 space-y-2 text-[13px] text-[#5C5349] list-disc pl-4">
                  {recommendations.map((rec, idx) => (
                    <li key={idx}>{rec}</li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Baris 3: Ringkasan AI */}
          <section className="mt-5 rounded-[18px] bg-gradient-to-br from-[#FFFEFC] to-[#FAF5EC] border border-[#E6DFD3] shadow-[0_6px_18px_rgba(102,77,51,0.07)] p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-[#EEE7DC] text-[#7A5E3B] flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" strokeWidth={1.8} />
              </span>
              <h3 className="font-serif text-[20px] sm:text-[22px] font-normal text-[#23201D]">
                Ringkasan AI
              </h3>
            </div>

            <p className="text-[12.5px] text-[#605C58] mt-2.5 leading-relaxed">
              Buat ringkasan deskriptif dari data pada halaman ini. Data contoh tidak menghasilkan rekomendasi.
            </p>

            {summaryError && (
              <div
                role="alert"
                className="mt-3 rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-800"
              >
                {summaryError}
              </div>
            )}

            {summaryLoading ? (
              <div className="mt-4 rounded-[14px] bg-[#FFFEFC] border border-[#E6DFD3] p-4 sm:p-5 space-y-2.5 animate-pulse">
                <div className="h-4 bg-[#EFE8DD] rounded w-3/4" />
                <div className="h-4 bg-[#EFE8DD] rounded w-5/6" />
                <div className="h-4 bg-[#EFE8DD] rounded w-1/2" />
              </div>
            ) : latestSummary?.summary ? (
              <div className="mt-4 rounded-[14px] bg-[#FFFEFC] border border-[#E6DFD3] shadow-[0_2px_8px_rgba(35,32,29,0.05)] p-4 sm:p-5">
                {isFallbackSummary && (
                  <div className="mb-3 pb-2.5 border-b border-[#EFE8DD] flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800">
                      Ringkasan sebelumnya
                    </span>
                    <span className="text-[11.5px] text-[#7A7065]">
                      Pembuatan ringkasan baru gagal, menampilkan ringkasan terakhir yang tersimpan.
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                  <div className="md:col-span-8 space-y-2">
                    <p className="text-[13px] text-[#23201D] leading-relaxed whitespace-pre-line">
                      {latestSummary.summary}
                    </p>
                    {latestSummary.input?.targetMonth &&
                      latestSummary.input.targetMonth !== targetMonth && (
                        <p className="text-[11px] text-amber-800">
                          Ringkasan ini dibuat untuk{' '}
                          {formatMonthLong(latestSummary.input.targetMonth)}. Buat
                          ulang untuk {formatMonthLong(targetMonth)}.
                        </p>
                      )}
                  </div>

                  <aside className="md:col-span-4 rounded-[12px] bg-[#F7F3ED] border border-[#EAE3D7] p-3.5 space-y-2 text-[11.5px]">
                    <div>
                      <p className="text-[#7A7065]">Tanggal dibuat</p>
                      <p className="font-semibold text-[#23201D] mt-0.5">
                        {formatTimestamp(latestSummary.createdAt)}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-[#E6DFD3]">
                      <p className="text-[#7A7065]">Bulan target</p>
                      <p className="font-semibold text-[#23201D] mt-0.5">
                        {latestSummary.input?.targetMonth
                          ? formatMonthLong(latestSummary.input.targetMonth)
                          : 'Tidak tercantum'}
                      </p>
                    </div>
                  </aside>
                </div>
              </div>
            ) : !summaryError ? (
              <div className="mt-4 rounded-[14px] bg-[#FFFEFC] border border-dashed border-[#D9CEBC] p-4 sm:p-5 text-[12.5px] text-[#605C58]">
                Belum ada ringkasan AI yang dibuat. Pilih bulan perkiraan di
                bagian atas, lalu klik tombol{' '}
                <span className="font-semibold text-[#5C4934]">
                  &ldquo;Buat ringkasan&rdquo;
                </span>{' '}
                untuk membuat ringkasan pertama.
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={handleGenerateSummary}
                disabled={generatingSummary}
                className="w-full sm:w-auto sm:min-w-[220px] inline-flex items-center justify-center gap-2 bg-[#8A7252] hover:bg-[#776145] disabled:opacity-60 disabled:cursor-not-allowed text-white text-[13px] font-semibold px-6 py-3 rounded-[12px] shadow-[0_3px_10px_rgba(138,114,82,0.25)] transition cursor-pointer"
              >
                {generatingSummary && (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                )}
                <span>
                  {generatingSummary
                    ? 'Membuat ringkasan...'
                    : 'Buat ringkasan'}
                </span>
              </button>

              <button
                type="button"
                onClick={openHistoryModal}
                className="text-[12px] font-medium text-[#6E5946] hover:text-[#23201D] underline underline-offset-2 transition cursor-pointer"
              >
                Lihat riwayat ringkasan
              </button>
            </div>

            {generatingSummary && (
              <p
                role="status"
                aria-live="polite"
                className="mt-2.5 text-[11.5px] text-[#6E5946]"
              >
                Sedang memproses ringkasan AI. Mohon tunggu hingga proses
                selesai sebelum menekan tombol lagi.
              </p>
            )}
          </section>
        </main>

        <div className="fixed bottom-0 inset-x-0 z-30 bg-[#F7F3ED] md:static md:bg-transparent mt-auto">
          <Footer />
        </div>
      </div>

      {/* Modal Riwayat Ringkasan AI */}
      {historyOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/35 flex items-center justify-center p-4"
          onClick={() => setHistoryOpen(false)}
        >
          <div
            className="w-full max-w-xl max-h-[85vh] flex flex-col bg-[#FFFEFC] rounded-[18px] border border-[#E6DFD3] shadow-[0_12px_32px_rgba(35,32,29,0.2)] p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#EAE3D7]">
              <h3 className="font-serif text-[22px] text-[#23201D]">
                Riwayat ringkasan AI
              </h3>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                aria-label="Tutup riwayat ringkasan"
                className="w-8 h-8 rounded-lg bg-[#F3EFE8] hover:bg-[#E7DFD2] text-[#39342F] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.8} />
              </button>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto space-y-3 pr-1">
              {historyLoading ? (
                <p className="text-xs text-[#7A7065] text-center py-6">
                  Memuat riwayat ringkasan...
                </p>
              ) : historyError ? (
                <p className="text-xs text-rose-700 text-center py-6">{historyError}</p>
              ) : historyList.length === 0 ? (
                <p className="text-xs text-[#7A7065] text-center py-6">
                  Belum ada riwayat ringkasan AI.
                </p>
              ) : (
                historyList.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-[12px] bg-[#F7F3ED] border border-[#E6DFD3] p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#7A7065]">
                      <span>
                        {formatTimestamp(item.createdAt)}
                        {item.input?.targetMonth
                          ? ` · ${formatMonthLong(item.input.targetMonth)}`
                          : ''}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-medium ${
                          item.status === 'success'
                            ? 'bg-[#DCEAE2] text-[#2F684E]'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {item.status === 'success' ? 'Berhasil' : `Gagal (${item.errorCode})`}
                      </span>
                    </div>
                    {item.summary ? (
                      <p className="text-xs text-[#23201D] leading-relaxed">
                        {item.summary}
                      </p>
                    ) : (
                      <p className="text-xs text-[#7A7065] italic">
                        Ringkasan tidak tersedia untuk percobaan ini.
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
