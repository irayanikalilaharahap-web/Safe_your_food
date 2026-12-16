// Koneksi PostgreSQL (Supabase atau lokal) memakai connection pool.
require('dotenv').config();
const { Pool } = require('pg');

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL belum diisi. Salin .env.example menjadi .env lalu isi nilainya.');
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false,
  max: 10,
});
pool.on('error', e => console.error('Kesalahan pool database:', e.message));

/** Jalankan satu query. */
const query = (text, params) => pool.query(text, params);

/** Jalankan beberapa query dalam satu transaksi; otomatis rollback kalau ada error. */
async function transaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const out = await fn(client);
    await client.query('COMMIT');
    return out;
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

module.exports = { pool, query, transaction };
