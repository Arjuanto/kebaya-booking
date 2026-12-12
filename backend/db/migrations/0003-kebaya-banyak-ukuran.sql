-- Migrasi 0003: satu kebaya bisa cocok untuk beberapa ukuran (kontrak v0.9, bagian 2.1 dan 8 no. 7).
-- Satu kode tetap satu potong fisik, jadi ketersediaan tetap dihitung per kebaya. Yang berubah hanya
-- ukurannya: kolom size (satu nilai) menjadi sizes (daftar), mis. {S,M}. Data lama ikut: 'M' -> {M}.
--
-- Jalankan sekali setelah 0002, bersamaan dengan deploy backend v0.9 (backend lama membaca kolom size):
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f backend/db/migrations/0003-kebaya-banyak-ukuran.sql

BEGIN;

ALTER TABLE kebaya DROP CONSTRAINT kebaya_size_check;
ALTER TABLE kebaya RENAME COLUMN size TO sizes;
-- PostgreSQL 18 ke atas (Neon) memberi nama pada NOT NULL; disamakan dengan nama yang dibuat schema.sql.
-- Versi lebih lama tidak punya constraint bernama itu, jadi langkah ini dilewati (usulan Ilham di PR #118).
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'kebaya'::regclass AND conname = 'kebaya_size_not_null') THEN
    ALTER TABLE kebaya RENAME CONSTRAINT kebaya_size_not_null TO kebaya_sizes_not_null;
  END IF;
END $$;
ALTER TABLE kebaya ALTER COLUMN sizes TYPE text[] USING ARRAY[sizes];
ALTER TABLE kebaya ADD CONSTRAINT kebaya_sizes_check
  CHECK (cardinality(sizes) > 0 AND sizes <@ ARRAY['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'ALL_SIZE']);

COMMIT;
