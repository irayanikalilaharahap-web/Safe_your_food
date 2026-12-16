# Safe Your Food

Aplikasi web untuk mengurangi food waste: catat stok bahan, cari ide resep, simpan resep, dan kelola isi lewat panel admin.

```
(root)      Frontend: Vite + JavaScript, halaman Tips memakai React
  index.html, bahan.html, resep.html, simpanan.html, tips.html, masuk.html, admin.html
  src/  public/  vite.config.js  package.json  package-lock.json
backend/    Backend: Express + PostgreSQL/Supabase (package.json + package-lock.json sendiri)
```

## Menjalankan
Butuh Node.js 20.19+.

**Backend** (port 3000)
```
cd backend
npm install
cp .env.example .env     # isi DATABASE_URL, JWT_SECRET, ADMIN_CODE
npm run db:init          # buat tabel + kode admin awal
npm run dev              # cek http://localhost:3000/api/health
```

**Frontend** (port 5173, dari folder utama; /api otomatis diteruskan ke backend)
```
npm install
npm run dev
```
Buka lewat `localhost` atau HTTPS, bukan alamat IP biasa.

## Admin
- Buka halaman Masuk, klik titik kecil pucat di pojok kanan bawah, lalu isi kode admin (atau buka `admin.html`).
- Kode awal: `Safeyours15`. Ganti: `cd backend && npm run admin:set -- "kode-baru-minimal-8-karakter"`.
- Fitur: statistik, kelola Tips, resep bawaan, moderasi resep komunitas, blokir/hapus pengguna, ekspor data.

## Deploy
Dari folder utama: `npm install && npm run build` (membangun frontend ke `dist/` dan memasang backend), lalu `npm start`. Backend sekaligus menyajikan `dist/`. Folder `backend/uploads` dibuat otomatis untuk foto unggahan.
