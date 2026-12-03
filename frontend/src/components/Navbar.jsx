import React from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Grid, Menu } from 'lucide-react';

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

  const customerLinkClass = ({ isActive }) =>
    `px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 ${
      isActive
        ? 'btn-ag-primary text-white shadow-sm'
        : 'text-stone-600 hover:text-charcoal-900 hover:bg-silk-100'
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
            alt="AG By Arie Gunarti"
            className="w-11 sm:w-12 h-auto object-contain select-none [filter:drop-shadow(0_2px_3px_rgba(0,0,0,0.18))]"
          />
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-silk-300 px-4 sm:px-8 py-3.5">
      <div className="max-w-6xl mx-auto flex items-center justify-between">
        {/* Brand / Logo Asli Resmi UMKM */}
        <Link to="/" className="flex items-center gap-3">
          <img
            src="/assets/logo-ag.jpg"
            alt="Logo Sewa Kebaya by Ariegunarti"
            className="w-11 h-11 rounded-xl object-contain border border-silk-300 shadow-sm bg-white p-0.5 shrink-0"
          />
          <div className="leading-tight">
            <span className="text-[9.5px] tracking-[0.25em] uppercase font-bold text-silk-700 block">
              CUSTOMER
            </span>
            <span className="font-serif font-bold text-charcoal-900 text-xl leading-tight block">
              By Arie Gunarti
            </span>
          </div>
        </Link>

        {/* Navigasi Customer */}
        <nav className="flex items-center gap-1.5 sm:gap-2">
          <NavLink to="/" end className={customerLinkClass}>
            Beranda
          </NavLink>
          <NavLink to="/katalog" className={customerLinkClass}>
            <Grid className="w-3.5 h-3.5" />
            <span>Katalog</span>
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
