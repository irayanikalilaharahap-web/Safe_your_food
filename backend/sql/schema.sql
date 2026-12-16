-- Skema database Safe Your Food (PostgreSQL / Supabase)
-- Aman dijalankan berulang kali (IF NOT EXISTS). Bisa dijalankan di pgAdmin (Query Tool) atau Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS pengguna (
  id             SERIAL PRIMARY KEY,
  username       VARCHAR(20)  NOT NULL,                       -- nama tampilan
  username_key   VARCHAR(20)  NOT NULL UNIQUE,                -- huruf kecil, untuk cek nama kembar
  password_hash  TEXT         NOT NULL,
  dibuat_pada    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  CONSTRAINT pengguna_username_fmt CHECK (username ~ '^[A-Za-z0-9._]{3,20}$')
);

CREATE TABLE IF NOT EXISTS admin (
  id            SERIAL PRIMARY KEY,
  kode_hash     TEXT        NOT NULL,                         -- hash bcrypt dari kode admin
  diperbarui    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS resep (
  id                TEXT PRIMARY KEY,                         -- contoh: u-1a2b3c... (komunitas) atau d-... (bawaan admin)
  jenis             VARCHAR(10) NOT NULL CHECK (jenis IN ('default', 'community')),
  pengguna_id       INTEGER REFERENCES pengguna(id) ON DELETE CASCADE,   -- NULL untuk resep bawaan admin
  nama              VARCHAR(60) NOT NULL,
  waktu_menit       INTEGER CHECK (waktu_menit BETWEEN 1 AND 100000),
  gram              INTEGER CHECK (gram BETWEEN 1 AND 100000),
  foto              TEXT NOT NULL DEFAULT '',                 -- alamat file, mis. /uploads/abc.jpg
  tampil_beranda    BOOLEAN NOT NULL DEFAULT FALSE,
  disembunyikan     BOOLEAN NOT NULL DEFAULT FALSE,           -- disembunyikan admin
  kata_kunci        TEXT[] NOT NULL DEFAULT '{}',             -- bahan utama untuk pencocokan (resep bawaan admin)
  dibuat_pada       TIMESTAMPTZ NOT NULL DEFAULT now(),
  diedit_pada       TIMESTAMPTZ,
  CONSTRAINT resep_pemilik CHECK ((jenis = 'community' AND pengguna_id IS NOT NULL) OR (jenis = 'default' AND pengguna_id IS NULL))
);
CREATE INDEX IF NOT EXISTS idx_resep_pengguna ON resep(pengguna_id);
CREATE INDEX IF NOT EXISTS idx_resep_dibuat   ON resep(dibuat_pada DESC);

CREATE TABLE IF NOT EXISTS bahan_resep (
  id         SERIAL PRIMARY KEY,
  resep_id   TEXT    NOT NULL REFERENCES resep(id) ON DELETE CASCADE,
  urutan     INTEGER NOT NULL,
  isi        VARCHAR(300) NOT NULL,
  UNIQUE (resep_id, urutan)
);

CREATE TABLE IF NOT EXISTS langkah_resep (
  id         SERIAL PRIMARY KEY,
  resep_id   TEXT    NOT NULL REFERENCES resep(id) ON DELETE CASCADE,
  urutan     INTEGER NOT NULL,
  isi        VARCHAR(1000) NOT NULL,
  UNIQUE (resep_id, urutan)
);

CREATE TABLE IF NOT EXISTS stok_kulkas (
  id           SERIAL PRIMARY KEY,
  pengguna_id  INTEGER NOT NULL REFERENCES pengguna(id) ON DELETE CASCADE,
  nama         VARCHAR(40) NOT NULL,
  kategori     VARCHAR(30) NOT NULL DEFAULT 'Protein',
  gram         INTEGER NOT NULL CHECK (gram BETWEEN 1 AND 10000000),
  aktif        BOOLEAN NOT NULL DEFAULT TRUE,                 -- dipilih untuk dimasak atau tidak
  diperbarui   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_stok_pengguna_nama ON stok_kulkas(pengguna_id, lower(nama));

-- resep_id berupa TEXT tanpa foreign key, karena pengguna juga bisa menyimpan resep bawaan yang ada di kode frontend
CREATE TABLE IF NOT EXISTS simpanan (
  pengguna_id  INTEGER NOT NULL REFERENCES pengguna(id) ON DELETE CASCADE,
  resep_id     VARCHAR(100) NOT NULL,
  disimpan_pada TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (pengguna_id, resep_id)
);

CREATE TABLE IF NOT EXISTS tips (
  id        SERIAL PRIMARY KEY,
  jenis     VARCHAR(10) NOT NULL CHECK (jenis IN ('utama', 'daftar')),
  urutan    INTEGER NOT NULL DEFAULT 0,
  judul     VARCHAR(80)  NOT NULL,
  isi       VARCHAR(400) NOT NULL,
  selang    BOOLEAN NOT NULL DEFAULT FALSE,                   -- tampilan kartu berselang-seling
  foto      TEXT NOT NULL DEFAULT ''                          -- '' = tanpa foto, /images/... bawaan, /uploads/... unggahan
);
-- hanya boleh ada satu Tips utama
CREATE UNIQUE INDEX IF NOT EXISTS uq_tips_utama ON tips(jenis) WHERE jenis = 'utama';

CREATE TABLE IF NOT EXISTS daftar_blokir (
  id            SERIAL PRIMARY KEY,
  username_key  VARCHAR(40) NOT NULL UNIQUE,
  pengguna_id   INTEGER REFERENCES pengguna(id) ON DELETE SET NULL,
  diblokir_pada TIMESTAMPTZ NOT NULL DEFAULT now()
);
