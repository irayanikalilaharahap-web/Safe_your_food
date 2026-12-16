// Membuat semua tabel (sql/schema.sql) dan data admin awal. Aman dijalankan berulang kali.
//   npm run db:init
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { pool } = require('../db');

(async () => {
  try {
    await pool.query(fs.readFileSync(path.join(__dirname, '..', 'sql', 'schema.sql'), 'utf8'));
    console.log('Tabel siap: pengguna, resep, bahan_resep, langkah_resep, stok_kulkas, simpanan, tips, admin, daftar_blokir');
    const { rowCount } = await pool.query('SELECT 1 FROM admin LIMIT 1');
    if (!rowCount) {
      const code = process.env.ADMIN_CODE || 'Safeyours15';
      await pool.query('INSERT INTO admin (kode_hash) VALUES ($1)', [await bcrypt.hash(code, 12)]);
      console.log('Kode admin awal dibuat (nilai ADMIN_CODE di .env). Ganti dengan: npm run admin:set -- "kode-baru"');
    } else console.log('Data admin sudah ada, tidak diubah.');
  } catch (e) { console.error('Gagal:', e.message); process.exitCode = 1; }
  finally { await pool.end(); }
})();
