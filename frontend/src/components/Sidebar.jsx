import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart2,
  ClipboardList,
  Home,
  LayoutGrid,
  LogOut,
  X,
} from 'lucide-react';
import apiClient from '../services/api';

const NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Beranda', icon: Home },
  { to: '/admin/katalog', label: 'Katalog', icon: LayoutGrid },
  { to: '/admin/bookings', label: 'Pengajuan', icon: ClipboardList },
  { to: '/admin/analisis', label: 'Analisis', icon: BarChart2 },
];

export default function Sidebar({ open = false, onClose }) {
  const navigate = useNavigate();
  const [adminUsername, setAdminUsername] = useState('admin');

  useEffect(() => {
    let active = true;

    apiClient
      .get('/auth/me')
      .then((res) => {
        if (active && res?.data?.admin?.username) {
          setAdminUsername(res.data.admin.username);
        }
      })
      .catch(() => {
        // Error 401 ditangani oleh interceptor apiClient
      });

    return () => {
      active = false;
    };
  }, []);

  const handleClose = () => {
    if (onClose) onClose();
  };

  // Escape menutup drawer di HP; di desktop sidebar adalah panel tetap, jadi dibiarkan
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && window.matchMedia('(max-width: 767px)').matches) {
        onClose?.();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    navigate('/admin/login');
  };

  const navLinkClass = ({ isActive }) =>
    `w-full flex items-center justify-between md:justify-center px-3.5 py-2.5 rounded-xl text-[13.5px] transition ${
      isActive
        ? 'bg-[#EEE7DC] text-[#6E5946] font-medium shadow-[0_2px_6px_rgba(35,32,29,0.07)]'
        : 'text-[#342F2B] hover:bg-[#F5EFE6]'
    }`;

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between bg-[#FFFEFC]">
      <div className="flex-1 min-h-0 overflow-y-auto">
        {/* Bagian Atas Sidebar */}
        <div className="px-5 pt-5 pb-6 flex items-start justify-between md:px-0 md:justify-center">
          <img
            src="/assets/logo-ag-transparent.png"
            width={867}
            height={680}
            alt="AG By Arie Gunarti"
            className="w-[74px] md:w-10 h-auto object-contain select-none [filter:drop-shadow(0_2px_3px_rgba(0,0,0,0.2))]"
          />
          {/* Di desktop sidebar ditutup lewat tombol garis tiga di Navbar, jadi tombol ini disembunyikan */}
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup menu"
            className="w-9 h-9 rounded-xl bg-[#EEE7DC] hover:bg-[#E4DACB] text-[#39342F] flex md:hidden items-center justify-center shadow-[0_2px_6px_rgba(35,32,29,0.08)] transition cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        {/* Label Menu */}
        <p className="px-5 mb-2.5 text-xs font-semibold text-[#7A7065] md:hidden">
          Menu utama
        </p>

        {/* Daftar Menu */}
        <nav className="px-3 pb-4 space-y-1.5">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={handleClose}
              title={label}
              className={navLinkClass}
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-3">
                    <Icon
                      className={`w-[17px] h-[17px] ${
                        isActive ? 'text-[#8A7252]' : 'text-[#8E8479]'
                      }`}
                      strokeWidth={1.75}
                    />
                    <span className="md:sr-only">{label}</span>
                  </span>
                  {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#8A7252] md:hidden" />}
                </>
              )}
            </NavLink>
          ))}

          <button
            type="button"
            onClick={handleLogout}
            title="Keluar"
            className="w-full flex items-center md:justify-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] text-[#342F2B] hover:bg-[#F5EFE6] transition cursor-pointer text-left"
          >
            <LogOut className="w-[17px] h-[17px] text-[#8E8479]" strokeWidth={1.75} />
            <span className="md:sr-only">Keluar</span>
          </button>
        </nav>
      </div>

      {/* Info Admin Bawah Sidebar */}
      <div className="shrink-0 px-5 py-5 border-t border-[#EAE3D7] bg-[#FFFEFC] md:hidden">
        <p className="text-[13px] font-semibold text-[#23201D]">{adminUsername}</p>
        <p className="text-xs text-[#7A7065] mt-0.5">
          By Ariegunarti
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Backdrop Mobile saat Sidebar Terbuka */}
      {open && (
        <div
          onClick={handleClose}
          className="fixed inset-0 z-[45] bg-black/25 md:hidden"
          aria-hidden="true"
        />
      )}

      {/* Sidebar Mobile (Drawer) */}
      <aside
        className={`fixed top-0 left-0 z-50 h-dvh w-[250px] border-r border-[#EAE3D7] shadow-[4px_0_16px_rgba(35,32,29,0.12)] transform transition-[transform,visibility] duration-200 md:hidden ${
          open ? 'translate-x-0 visible' : '-translate-x-full invisible'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Sidebar Desktop: hanya ikon; nama menu tetap ada lewat title (tooltip) dan md:sr-only (pembaca layar) */}
      {open && (
        <aside className="hidden md:block w-[72px] shrink-0 border-r border-[#EAE3D7] shadow-[4px_0_16px_rgba(35,32,29,0.06)]">
          <div className="sticky top-0 h-screen">{sidebarContent}</div>
        </aside>
      )}
    </>
  );
}
