import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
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
    }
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

  const handleGenerateSummary = async () => {
    setGeneratingSummary(true);
    setSummaryError('');
    try {
      const res = await apiClient.post('/admin/ai-summaries', { targetMonth });
      if (res?.data) {
        setLatestSummary(res.data);
      }
    } catch (err) {
      setSummaryError(err?.message || 'Gagal membuat ringkasan AI.');
      if (err?.data?.lastSummary) {
        setLatestSummary(err.data.lastSummary);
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
  const dataSourceBadge = analytics?.dataSource
    ? `DATA ${String(analytics.dataSource).toUpperCase()}`
    : null;

  const busyPeriods = analytics?.busyPeriods ?? [];
  const topKebaya = analytics?.topKebaya ?? [];
  const recommendations =
    analytics?.dataSource === 'asli' ? analytics?.recommendations ?? [] : [];

  const validPrediction = prediction && prediction.sizeBreakdown !== 'tiruan';
  const predictedCount = validPrediction
    ? Math.round(Number(prediction.totalPredicted ?? 0))
    : null;
  const maeValue =
    validPrediction &&
    prediction.model?.maeValidasi !== null &&
    prediction.model?.maeValidasi !== undefined
      ? Math.round(Number(prediction.model.maeValidasi))
      : null;

  return (
    <div className="min-h-screen flex bg-[#F7F3ED] text-[#23201D]">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <Navbar
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        />

        <main className="flex-1 w-full max-w-[1220px] mx-auto px-5 sm:px-8 pt-6 pb-28 md:pb-10">
          {/* Judul & Periode Halaman */}
          <div>
            <h2 className="font-serif text-[23px] sm:text-[25px] font-normal text-[#23201D] leading-tight">
              Riwayat dan perkiraan pengajuan
            </h2>
            <p className="text-[12px] text-[#7A7065] mt-1">
              {periodText
                ? `Periode: ${periodText}${dataSourceBadge ? ` · ${dataSourceBadge}` : ''}`
                : analyticsLoading
                  ? 'Memuat periode analisis...'
                  : 'Periode analisis belum tersedia'}
            </p>
          </div>

          {/* Baris 1: Riwayat Pengajuan + Perkiraan Bulan Berikutnya */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-5 items-stretch">
            {/* Kartu Riwayat Pengajuan */}
            <div className="lg:col-span-5 bg-[#FFFEFC] rounded-[16px] border border-[#E6DFD3] shadow-[0_2px_8px_rgba(35,32,29,0.07)] p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <h3 className="font-serif text-[20px] sm:text-[21px] font-normal text-[#23201D]">
                  Riwayat pengajuan
                </h3>

                {analyticsLoading ? (
                  <p className="text-xs text-[#7A7065] mt-4">
                    Memuat riwayat pengajuan...
                  </p>
                ) : analyticsError || busyPeriods.length === 0 ? (
                  <p className="text-xs text-[#7A7065] mt-4">
                    {analyticsError || 'Belum ada data riwayat pengajuan.'}
                  </p>
                ) : (
                  <div className="mt-4 space-y-3.5">
                    {busyPeriods.map((item, idx) => (
                      <div
                        key={`${item.month || item.label}-${idx}`}
                        className="flex items-center justify-between gap-4 text-[13px]"
                      >
                        <span className="text-[#5C5349]">
                          {item.label || formatMonthLong(item.month)}
                        </span>
                        <span className="text-[#23201D] font-medium tabular-nums shrink-0">
                          {item.count} pengajuan
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <p className="mt-6 pt-2 text-[11px] text-[#7A7065]">
                {analytics?.dataSource
                  ? formatDataSourceFooter(analytics.dataSource)
                  : 'Menunggu hasil analisis'}
              </p>
            </div>

            {/* Kartu Perkiraan Bulan Berikutnya */}
            <div className="lg:col-span-7 bg-[#FFFEFC] rounded-[16px] border border-[#E6DFD3] shadow-[0_2px_8px_rgba(35,32,29,0.07)] p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <h3 className="font-serif text-[20px] sm:text-[21px] font-normal text-[#23201D]">
                  Perkiraan bulan berikutnya
                </h3>

                {/* Pemilih Bulan Target */}
                <div className="mt-3">
                  <label htmlFor="target-month-select" className="sr-only">
                    Pilih bulan perkiraan
                  </label>
                  <select
                    id="target-month-select"
                    value={targetMonth}
                    onChange={(e) => setTargetMonth(e.target.value)}
                    className="w-full rounded-[10px] bg-[#8A7252] hover:bg-[#7A6347] text-white text-center text-[13px] font-semibold py-2 px-4 shadow-[0_2px_6px_rgba(35,32,29,0.12)] outline-none transition cursor-pointer"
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
                </div>

                {predictionLoading ? (
                  <p className="text-xs text-[#7A7065] mt-4">
                    Memuat perkiraan pengajuan...
                  </p>
                ) : validPrediction ? (
                  <div className="mt-4">
                    <p className="font-serif text-[26px] sm:text-[28px] font-normal text-[#23201D] leading-tight">
                      Sekitar {predictedCount} pengajuan
                    </p>
                    {maeValue !== null && (
                      <p className="text-[12.5px] text-[#5C5349] mt-1.5">
                        Rata-rata meleset ±{maeValue} pengajuan per minggu
                      </p>
                    )}
                    <p className="text-[11.5px] text-[#7A7065] mt-3">
                      Sumber data: {String(prediction.dataSource).toUpperCase()}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-[#7A7065] mt-4">
                    {predictionError || 'Prediksi sedang tidak tersedia.'}
                  </p>
                )}
              </div>

              {/* Catatan Model */}
              <div className="mt-4 rounded-[10px] bg-[#F5EFE6] border border-[#E5DDD0] px-4 py-3 text-[11.5px] leading-relaxed">
                <p className="font-medium text-[#5C5349]">Catatan model</p>
                <p className="text-[#7A7065] mt-1">
                  Perkiraan, bukan jaminan.
                  {validPrediction && prediction.note ? ` ${prediction.note}` : ''}
                </p>
                {(!validPrediction || prediction.dataSource !== 'asli') && (
                  <p className="text-[#7A7065]">
                    Data contoh tidak menghasilkan rekomendasi.
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Baris 2: Kebaya Terlaris + Rekomendasi Persiapan Stok */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-5">
            {/* Busana / Kebaya Terlaris */}
            <div className="bg-[#FFFEFC] rounded-[16px] border border-[#E6DFD3] shadow-[0_2px_8px_rgba(35,32,29,0.07)] p-5 sm:p-6">
              <h3 className="font-serif text-[20px] sm:text-[21px] font-normal text-[#23201D]">
                Kebaya terlaris
              </h3>

              {analyticsLoading ? (
                <p className="text-xs text-[#7A7065] mt-4">Memuat daftar terlaris...</p>
              ) : topKebaya.length === 0 ? (
                <p className="text-[12.5px] text-[#7A7065] mt-3.5">
                  Belum ada data busana terlaris.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {topKebaya.map((item, idx) => (
                    <div
                      key={`${item.code}-${idx}`}
                      className="flex items-center justify-between gap-4 text-[13px]"
                    >
                      <span className="text-[#5C5349] truncate">
                        {item.code} {item.name}
                      </span>
                      <span className="text-[#23201D] font-medium tabular-nums shrink-0">
                        {item.count}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Rekomendasi Persiapan Stok */}
            <div className="bg-[#FFFEFC] rounded-[16px] border border-[#E6DFD3] shadow-[0_2px_8px_rgba(35,32,29,0.07)] p-5 sm:p-6">
              <h3 className="font-serif text-[20px] sm:text-[21px] font-normal text-[#23201D]">
                Rekomendasi persiapan stok
              </h3>

              {analyticsLoading ? (
                <p className="text-xs text-[#7A7065] mt-4">Memuat rekomendasi...</p>
              ) : recommendations.length === 0 ? (
                <p className="text-[12.5px] text-[#7A7065] mt-3.5">
                  Rekomendasi hanya dari data asli.
                </p>
              ) : (
                <ul className="mt-3.5 space-y-2 text-[13px] text-[#5C5349] list-disc pl-4">
                  {recommendations.map((rec, idx) => (
                    <li key={idx}>{rec}</li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Baris 3: Ringkasan AI */}
          <section className="mt-5 bg-[#FFFEFC] rounded-[16px] border border-[#E6DFD3] shadow-[0_2px_8px_rgba(35,32,29,0.07)] p-5 sm:p-6">
            <h3 className="font-serif text-[20px] sm:text-[21px] font-normal text-[#23201D]">
              Ringkasan AI
            </h3>

            <p className="text-[12.5px] text-[#7A7065] mt-2 leading-relaxed">
              Buat ringkasan deskriptif dari data pada halaman ini.
              <br />
              Data contoh tidak menghasilkan rekomendasi.
            </p>

            {summaryError && (
              <div
                role="alert"
                className="mt-3 rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-800"
              >
                {summaryError}
              </div>
            )}

            {latestSummary?.summary && (
              <div className="mt-4 rounded-[12px] bg-[#F7F3ED] border border-[#E6DFD3] p-4 space-y-1.5">
                <p className="text-[13px] text-[#23201D] leading-relaxed">
                  {latestSummary.summary}
                </p>
                <p className="text-[11px] text-[#7A7065]">
                  Dibuat {formatTimestamp(latestSummary.createdAt)}
                  {latestSummary.input?.targetMonth
                    ? ` · Target ${formatMonthLong(latestSummary.input.targetMonth)}`
                    : ''}
                </p>
              </div>
            )}

            <div className="mt-4">
              <button
                type="button"
                onClick={handleGenerateSummary}
                disabled={generatingSummary}
                className="w-full sm:w-auto sm:min-w-[220px] bg-[#8A7252] hover:bg-[#776145] disabled:opacity-60 text-white text-[13px] font-semibold px-6 py-2.5 rounded-[10px] shadow-[0_2px_6px_rgba(35,32,29,0.12)] transition cursor-pointer"
              >
                {generatingSummary ? 'Membuat ringkasan...' : 'Buat ringkasan'}
              </button>
            </div>

            <div className="mt-3">
              <button
                type="button"
                onClick={openHistoryModal}
                className="text-[11.5px] text-[#7A7065] hover:text-[#23201D] underline underline-offset-2 transition cursor-pointer"
              >
                Lihat riwayat ringkasan
              </button>
            </div>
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
