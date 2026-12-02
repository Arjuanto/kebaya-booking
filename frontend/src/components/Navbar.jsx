import React, { useState, useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut, Home, Grid, BookOpen, FileSearch, ChevronRight } from 'lucide-react';

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const isAdminPath = location.pathname.startsWith('/admin');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  const customerLinkClass = ({ isActive }) =>
    `px-4 py-2 rounded-[14px] text-xs sm:text-[13px] font-bold transition-all duration-200 flex items-center ${
      isActive
        ? 'bg-[#8A7252] text-white shadow-[0_6px_18px_rgba(89,64,38,0.15)]'
        : 'text-[#605C58] hover:text-[#24221F] hover:bg-[#FAF7F2]'
    }`;

  const adminLinkClass = ({ isActive }) =>
    `px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
      isActive
        ? 'bg-silk-200 text-charcoal-900'
        : 'text-stone-600 hover:text-charcoal-900 hover:bg-silk-100'
    }`;

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    navigate('/admin/login');
  };

  const navItems = [
    {
      to: '/',
      label: 'Beranda',
      subtitle: 'Halaman utama & alur sewa',
      icon: Home,
    },
    {
      to: '/katalog',
      label: 'Katalog Kebaya',
      subtitle: 'Koleksi & cek ketersediaan',
      icon: Grid,
    },
    {
      to: '/panduan-sewa',
      label: 'Panduan Sewa',
      subtitle: 'Ketentuan, fitting & alur',
      icon: BookOpen,
    },
    {
      to: '/cek-status',
      label: 'Cek status pengajuan',
      subtitle: 'Pantau konfirmasi & DP',
      icon: FileSearch,
    },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-white border-b border-[#F0E1D2] px-4 sm:px-8 py-3 transition-all">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {/* Tombol Hamburger di Kiri untuk Layar HP (Sesuai Figcraft Header HP) */}
            {!isAdminPath && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="sm:hidden w-11 h-11 rounded-xl border border-[#EADFD2] bg-white hover:bg-[#FAF7F2] active:scale-95 transition-all flex items-center justify-center focus:outline-none shrink-0"
                aria-label="Buka menu navigasi"
              >
                <Menu className="w-5 h-5 text-[#78634F]" />
              </button>
            )}

            {/* Brand / Logo Asli Resmi UMKM */}
            <Link to={isAdminPath ? '/admin/dashboard' : '/'} className="flex items-center gap-3 group">
              <img
                src="/assets/logo-ag.jpg"
                alt="Logo Sewa Kebaya by Ariegunarti"
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-[14px] object-contain border border-[#E8CDB5] shadow-sm bg-white p-0.5 shrink-0 transition-transform group-hover:scale-105"
              />
              <div className="leading-tight">
                {isAdminPath && (
                  <span className="text-[9.5px] tracking-[0.25em] uppercase font-bold text-silk-700 block">
                    ADMIN
                  </span>
                )}
                <span className="font-serif font-bold text-[#24221F] text-[19px] sm:text-xl leading-tight block">
                  By Arie Gunarti
                </span>
              </div>
            </Link>
          </div>

          {/* Navigasi Desktop (Tampil di sm / tablet ke atas) */}
          <nav className="hidden sm:flex items-center gap-2">
            {!isAdminPath ? (
              <>
                <NavLink to="/" end className={customerLinkClass}>
                  Beranda
                </NavLink>
                <NavLink to="/katalog" className={customerLinkClass}>
                  Katalog
                </NavLink>
                <NavLink to="/panduan-sewa" className={customerLinkClass}>
                  Panduan sewa
                </NavLink>
                <NavLink to="/cek-status" className={customerLinkClass}>
                  Cek status
                </NavLink>
              </>
            ) : (
              <>
                {location.pathname !== '/admin/login' && (
                  <>
                    <NavLink to="/admin/dashboard" className={adminLinkClass}>
                      Dashboard
                    </NavLink>
                    <NavLink to="/admin/kebaya" className={adminLinkClass}>
                      Katalog Admin
                    </NavLink>
                    <button
                      onClick={handleLogout}
                      className="ml-2 px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-700 hover:bg-rose-50 transition flex items-center gap-1"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Keluar</span>
                    </button>
                  </>
                )}
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Mobile Drawer / Sidebar Overlay - Kiri sesuai Figcraft Panel navigasi HP */}
      {!isAdminPath && mobileMenuOpen && (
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
                    src="/assets/logo-ag.jpg"
                    alt="Logo Sewa Kebaya by Ariegunarti"
                    className="w-12 h-12 rounded-[14px] object-contain border border-[#E8CDB5] shadow-sm bg-white p-0.5 shrink-0"
                  />
                  <div>
                    <span className="font-serif font-bold text-lg text-[#24221F] block leading-tight">
                      By Arie Gunarti
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-[#78634F] font-medium block mt-0.5">
                      BOUTIQUE & RENTAL
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-8 h-8 rounded-[10px] border border-[#EADFD2] bg-white text-[#78634F] hover:bg-[#FAF7F2] flex items-center justify-center transition active:scale-95 shrink-0"
                  aria-label="Tutup menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Menu Navigasi */}
              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#605C58]">
                  NAVIGASI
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
                          `group flex items-center justify-between p-3.5 rounded-[18px] transition-all duration-200 ${
                            isActive
                              ? 'bg-[#78634F] text-white shadow-sm'
                              : 'bg-white hover:bg-[#FAF7F2] text-[#24221F] border border-[#EADFD2]'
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
                                    : 'bg-[#F5EDE3] text-[#78634F]'
                                }`}
                              >
                                <Icon className="w-5 h-5" />
                              </div>
                              <div className="text-left">
                                <span
                                  className={`text-sm font-bold block leading-snug ${
                                    isActive ? 'text-white' : 'text-[#24221F]'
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
                                isActive ? 'text-white' : 'text-[#92755B]'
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
              <div className="p-5 rounded-[18px] bg-white border border-[#EADFD2] space-y-2">
                <h3 className="font-sans text-sm font-bold text-[#78634F]">
                  Sewa Tanpa Repot
                </h3>
                <p className="text-xs text-[#605C58] leading-relaxed">
                  Pilih kebaya impian, tentukan tanggal, lalu ajukan sewa langsung tanpa perlu mendaftar akun.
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
