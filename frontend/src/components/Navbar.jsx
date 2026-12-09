import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X, Home, Grid, BookOpen, ChevronRight } from 'lucide-react';

const ADMIN_PAGE_TITLES = {
  '/admin/dashboard': 'Beranda',
  '/admin/katalog': 'Katalog',
  '/admin/bookings': 'Pengajuan',
  '/admin/analisis': 'Analisis',
};

export default function Navbar({ sidebarOpen = false, onToggleSidebar } = {}) {
  const location = useLocation();
  const normalizedPath = location.pathname.replace(/\/+$/, '') || '/';
  const isAdminPath = normalizedPath.startsWith('/admin');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const closeButtonRef = useRef(null);
  const wasOpenRef = useRef(false);

  // Otomatis tutup drawer saat rute berpindah
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Kunci scroll body saat mobile menu terbuka
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  // Fokus masuk ke drawer saat dibuka, Escape menutup, fokus kembali ke tombol menu saat ditutup
  useEffect(() => {
    if (!mobileMenuOpen) {
      if (wasOpenRef.current) menuButtonRef.current?.focus();
      wasOpenRef.current = false;
      return undefined;
    }
    wasOpenRef.current = true;
    closeButtonRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const customerLinkClass = ({ isActive }) =>
    `px-4 py-2 rounded-xl text-xs sm:text-[13px] font-bold transition-all duration-200 flex items-center ${
      isActive
        ? 'bg-[#8A7252] text-white shadow-[0_6px_18px_rgba(89,64,38,0.15)]'
        : 'text-[#605C58] hover:text-[#23201D] hover:bg-[#FAF7F2]'
    }`;

  if (isAdminPath) {
    if (normalizedPath === '/admin/login') {
      return null;
    }

    const pageTitle = ADMIN_PAGE_TITLES[normalizedPath] || 'Admin';

    return (
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-silk-300 px-5 sm:px-8 py-3.5">
        <div className="max-w-[1220px] mx-auto flex items-center justify-between">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={sidebarOpen ? 'Tutup menu' : 'Buka menu'}
            className="w-10 h-10 rounded-xl bg-[#FFFEFC] border border-[#E4DDD1] shadow-[0_2px_6px_rgba(35,32,29,0.08)] flex items-center justify-center text-[#23201D] hover:bg-[#F5EFE6] transition cursor-pointer"
          >
            <Menu className="w-[18px] h-[18px]" strokeWidth={1.8} />
          </button>

          <h1 className="font-serif text-[26px] sm:text-[28px] font-normal text-[#23201D] tracking-[-0.01em]">
            {pageTitle}
          </h1>

          <img
            src="/assets/logo-ag-transparent.png"
            width={867}
            height={680}
            alt="AG By Arie Gunarti"
            className="w-11 sm:w-12 h-auto object-contain select-none [filter:drop-shadow(0_2px_3px_rgba(0,0,0,0.18))]"
          />
        </div>
      </header>
    );
  }

  const navItems = [
    {
      to: '/',
      label: 'Beranda',
      subtitle: 'Halaman utama & alur sewa',
      icon: Home,
    },
    {
      to: '/katalog',
      label: 'Katalog Koleksi',
      subtitle: 'Kebaya, kemeja couple & cek tanggal',
      icon: Grid,
    },
    {
      to: '/panduan-sewa',
      label: 'Panduan Sewa',
      subtitle: 'Ketentuan, fitting & alur',
      icon: BookOpen,
    },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-white border-b border-[#F0E1D2] px-4 sm:px-8 py-3 transition-all">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {/* Tombol Hamburger di Kiri untuk Layar HP (Sesuai Figcraft Header HP) */}
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-expanded={mobileMenuOpen}
              className="sm:hidden w-11 h-11 rounded-xl hover:bg-[#FAF7F2] active:scale-95 transition-all flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8A7252] shrink-0"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5 text-[#6E5946]" />
            </button>

            {/* Brand / Logo Asli Resmi UMKM */}
            <Link to="/" className="flex items-center gap-3 group">
              <img
                src="/assets/logo-ag-transparent.png"
            width={867}
            height={680}
                alt="Logo Sewa Kebaya by Ariegunarti"
                className="w-11 sm:w-12 h-auto object-contain select-none [filter:drop-shadow(0_2px_3px_rgba(0,0,0,0.18))] shrink-0 transition-transform group-hover:scale-105"
              />
              <div className="leading-tight">
                <span className="font-serif font-bold text-[#23201D] text-[19px] sm:text-xl leading-tight block">
                  By Ariegunarti
                </span>
              </div>
            </Link>
          </div>

          {/* Navigasi Desktop (Tampil di sm / tablet ke atas) */}
          <nav className="hidden sm:flex items-center gap-2">
            <NavLink to="/" end className={customerLinkClass}>
              Beranda
            </NavLink>
            <NavLink to="/katalog" className={customerLinkClass}>
              Katalog
            </NavLink>
            <NavLink to="/panduan-sewa" className={customerLinkClass}>
              Panduan sewa
            </NavLink>
          </nav>
        </div>
      </header>

      {/* Mobile Drawer / Sidebar Overlay - Kiri sesuai Figcraft Panel navigasi HP */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[100] sm:hidden">
          <div
            className="fixed inset-0 bg-black/50 transition-opacity duration-300"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />

          <aside
            className="fixed inset-y-0 left-0 w-[85vw] max-w-[320px] bg-[#FCFAF7] border-r border-[#EADFD2] shadow-2xl flex flex-col justify-between z-[101] overflow-y-auto px-6 pt-8 pb-6"
            role="dialog"
            aria-modal="true"
            aria-label="Menu Navigasi Mobile"
          >
            <div className="space-y-8">
              {/* Header Drawer */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/assets/logo-ag-transparent.png"
            width={867}
            height={680}
                    alt="Logo Sewa Kebaya by Ariegunarti"
                    className="w-12 h-auto object-contain select-none [filter:drop-shadow(0_2px_3px_rgba(0,0,0,0.18))] shrink-0"
                  />
                  <div>
                    <span className="font-serif font-bold text-lg text-[#23201D] block leading-tight">
                      By Ariegunarti
                    </span>
                  </div>
                </div>

                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-8 h-8 rounded-xl border border-[#EADFD2] bg-white text-[#6E5946] hover:bg-[#FAF7F2] flex items-center justify-center transition active:scale-95 shrink-0"
                  aria-label="Tutup menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Menu Navigasi */}
              <div className="space-y-3">
                <p className="text-xs font-bold text-[#605C58]">
                  Navigasi
                </p>

                <nav className="space-y-3">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.to === '/'}
                        className={({ isActive }) =>
                          `group flex items-center justify-between p-3.5 rounded-2xl transition-all duration-200 ${
                            isActive
                              ? 'bg-[#6E5946] text-white shadow-sm'
                              : 'bg-white hover:bg-[#FAF7F2] text-[#23201D] border border-[#EADFD2]'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <div className="flex items-center gap-3.5">
                              <div
                                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                                  isActive
                                    ? 'bg-[#927D69] text-white'
                                    : 'bg-[#F5EDE3] text-[#6E5946]'
                                }`}
                              >
                                <Icon className="w-5 h-5" />
                              </div>
                              <div className="text-left">
                                <span
                                  className={`text-sm font-bold block leading-snug ${
                                    isActive ? 'text-white' : 'text-[#23201D]'
                                  }`}
                                >
                                  {item.label}
                                </span>
                                <span
                                  className={`text-xs block leading-tight mt-0.5 ${
                                    isActive ? 'text-[#F4EDE6]' : 'text-[#605C58]'
                                  }`}
                                >
                                  {item.subtitle}
                                </span>
                              </div>
                            </div>

                            <ChevronRight
                              className={`w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                                isActive ? 'text-white' : 'text-[#7A6549]'
                              }`}
                            />
                          </>
                        )}
                      </NavLink>
                    );
                  })}
                </nav>
              </div>

              {/* Box Info Sewa Tanpa Repot */}
              <div className="p-5 rounded-2xl bg-white border border-[#EADFD2] space-y-2">
                <h3 className="font-sans text-sm font-bold text-[#6E5946]">
                  Sewa Tanpa Repot
                </h3>
                <p className="text-xs text-[#605C58] leading-relaxed">
                  Pilih kebaya atau kemeja couple, cek tanggal acara, lalu ajukan sewa dengan mudah.
                </p>
              </div>
            </div>

            {/* Copyright Sidebar */}
            <div className="pt-6 text-[11px] text-[#605C58]">
              Sewa Kebaya By Ariegunarti &copy; 2026
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
