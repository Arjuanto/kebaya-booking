import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronDown, Image as ImageIcon, PencilLine, Upload } from 'lucide-react';
import Footer from '../../components/Footer';
import { apiClient, API_BASE_URL } from '../../services/api';

const CATEGORIES = [
  { value: 'kebaya', label: 'Kebaya' },
  { value: 'kemeja_couple', label: 'Kemeja Couple' },
];

const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'ALL_SIZE'];

function formatSizeLabel(size) {
  return size === 'ALL_SIZE' ? 'All Size' : size;
}

function photoUrlOf(photoUrl) {
  return photoUrl ? `${API_BASE_URL.replace(/\/+$/, '')}${photoUrl}` : '';
}

function EditHeader({ onBack }) {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-silk-300 px-5 sm:px-8 py-3.5">
      <div className="max-w-[1220px] mx-auto flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          aria-label="Kembali ke katalog"
          className="w-10 h-10 rounded-xl flex items-center justify-center text-[#6E5946] hover:bg-[#F5EFE6] transition cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" strokeWidth={1.8} />
        </button>

        <h1 className="font-serif text-[26px] sm:text-[28px] font-normal text-[#23201D] tracking-[-0.01em]">
          Kelola busana
        </h1>

        <div className="w-10 h-10" aria-hidden="true" />
      </div>
    </header>
  );
}

export default function EditKatalogPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState({
    code: '',
    name: '',
    sizes: [],
    category: 'kebaya',
    description: '',
    isActive: true,
  });
  const [originalPhotoUrl, setOriginalPhotoUrl] = useState('');
  const [photoPreview, setPhotoPreview] = useState('');
  const [photoImgFailed, setPhotoImgFailed] = useState(false);
  const [photoBase64, setPhotoBase64] = useState('');
  const [photoFileName, setPhotoFileName] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const applyItemToForm = useCallback((item) => {
    const resolvedPhoto = photoUrlOf(item.photoUrl);
    setForm({
      code: item.code || '',
      name: item.name || '',
      sizes: item.sizes || [],
      category: item.category || 'kebaya',
      description: item.description || '',
      isActive: Boolean(item.isActive),
    });
    setOriginalPhotoUrl(resolvedPhoto);
    setPhotoPreview(resolvedPhoto);
    setPhotoImgFailed(false);
    setPhotoBase64('');
    setPhotoFileName(`${(item.code || 'busana').toLowerCase()}.jpg`);
  }, []);

  const loadKebayaDetail = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await apiClient.get(`/admin/kebaya/${id}`);
      if (res?.data) {
        applyItemToForm(res.data);
      } else {
        setLoadError('Data busana tidak ditemukan.');
      }
    } catch (err) {
      setLoadError(err?.message || 'Gagal memuat data busana.');
    } finally {
      setLoading(false);
    }
  }, [id, applyItemToForm]);

  useEffect(() => {
    loadKebayaDetail();
  }, [loadKebayaDetail]);

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (formError) setFormError('');
  };

  // Satu kebaya bisa cocok untuk beberapa ukuran; backend menyimpannya urut XS..All Size.
  const toggleSize = (size) =>
    handleFieldChange(
      'sizes',
      form.sizes.includes(size) ? form.sizes.filter((s) => s !== size) : [...form.sizes, size]
    );

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPhotoError('');
    if (fieldErrors.photo) {
      setFieldErrors((prev) => ({ ...prev, photo: '' }));
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPhotoBase64('');
      setPhotoPreview(originalPhotoUrl);
      setPhotoImgFailed(false);
      setPhotoError('Format foto harus JPEG, PNG, atau WebP.');
      e.target.value = '';
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      try {
        const maxDim = 1200;
        let width = img.width;
        let height = img.height;

        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setPhotoBase64('');
          setPhotoPreview(originalPhotoUrl);
          setPhotoImgFailed(false);
          setPhotoError('Gagal memproses foto. Silakan coba file lain.');
          e.target.value = '';
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
        const base64Length = compressedDataUrl.split(',')[1]?.length || 0;
        const byteSize = Math.floor((base64Length * 3) / 4);

        if (byteSize > 2 * 1024 * 1024) {
          setPhotoBase64('');
          setPhotoPreview(originalPhotoUrl);
          setPhotoImgFailed(false);
          setPhotoError(
            'Ukuran foto masih melebihi 2 MB setelah dikompresi. Pilih foto lain yang lebih kecil.'
          );
          e.target.value = '';
          return;
        }

        setPhotoBase64(compressedDataUrl);
        setPhotoPreview(compressedDataUrl);
        setPhotoImgFailed(false);
        setPhotoFileName(file.name);
        setPhotoError('');
      } catch {
        setPhotoBase64('');
        setPhotoPreview(originalPhotoUrl);
        setPhotoImgFailed(false);
        setPhotoError('Gagal memproses foto. Silakan coba file lain.');
        e.target.value = '';
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setPhotoBase64('');
      setPhotoPreview(originalPhotoUrl);
      setPhotoImgFailed(false);
      setPhotoError('Foto tidak dapat dibaca. Pastikan file gambar valid.');
      e.target.value = '';
    };

    img.src = objectUrl;
  };

  const validateClientForm = () => {
    const errors = {};
    // Sama dengan aturan server (kontrak 2.1).
    if (!form.code.trim()) errors.code = 'Kode busana wajib diisi.';
    else if (!/^[A-Z0-9]+(-[A-Z0-9]+)*$/i.test(form.code.trim())) {
      errors.code = 'Kode hanya boleh berisi huruf, angka, dan tanda hubung, mis. KB-012.';
    }
    if (!form.name.trim()) errors.name = 'Nama busana wajib diisi.';
    else if (form.name.trim().length < 2) errors.name = 'Nama busana minimal 2 karakter.';
    else if (!/[\p{L}\p{N}]/u.test(form.name)) errors.name = 'Nama busana harus berisi huruf atau angka.';
    if (form.sizes.length === 0) errors.sizes = 'Pilih minimal satu ukuran.';
    if (!form.category) errors.category = 'Kategori wajib dipilih.';
    if (form.description.length > 500) {
      errors.description = 'Deskripsi maksimal 500 karakter.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!validateClientForm()) return;

    setSubmitting(true);
    try {
      const payload = {
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
        category: form.category,
        sizes: form.sizes,
        description: form.description.trim() || null,
        isActive: form.isActive,
        ...(photoBase64 ? { photo: photoBase64 } : {}),
      };

      await apiClient.put(`/admin/kebaya/${id}`, payload);
      navigate('/admin/katalog', {
        state: { feedbackMessage: `Busana ${payload.code} berhasil diperbarui.` },
      });
    } catch (err) {
      if (err?.code === 'DUPLICATE_CODE') {
        setFieldErrors((prev) => ({
          ...prev,
          code: err?.message || 'Kode busana sudah dipakai.',
        }));
      } else if (Array.isArray(err?.errors) && err.errors.length > 0) {
        const mapped = {};
        err.errors.forEach((item) => {
          if (item.field) mapped[item.field] = item.message;
        });
        setFieldErrors((prev) => ({ ...prev, ...mapped }));
        setFormError(err?.message || 'Periksa kembali data yang diisi.');
      } else {
        setFormError(err?.message || 'Gagal memperbarui data busana.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F7F3ED] text-[#23201D]">
        <EditHeader onBack={() => navigate('/admin/katalog')} />

        <main className="flex-1 w-full max-w-[1060px] mx-auto px-5 sm:px-8 pt-6 pb-28 md:pb-12">
          <div className="bg-[#FFFEFC] rounded-3xl border border-[#E6DFD3] p-6 sm:p-8 animate-pulse">
            <div className="md:grid md:grid-cols-[220px_1fr] gap-8">
              <div className="aspect-[3/4] rounded-xl bg-[#EFE8DD]" />
              <div className="space-y-4 mt-4 md:mt-0">
                <div className="grid grid-cols-2 gap-4">
                  <div className="h-11 rounded-xl bg-[#EFE8DD]" />
                  <div className="h-11 rounded-xl bg-[#EFE8DD]" />
                  <div className="h-11 rounded-xl bg-[#EFE8DD]" />
                  <div className="h-11 rounded-xl bg-[#EFE8DD]" />
                </div>
                <div className="h-24 rounded-xl bg-[#EFE8DD]" />
              </div>
            </div>
          </div>
        </main>

        <div className="fixed bottom-0 inset-x-0 z-30 bg-[#F7F3ED] md:static md:bg-transparent mt-auto">
          <Footer />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F7F3ED] text-[#23201D]">
        <EditHeader onBack={() => navigate('/admin/katalog')} />

        <main className="flex-1 w-full max-w-[1060px] mx-auto px-5 sm:px-8 pt-6 pb-28 md:pb-12">
          <div className="bg-[#FFFEFC] rounded-2xl border border-rose-200 p-8 text-center space-y-3 shadow-[0_4px_14px_rgba(35,32,29,0.06)]">
            <p className="text-xs text-rose-700">{loadError}</p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={loadKebayaDetail}
                className="px-4 py-2 rounded-xl bg-[#8A7252] text-white text-xs font-semibold hover:bg-[#6E5946] transition cursor-pointer"
              >
                Coba lagi
              </button>
              <button
                type="button"
                onClick={() => navigate('/admin/katalog')}
                className="px-4 py-2 rounded-xl bg-[#FFFEFC] border border-[#E6DFD3] text-[#6E5946] text-xs font-semibold hover:bg-[#F5EFE6] transition cursor-pointer"
              >
                Kembali ke katalog
              </button>
            </div>
          </div>
        </main>

        <div className="fixed bottom-0 inset-x-0 z-30 bg-[#F7F3ED] md:static md:bg-transparent mt-auto">
          <Footer />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F3ED] text-[#23201D]">
      <EditHeader onBack={() => navigate('/admin/katalog')} />

      <main className="flex-1 w-full max-w-[1060px] mx-auto px-5 sm:px-8 pt-6 pb-28 md:pb-12">
        <div className="mb-5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEE7DC] text-[#6E5946] text-xs font-semibold mb-2">
            <PencilLine className="w-3 h-3" strokeWidth={2} />
            <span>Sunting Koleksi</span>
          </span>
          <h2 className="font-serif text-[26px] sm:text-[30px] font-normal text-[#23201D] leading-tight">
            Ubah busana
          </h2>
          <p className="text-[12.5px] text-[#7A7065] mt-1">
            Semua kolom bertanda * wajib diisi.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="bg-[#FFFEFC] rounded-3xl border border-[#E6DFD3] p-5 sm:p-8">
            <div className="md:grid md:grid-cols-[210px_1fr] lg:grid-cols-[230px_1fr] md:gap-8 lg:gap-10">
              {/* Bagian Foto */}
              <div className="flex gap-4 md:block items-start">
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="w-[108px] h-[142px] md:w-full md:h-auto md:aspect-[3/4] rounded-xl overflow-hidden border border-[#E6DFD3] bg-[#F3EFE8] shadow-sm shrink-0 flex items-center justify-center cursor-pointer"
                >
                  {photoPreview && !photoImgFailed ? (
                    <img
                      src={photoPreview}
                      alt={form.name || 'Pratinjau foto busana'}
                      onError={() => setPhotoImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-[#A09486]">
                      <ImageIcon className="w-6 h-6" strokeWidth={1.5} />
                      <span className="text-[10px] mt-1">Tanpa foto</span>
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0 md:mt-4">
                  <div className="text-[14px] font-serif text-[#23201D]">Foto</div>
                  <p className="text-[10.5px] text-[#7A7065] mt-0.5 leading-snug">
                    Kosongkan jika tidak ingin mengganti foto
                  </p>

                  {photoFileName && (
                    <p className="text-[12.5px] text-[#5C5349] mt-1.5 truncate">
                      {photoFileName}
                    </p>
                  )}

                  <input
                    ref={fileInputRef}
                    id="busana-photo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-2.5 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F7F3ED] hover:bg-[#EEE7DC] border border-[#DED4C5] shadow-[0_2px_6px_rgba(35,32,29,0.05)] text-[12px] font-medium text-[#342F2B] transition cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#6E5946]" strokeWidth={1.8} />
                    <span>Unggah foto</span>
                  </button>

                  <p className="text-[11px] text-[#7A7065] mt-2 leading-relaxed">
                    JPG, PNG, atau WebP, maks 2 MB.
                  </p>

                  {(photoError || fieldErrors.photo) && (
                    <p role="alert" className="text-[11.5px] text-rose-700 mt-1.5 font-medium">
                      {photoError || fieldErrors.photo}
                    </p>
                  )}
                </div>
              </div>

              {/* Kolom Input Form */}
              <div className="mt-5 md:mt-0 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                  <div>
                    <label
                      htmlFor="busana-code"
                      className="block text-[12px] font-medium text-[#5C4934] mb-1.5"
                    >
                      Kode busana *
                    </label>
                    <input
                      id="busana-code"
                      type="text"
                      maxLength={20}
                      value={form.code}
                      onChange={(e) => handleFieldChange('code', e.target.value)}
                      placeholder="Contoh: KBY-001 / KMC-001"
                      className="w-full rounded-xl bg-[#FAF7F2] border border-[#DFD7CB] px-4 py-2.5 text-[13.5px] text-[#23201D] placeholder:text-[#9A8F83] outline-none focus:bg-[#FFFEFC] focus:border-[#8A7252] focus:ring-2 focus:ring-[#8A7252]/15 transition"
                    />
                    {fieldErrors.code && (
                      <p role="alert" className="text-[11.5px] text-rose-700 mt-1">
                        {fieldErrors.code}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="busana-name"
                      className="block text-[12px] font-medium text-[#5C4934] mb-1.5"
                    >
                      Nama busana *
                    </label>
                    <input
                      id="busana-name"
                      type="text"
                      maxLength={100}
                      value={form.name}
                      onChange={(e) => handleFieldChange('name', e.target.value)}
                      placeholder="Contoh: Kebaya Ayu Ivory / Kemeja Couple"
                      className="w-full rounded-xl bg-[#FAF7F2] border border-[#DFD7CB] px-4 py-2.5 text-[13.5px] text-[#23201D] placeholder:text-[#9A8F83] outline-none focus:bg-[#FFFEFC] focus:border-[#8A7252] focus:ring-2 focus:ring-[#8A7252]/15 transition"
                    />
                    {fieldErrors.name && (
                      <p role="alert" className="text-[11.5px] text-rose-700 mt-1">
                        {fieldErrors.name}
                      </p>
                    )}
                  </div>

                  <fieldset>
                    <legend className="block text-[12px] font-medium text-[#5C4934] mb-1.5">
                      Ukuran * <span className="font-normal text-[#7A7065]">(boleh lebih dari satu)</span>
                    </legend>
                    <div className="flex flex-wrap gap-2">
                      {SIZES.map((size) => (
                        <label
                          key={size}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[12.5px] cursor-pointer transition focus-within:ring-2 focus-within:ring-[#8A7252]/30 ${
                            form.sizes.includes(size)
                              ? 'bg-[#EEE7DC] border-[#8A7252] text-[#23201D] font-semibold'
                              : 'bg-[#FAF7F2] border-[#DFD7CB] text-[#5C4934] hover:border-[#8A7252]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={form.sizes.includes(size)}
                            onChange={() => toggleSize(size)}
                            className="w-3.5 h-3.5 accent-[#8A7252] cursor-pointer"
                          />
                          {formatSizeLabel(size)}
                        </label>
                      ))}
                    </div>
                    {fieldErrors.sizes && (
                      <p role="alert" className="text-[11.5px] text-rose-700 mt-1">
                        {fieldErrors.sizes}
                      </p>
                    )}
                  </fieldset>

                  <div>
                    <label
                      htmlFor="busana-category"
                      className="block text-[12px] font-medium text-[#5C4934] mb-1.5"
                    >
                      Kategori *
                    </label>
                    <div className="relative">
                      <select
                        id="busana-category"
                        value={form.category}
                        onChange={(e) => handleFieldChange('category', e.target.value)}
                        className="w-full appearance-none rounded-xl bg-[#FAF7F2] border border-[#DFD7CB] px-4 py-2.5 pr-10 text-[13.5px] text-[#23201D] outline-none focus:bg-[#FFFEFC] focus:border-[#8A7252] focus:ring-2 focus:ring-[#8A7252]/15 transition cursor-pointer"
                      >
                        {CATEGORIES.map((category) => (
                          <option key={category.value} value={category.value}>
                            {category.label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        className="w-4 h-4 text-[#6E5946] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        strokeWidth={1.8}
                      />
                    </div>
                    {fieldErrors.category && (
                      <p role="alert" className="text-[11.5px] text-rose-700 mt-1">
                        {fieldErrors.category}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="busana-description"
                    className="block text-[12px] font-medium text-[#5C4934] mb-1.5"
                  >
                    Deskripsi (opsional, maks. 500)
                  </label>
                  <textarea
                    id="busana-description"
                    rows={3}
                    maxLength={500}
                    value={form.description}
                    onChange={(e) => handleFieldChange('description', e.target.value)}
                    placeholder="Contoh: Brokat ivory atau set kemeja couple untuk acara wisuda."
                    className="w-full rounded-xl bg-[#FAF7F2] border border-[#DFD7CB] px-4 py-2.5 text-[13.5px] text-[#23201D] placeholder:text-[#9A8F83] outline-none focus:bg-[#FFFEFC] focus:border-[#8A7252] focus:ring-2 focus:ring-[#8A7252]/15 transition resize-y"
                  />
                  {fieldErrors.description && (
                    <p role="alert" className="text-[11.5px] text-rose-700 mt-1">
                      {fieldErrors.description}
                    </p>
                  )}
                </div>

                <div>
                  <span className="block text-[12px] font-medium text-[#5C4934] mb-1.5">
                    Status
                  </span>
                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    <button
                      type="button"
                      onClick={() => handleFieldChange('isActive', true)}
                      className={`rounded-xl border px-4 py-2.5 flex items-center gap-2.5 text-[13px] transition cursor-pointer ${
                        form.isActive
                          ? 'bg-[#EFE9DF] border-[#8A7252] text-[#23201D] font-medium'
                          : 'bg-[#FAF7F2] border-[#DFD7CB] text-[#6E5946] hover:border-[#C9BBA8]'
                      }`}
                    >
                      <span
                        className={`w-2.5 h-2.5 rounded-full flex items-center justify-center ${
                          form.isActive
                            ? 'bg-[#6E5946]'
                            : 'border border-[#6E5946] bg-transparent'
                        }`}
                      />
                      <span>Aktif</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleFieldChange('isActive', false)}
                      className={`rounded-xl border px-4 py-2.5 flex items-center gap-2.5 text-[13px] transition cursor-pointer ${
                        !form.isActive
                          ? 'bg-[#EFE9DF] border-[#8A7252] text-[#23201D] font-medium'
                          : 'bg-[#FAF7F2] border-[#DFD7CB] text-[#6E5946] hover:border-[#C9BBA8]'
                      }`}
                    >
                      <span
                        className={`w-2.5 h-2.5 rounded-full flex items-center justify-center ${
                          !form.isActive
                            ? 'bg-[#6E5946]'
                            : 'border border-[#6E5946] bg-transparent'
                        }`}
                      />
                      <span>Nonaktif</span>
                    </button>
                  </div>
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs text-rose-700"
                  >
                    {formError}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Tombol Aksi Form */}
          <div className="mt-5 flex flex-col sm:flex-row-reverse gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto sm:min-w-[200px] bg-[#8A7252] hover:bg-[#6E5946] disabled:opacity-60 text-white text-[13.5px] font-semibold px-6 py-3.5 rounded-xl shadow-[0_3px_10px_rgba(138,114,82,0.25)] transition cursor-pointer"
            >
              {submitting ? 'Menyimpan...' : 'Simpan perubahan'}
            </button>

            <button
              type="button"
              onClick={() => navigate('/admin/katalog')}
              disabled={submitting}
              className="w-full sm:w-auto sm:min-w-[140px] bg-[#FFFEFC] hover:bg-[#F5EFE6] border border-[#DED4C5] text-[#5C4934] text-[13.5px] font-semibold px-6 py-3.5 rounded-xl shadow-[0_2px_6px_rgba(35,32,29,0.05)] transition cursor-pointer"
            >
              Batal
            </button>
          </div>
        </form>
      </main>

      <div className="fixed bottom-0 inset-x-0 z-30 bg-[#F7F3ED] md:static md:bg-transparent mt-auto">
        <Footer />
      </div>
    </div>
  );
}
