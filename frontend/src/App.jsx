import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

// Halaman Customer
import HomePage from './pages/customer/HomePage';
import CatalogPage from './pages/customer/CatalogPage';
import PanduanSewaPage from './pages/customer/PanduanSewaPage';

// Halaman Admin
import LoginPage from './pages/admin/LoginPage';
import DashboardPage from './pages/admin/DashboardPage';
import KatalogAdminPage from './pages/admin/KatalogAdminPage';
import TambahKatalogPage from './pages/admin/TambahKatalogPage';
import EditKatalogPage from './pages/admin/EditKatalogPage';
import PengajuanAdminPage from './pages/admin/PengajuanAdminPage';
import DetailPengajuanPage from './pages/admin/DetailPengajuanPage';
import AnalisisAdminPage from './pages/admin/AnalisisAdminPage';

import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  const location = useLocation();
  const normalizedPath = location.pathname.replace(/\/+$/, '') || '/';
  const isLoginRoute = normalizedPath === '/admin/login';
  const isAdminRoute = normalizedPath === '/admin' || normalizedPath.startsWith('/admin/');
  const hasAdminToken = Boolean(localStorage.getItem('admin_token'));

  if (isAdminRoute && !isLoginRoute && !hasAdminToken) {
    return <Navigate to="/admin/login" replace />;
  }

  if (
    isLoginRoute ||
    normalizedPath === '/admin/dashboard' ||
    normalizedPath === '/admin/katalog' ||
    normalizedPath === '/admin/katalog/tambah' ||
    /^\/admin\/katalog\/[^/]+\/ubah$/.test(normalizedPath) ||
    normalizedPath === '/admin/bookings' ||
    /^\/admin\/bookings\/[^/]+$/.test(normalizedPath) ||
    normalizedPath === '/admin/analisis' ||
    normalizedPath === '/admin'
  ) {
    return (
      <Routes>
        <Route path="/admin/login" element={<LoginPage />} />
        <Route path="/admin/dashboard" element={<DashboardPage />} />
        <Route path="/admin/katalog" element={<KatalogAdminPage />} />
        <Route path="/admin/katalog/tambah" element={<TambahKatalogPage />} />
        <Route path="/admin/katalog/:id/ubah" element={<EditKatalogPage />} />
        <Route path="/admin/bookings" element={<PengajuanAdminPage />} />
        <Route path="/admin/bookings/:id" element={<DetailPengajuanPage />} />
        <Route path="/admin/analisis" element={<AnalisisAdminPage />} />
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
      </Routes>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#FAF7F2]">
      <Navbar />
      
      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 md:p-8">
        <Routes>
          {/* Rute Halaman Customer */}
          <Route path="/" element={<HomePage />} />
          <Route path="/katalog" element={<CatalogPage />} />
          <Route path="/panduan-sewa" element={<PanduanSewaPage />} />

          {/* Rute Dasar Admin */}
          <Route path="/admin/login" element={<LoginPage />} />
          <Route path="/admin/dashboard" element={<DashboardPage />} />
          <Route path="/admin/katalog" element={<KatalogAdminPage />} />
          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />

          {/* Fallback 404 */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <Footer />
    </div>
  );
}
