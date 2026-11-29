import React, { useState } from 'react';
import { Link } from 'react-router-dom';

export default function KebayaAdminPage() {
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoBase64, setPhotoBase64] = useState('');
  const [photoError, setPhotoError] = useState('');

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPhotoError('');

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPhotoBase64('');
      setPhotoPreview(null);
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
          setPhotoPreview(null);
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
          setPhotoPreview(null);
          setPhotoError('Ukuran foto masih melebihi 2 MB setelah dikompresi. Pilih foto lain yang lebih kecil.');
          e.target.value = '';
          return;
        }

        setPhotoBase64(compressedDataUrl);
        setPhotoPreview(compressedDataUrl);
        setPhotoError('');
      } catch {
        setPhotoBase64('');
        setPhotoPreview(null);
        setPhotoError('Gagal memproses foto. Silakan coba file lain.');
        e.target.value = '';
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setPhotoBase64('');
      setPhotoPreview(null);
      setPhotoError('Foto tidak dapat dibaca. Pastikan file gambar valid.');
      e.target.value = '';
    };

    img.src = objectUrl;
  };

  return (
    <div className="space-y-6 py-4">
      <div className="flex items-center justify-between border-b border-silk-200 pb-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-charcoal-900">Kelola Koleksi Kebaya</h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Kelola data koleksi kebaya untuk admin.
          </p>
        </div>

        <Link
          to="/admin/dashboard"
          className="text-xs text-stone-600 hover:text-charcoal-900 font-semibold"
        >
          ← Kembali ke Dashboard
        </Link>
      </div>

      <div className="bg-white rounded-3xl border border-silk-300 p-6 space-y-4 max-w-xl">
        <h3 className="font-serif font-bold text-lg text-charcoal-900">
          Unggah Foto Kebaya
        </h3>
        <p className="text-xs text-stone-600 leading-relaxed">
          Pilih foto JPEG, PNG, atau WebP. Foto akan diperkecil hingga sisi terpanjang 1200 px dan dikompresi otomatis sebelum disimpan.
        </p>

        <div>
          <label htmlFor="kebaya-photo" className="block text-xs font-semibold text-charcoal-800 mb-1">
            Pilih Foto Busana (JPEG / PNG / WebP)
          </label>
          <input
            id="kebaya-photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePhotoChange}
            className="w-full text-xs text-stone-600 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-silk-600 file:text-white file:cursor-pointer"
          />
        </div>

        {photoError && (
          <p className="text-xs text-red-600 font-semibold" role="alert">
            {photoError}
          </p>
        )}

        {photoPreview && (
          <div className="space-y-2 pt-2">
            <span id="kebaya-photo-preview-label" className="text-[11px] font-semibold text-charcoal-800 block">Pratinjau Foto:</span>
            <img
              src={photoPreview}
              alt="Pratinjau foto kebaya"
              aria-labelledby="kebaya-photo-preview-label"
              className="w-40 h-48 object-cover rounded-2xl border border-silk-300 shadow-sm"
            />
            <span className="text-[10px] text-emerald-700 font-semibold block">
              ✓ Foto siap digunakan.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
