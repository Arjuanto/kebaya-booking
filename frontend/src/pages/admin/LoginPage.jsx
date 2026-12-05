import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Lock, Sparkles } from 'lucide-react';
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
      <aside className="hidden md:flex md:col-span-5 flex-col items-center justify-center bg-gradient-to-br from-[#EFE6D8] via-[#E6DCCC] to-[#DDD0BC] border-r border-[#DED3C1] px-10 py-12 text-center">

        <img
          src="/assets/logo-ag-transparent.png"
          alt="AG By Arie Gunarti"
          className="w-[155px] lg:w-[175px] h-auto object-contain select-none [filter:drop-shadow(0_3px_5px_rgba(0,0,0,0.22))]"
        />

        <p className="mt-7 font-serif text-[20px] leading-[1.45] text-[#4E453B] max-w-xs">
          Kebaya untuk setiap momen istimewa.
        </p>
        <p className="mt-2 text-xs text-[#6B6156] leading-relaxed max-w-xs">
          Kelola pengajuan sewa, ketersediaan katalog busana, dan analisis permintaan butik dalam satu tempat.
        </p>
      </aside>

      {/* Panel Kanan */}
      <section className="md:col-span-7 min-h-screen flex flex-col justify-between items-center px-6 py-8 md:px-10 md:py-10 bg-[#F7F3ED]">
        {/* Header Atas Mobile & Subjudul */}
        <div className="flex flex-col items-center text-center pt-2">
          <img
            src="/assets/logo-ag-transparent.png"
            alt="AG By Arie Gunarti"
            className="md:hidden w-[135px] h-auto object-contain select-none [filter:drop-shadow(0_3px_4px_rgba(0,0,0,0.22))]"
          />
          <span className="md:hidden mt-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEE7DC] text-[#7A5E3B] text-[10px] font-semibold tracking-[0.1em] uppercase">
            <Sparkles className="w-3 h-3" strokeWidth={2} />
            <span>Portal Admin</span>
          </span>
        </div>

        {/* Kartu Form Login */}
        <div className="w-full flex justify-center py-6">
          <div className="w-full max-w-[370px] bg-gradient-to-b from-[#FFFEFC] to-[#FFFAF4] rounded-[20px] border border-[#E6DFD3] shadow-[0_12px_32px_rgba(102,77,51,0.10)] px-6 py-7 sm:px-7 sm:py-8">
            <div className="flex flex-col items-center text-center mb-6">
              <span className="w-10 h-10 rounded-2xl bg-[#EEE7DC] text-[#7A5E3B] flex items-center justify-center mb-3">
                <Lock className="w-4 h-4" strokeWidth={1.8} />
              </span>
              <h1 className="font-serif text-[25px] font-normal text-[#23201D] tracking-[-0.01em]">
                Login sebagai admin
              </h1>
              <p className="text-[11.5px] text-[#7A7065] mt-1">
                Masukkan akun admin untuk login.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11.5px] flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="username"
                  className="block text-[12px] font-medium text-[#5C4934] mb-1.5"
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
                  className="w-full h-10 px-3.5 rounded-xl border border-[#DFD7CB] bg-[#FAF7F2] text-[13px] text-[#23201D] placeholder:text-[#8E8479] outline-none focus:bg-[#FFFEFC] focus:border-[#8A7252] focus:ring-2 focus:ring-[#8A7252]/15 transition"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-[12px] font-medium text-[#5C4934] mb-1.5"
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
                    className="w-full h-10 pl-3.5 pr-10 rounded-xl border border-[#DFD7CB] bg-[#FAF7F2] text-[13px] text-[#23201D] placeholder:text-[#8E8479] outline-none focus:bg-[#FFFEFC] focus:border-[#8A7252] focus:ring-2 focus:ring-[#8A7252]/15 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5C5349] hover:text-[#23201D] p-1 transition cursor-pointer"
                  >
                    {showPassword ? (
                      <Eye className="w-4 h-4" strokeWidth={1.6} />
                    ) : (
                      <EyeOff className="w-4 h-4" strokeWidth={1.6} />
                    )}
                  </button>
                </div>
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-10 rounded-xl bg-[#8A7252] hover:bg-[#776145] active:bg-[#6E593E] disabled:opacity-70 text-white text-[13px] font-semibold shadow-[0_3px_10px_rgba(138,114,82,0.28)] transition cursor-pointer"
                >
                  {loading ? 'Memverifikasi...' : 'Masuk'}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Footer Bawah */}
        <footer className="pb-2 text-center">
          <p className="text-[10px] tracking-[0.22em] uppercase text-[#73695F] font-medium">
            BY_ARIEGUNARTI
          </p>
        </footer>
      </section>
    </div>
  );
}
