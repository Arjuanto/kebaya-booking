import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Plus,
  Search,
} from 'lucide-react';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';
import Footer from '../../components/Footer';
import { apiClient, API_BASE_URL } from '../../services/api';

const PAGE_SIZE = 6;

const CATEGORY_LABELS = {
  kebaya: 'Kebaya',
  kemeja_couple: 'Baju Couple',
};

function formatSizeLabel(size) {
  return size === 'ALL_SIZE' ? 'All Size' : size;
}

function formatCategoryLabel(category) {
  return CATEGORY_LABELS[category] || category;
}

function photoUrlOf(photoUrl) {
  return photoUrl ? `${API_BASE_URL.replace(/\/+$/, '')}${photoUrl}` : '';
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

function KoleksiThumbnail({ src, alt }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center text-[#A09486] bg-[#F3EFE8]">
        <ImageIcon className="w-6 h-6" strokeWidth={1.5} />
        <span className="text-[10px] mt-1">Tanpa foto</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className="w-full h-full object-cover"
    />
  );
}

export default function KatalogAdminPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [kebayaList, setKebayaList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'inactive'
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [feedbackMessage, setFeedbackMessage] = useState(
    location.state?.feedbackMessage || ''
  );

  useEffect(() => {
    if (location.state?.feedbackMessage) {
      setFeedbackMessage(location.state.feedbackMessage);
      navigate('.', { replace: true, state: null });
    }
  }, [location.state, navigate]);

  const loadKebayaList = useCallback(async () => {
    setLoading(true);
    setListError('');
    try {
      const res = await apiClient.get('/admin/kebaya');
      setKebayaList(res?.data?.kebaya ?? []);
    } catch (err) {
      setListError(err?.message || 'Gagal memuat daftar katalog busana.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadKebayaList();
  }, [loadKebayaList]);

  const counts = useMemo(() => {
    const activeCount = kebayaList.filter((item) => item.isActive).length;
    return {
      all: kebayaList.length,
      active: activeCount,
      inactive: kebayaList.length - activeCount,
    };
  }, [kebayaList]);

  const filteredKebaya = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();
    return kebayaList.filter((item) => {
      if (statusFilter === 'active' && !item.isActive) return false;
      if (statusFilter === 'inactive' && item.isActive) return false;
      if (!keyword) return true;
      return (
        item.code?.toLowerCase().includes(keyword) ||
        item.name?.toLowerCase().includes(keyword)
      );
    });
  }, [kebayaList, statusFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredKebaya.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage !== safePage) {
      setCurrentPage(safePage);
    }
  }, [currentPage, safePage]);

  const paginatedKebaya = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredKebaya.slice(start, start + PAGE_SIZE);
  }, [filteredKebaya, safePage]);

  const paginationItems = useMemo(
    () => getPaginationItems(safePage, totalPages),
    [safePage, totalPages]
  );

  return (
    <div className="min-h-screen flex bg-[#F7F3ED] text-[#23201D]">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <Navbar
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        />

        <main className="flex-1 w-full max-w-[1220px] mx-auto px-5 sm:px-8 pt-6 pb-28 md:pb-10">
          {feedbackMessage && (
            <div className="mb-4 rounded-[14px] bg-[#DCEAE2] border border-[#C3DBCD] px-4 py-3 text-xs font-medium text-[#2F684E] flex items-center justify-between gap-3">
              <span>{feedbackMessage}</span>
              <button
                type="button"
                onClick={() => setFeedbackMessage('')}
                className="text-[#2F684E] hover:opacity-75 font-semibold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          )}

          {/* Pencarian & Tombol Tambah Koleksi */}
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => navigate('/admin/katalog/tambah')}
              className="order-1 sm:order-2 inline-flex items-center justify-center gap-2 bg-[#8A7252] hover:bg-[#776145] text-white text-[13.5px] font-semibold px-5 py-3 rounded-[14px] shadow-[0_2px_8px_rgba(35,32,29,0.12)] transition cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" strokeWidth={2} />
              <span>Tambah Busana</span>
            </button>

            <div className="order-2 sm:order-1 flex-1 relative">
              <Search
                className="w-4 h-4 text-[#8E8479] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.8}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari kode / nama busana"
                aria-label="Cari kode atau nama busana"
                className="w-full bg-[#FFFEFC] border border-[#E6DFD3] rounded-[14px] shadow-[0_2px_8px_rgba(35,32,29,0.06)] pl-11 pr-4 py-3 text-[13.5px] text-[#23201D] placeholder:text-[#8E8479] outline-none focus:border-[#B6A186]"
              />
            </div>
          </div>

          {/* Filter Status */}
          <div className="grid grid-cols-3 gap-2.5 sm:flex sm:flex-wrap sm:gap-2.5 mt-4">
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all');
                setCurrentPage(1);
              }}
              className={`rounded-full px-3 sm:px-5 py-1.5 text-[12px] font-medium shadow-[0_1px_4px_rgba(35,32,29,0.06)] transition cursor-pointer text-center ${
                statusFilter === 'all'
                  ? 'bg-[#8A7252] text-white'
                  : 'bg-[#FFFEFC] text-[#6E5946] border border-[#E6DFD3] hover:bg-[#F5EFE6]'
              }`}
            >
              Semua · {counts.all}
            </button>

            <button
              type="button"
              onClick={() => {
                setStatusFilter('active');
                setCurrentPage(1);
              }}
              className={`rounded-full px-3 sm:px-5 py-1.5 text-[12px] font-medium shadow-[0_1px_4px_rgba(35,32,29,0.06)] transition cursor-pointer text-center ${
                statusFilter === 'active'
                  ? 'bg-[#2F684E] text-white'
                  : 'bg-[#E5EFE9] text-[#2F684E] hover:bg-[#D8E7DF]'
              }`}
            >
              Aktif · {counts.active}
            </button>

            <button
              type="button"
              onClick={() => {
                setStatusFilter('inactive');
                setCurrentPage(1);
              }}
              className={`rounded-full px-3 sm:px-5 py-1.5 text-[12px] font-medium shadow-[0_1px_4px_rgba(35,32,29,0.06)] transition cursor-pointer text-center ${
                statusFilter === 'inactive'
                  ? 'bg-[#6E5946] text-white'
                  : 'bg-[#EAE3D7] text-[#6E5946] hover:bg-[#E1D7C7]'
              }`}
            >
              Nonaktif · {counts.inactive}
            </button>
          </div>

          {/* Daftar Busana */}
          {loading ? (
            <div className="mt-6 bg-[#FFFEFC] rounded-[16px] border border-[#E6DFD3] p-8 text-center text-xs text-[#7A7065]">
              Memuat katalog busana...
            </div>
          ) : listError ? (
            <div className="mt-6 bg-[#FFFEFC] rounded-[16px] border border-rose-200 p-6 text-center space-y-3">
              <p className="text-xs text-rose-700">{listError}</p>
              <button
                type="button"
                onClick={loadKebayaList}
                className="px-4 py-2 rounded-xl bg-[#8A7252] text-white text-xs font-semibold hover:bg-[#776145] transition cursor-pointer"
              >
                Coba lagi
              </button>
            </div>
          ) : paginatedKebaya.length === 0 ? (
            <div className="mt-6 bg-[#FFFEFC] rounded-[16px] border border-[#E6DFD3] p-8 text-center space-y-2">
              <p className="text-sm font-medium text-[#23201D]">
                {kebayaList.length === 0
                  ? 'Belum ada busana di katalog.'
                  : 'Tidak ada busana yang sesuai dengan filter atau pencarian.'}
              </p>
              <p className="text-xs text-[#7A7065]">
                {kebayaList.length === 0
                  ? 'Klik "+ Tambah Busana" untuk menambahkan busana pertama.'
                  : 'Coba ubah kata kunci pencarian atau pilih filter lain.'}
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 mt-5">
                {paginatedKebaya.map((item) => (
                  <article
                    key={item.id}
                    className="bg-[#FFFEFC] rounded-[16px] border border-[#E6DFD3] shadow-[0_2px_8px_rgba(35,32,29,0.07)] p-3.5 sm:p-4 flex gap-4 items-stretch"
                  >
                    <div className="w-[104px] sm:w-[116px] h-[136px] sm:h-[144px] rounded-[12px] overflow-hidden bg-[#F3EFE8] shrink-0">
                      <KoleksiThumbnail
                        src={photoUrlOf(item.photoUrl)}
                        alt={item.name}
                      />
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                      <div>
                        <p className="text-[11px] font-medium tracking-[0.04em] uppercase text-[#7A7065]">
                          {item.code}
                        </p>
                        <h3 className="font-serif text-[20px] sm:text-[21px] font-normal text-[#23201D] leading-snug mt-0.5 truncate">
                          {item.name}
                        </h3>
                        <p className="text-[12.5px] text-[#7A7065] mt-1">
                          Ukuran {formatSizeLabel(item.size)}
                        </p>
                        <p className="text-[12.5px] font-semibold text-[#23201D] mt-1">
                          Kategori: {formatCategoryLabel(item.category)}
                        </p>
                      </div>

                      <div className="pt-2.5 mt-2 border-t border-[#EAE3D7] flex items-center justify-between gap-2">
                        <span className="text-[12px] font-medium text-[#6E5946]">
                          {item.isActive ? 'Aktif' : 'Nonaktif'}
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/admin/katalog/${item.id}/ubah`, {
                              state: { kebaya: item },
                            })
                          }
                          className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#6E5946] hover:text-[#23201D] transition cursor-pointer"
                        >
                          <span>Ubah</span>
                          <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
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
