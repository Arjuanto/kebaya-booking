import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import apiClient from '../../services/api';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await apiClient.post('/auth/login', { username, password });
      const token = res.data?.token;
      if (token) {
        localStorage.setItem('admin_token', token);
        navigate('/admin/dashboard');
      }
    } catch (err) {
      setError(err.message || 'Username atau password salah.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full grid grid-cols-1 md:grid-cols-12 bg-[#F7F3ED] text-[#23201D]">
      {/* Panel Kiri */}
      <aside className="hidden md:flex md:col-span-5 flex-col items-center justify-center bg-[#E6DCCC] px-10 py-12 text-center">
        <img
          src="/assets/logo-ag-transparent.png"
          alt="AG By Arie Gunarti"
          className="w-[150px] lg:w-[170px] h-auto object-contain select-none [filter:drop-shadow(0_3px_4px_rgba(0,0,0,0.22))]"
        />
        <p className="mt-7 font-serif text-[18px] leading-[1.45] text-[#60564B]">
          Kebaya untuk setiap momen istimewa.
          <br />
          Temukan koleksi yang tersedia untuk acaramu.
        </p>
      </aside>

      {/* Panel Kanan */}
      <section className="md:col-span-7 min-h-screen flex flex-col items-center gap-8 px-6 py-6 mt-5 md:px-10 md:py-8 bg-[#F7F3ED]">
        {/* Header Atas */}
        <div className="flex flex-col items-center text-center mt-0 md:mt-2">
          <img
            src="/assets/logo-ag-transparent.png"
            alt="AG By Arie Gunarti"
            className="md:hidden w-[150px] h-auto object-contain select-none [filter:drop-shadow(0_3px_4px_rgba(0,0,0,0.22))]"
          />
          <p className="mt-3 md:mt-0 text-xs leading-[1.5] text-[#6B6156]">
            Kelola pemesanan, koleksi,
            <br />
            dan persiapan stok.
          </p>
        </div>

        {/* Kartu Form Login */}
        <div className="w-full flex justify-center py-4">
          <div className="w-full max-w-[340px] md:max-w-[350px] bg-[#FFFEFC] rounded-2xl border border-[#E6DFD3] shadow-[0_3px_14px_rgba(35,32,29,0.08)] px-5 py-6 sm:px-5 sm:py-6">
            <h1 className="font-serif text-[22px] font-normal text-center text-[#23201D] mb-5 tracking-[-0.01em]">
              Login sebagai admin
            </h1>

            {error && (
              <div className="mb-3.5 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px] flex items-center gap-2">
                <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-3">
              <div>
                <label
                  htmlFor="username"
                  className="block text-xs font-medium text-[#342F2B] mb-1"
                >
                  Username
                </label>
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                  className="w-full h-9 px-3 rounded-lg border border-[#DFD7CB] bg-[#FBF9F5] text-xs text-[#23201D] placeholder:text-[#8E8479] shadow-[0_1px_2px_rgba(0,0,0,0.04)] focus:outline-none focus:border-[#8A7252] focus:ring-1 focus:ring-[#8A7252]/30 transition"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-medium text-[#342F2B] mb-1"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full h-9 pl-3 pr-9 rounded-lg border border-[#DFD7CB] bg-[#FBF9F5] text-xs text-[#23201D] placeholder:text-[#8E8479] shadow-[0_1px_2px_rgba(0,0,0,0.04)] focus:outline-none focus:border-[#8A7252] focus:ring-1 focus:ring-[#8A7252]/30 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5C5349] hover:text-[#23201D] p-1 transition"
                  >
                    {showPassword ? (
                      <Eye className="w-4 h-4" strokeWidth={1.6} />
                    ) : (
                      <EyeOff className="w-4 h-4" strokeWidth={1.6} />
                    )}
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-9 rounded-lg bg-[#8A7252] hover:bg-[#7A6447] active:bg-[#6E593E] disabled:opacity-70 text-white text-xs font-medium shadow-[0_2px_6px_rgba(35,32,29,0.16)] transition cursor-pointer"
                >
                  {loading ? 'Memverifikasi...' : 'Login'}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Footer Bawah */}
        <footer className="fixed bottom-3 left-0 right-0 md:left-[41.666667%] text-center space-y-1 pointer-events-none">
          <p className="text-[10px] tracking-[0.22em] uppercase text-[#73695F] font-medium">
            BY_ARIEGUNARTI
          </p>
        </footer>
      </section>
    </div>
  );
}
