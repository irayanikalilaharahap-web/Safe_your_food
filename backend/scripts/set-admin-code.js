// Mengganti kode admin:  npm run admin:set -- "kode-baru-yang-panjang"
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool } = require('../db');

(async () => {
  const code = process.argv[2];
  if (!code || code.length < 8 || code.length > 72) { console.error('Pakai: npm run admin:set -- "kode-baru"  (8–72 karakter)'); process.exit(1); }
  try {
    const hash = await bcrypt.hash(code, 12);
    const r = await pool.query('UPDATE admin SET kode_hash = $1, diperbarui = now()', [hash]);
    if (!r.rowCount) await pool.query('INSERT INTO admin (kode_hash) VALUES ($1)', [hash]);
    console.log('Kode admin diperbarui.');
  } catch (e) { console.error('Gagal:', e.message); process.exitCode = 1; }
  finally { await pool.end(); }
})();
