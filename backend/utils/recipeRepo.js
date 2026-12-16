// Akses data resep (tabel resep + bahan_resep + langkah_resep) yang dipakai bersama oleh banyak controller.
const crypto = require('crypto');
const { query } = require('../db');

const newId = prefix => prefix + crypto.randomBytes(8).toString('hex');

const SELECT = `
  SELECT r.id, r.jenis, r.nama, r.waktu_menit, r.gram, r.foto, r.tampil_beranda, r.disembunyikan, r.kata_kunci,
         r.dibuat_pada, r.diedit_pada, r.pengguna_id, p.username AS oleh, p.username_key AS oleh_key,
         EXISTS (SELECT 1 FROM daftar_blokir b WHERE b.username_key = p.username_key) AS penulis_diblokir
    FROM resep r LEFT JOIN pengguna p ON p.id = r.pengguna_id`;

// Resep yang boleh dilihat publik: resep bawaan, atau resep komunitas yang tidak disembunyikan dan penulisnya tidak diblokir
const PUBLIC_WHERE = `(r.jenis = 'default' OR (NOT r.disembunyikan AND NOT EXISTS
  (SELECT 1 FROM daftar_blokir b WHERE b.username_key = p.username_key)))`;

/** Ubah baris database menjadi bentuk JSON yang dipakai frontend, lengkap dengan bahan & langkah. */
async function shape(rows, { admin = false } = {}) {
  if (!rows.length) return [];
  const ids = rows.map(r => r.id);
  const [ing, steps] = await Promise.all([
    query('SELECT resep_id, isi FROM bahan_resep WHERE resep_id = ANY($1) ORDER BY resep_id, urutan', [ids]),
    query('SELECT resep_id, isi FROM langkah_resep WHERE resep_id = ANY($1) ORDER BY resep_id, urutan', [ids]),
  ]);
  const group = res => res.rows.reduce((m, x) => ((m[x.resep_id] ||= []).push(x.isi), m), {});
  const I = group(ing), S = group(steps);
  return rows.map(r => {
    const o = {
      id: r.id, kind: r.jenis, name: r.nama, time: r.waktu_menit, gram: r.gram, by: r.oleh || null,
      home: r.tampil_beranda, ts: +new Date(r.dibuat_pada), edited: r.diedit_pada ? +new Date(r.diedit_pada) : null,
      photo: r.foto || '', ing: I[r.id] || [], steps: S[r.id] || [], keys: r.kata_kunci || [],
    };
    if (admin) Object.assign(o, { hidden: r.disembunyikan, by_key: r.oleh_key || null, authorBanned: r.penulis_diblokir });
    return o;
  });
}

async function findById(id, opts) {
  const { rows } = await query(`${SELECT} WHERE r.id = $1`, [id]);
  return (await shape(rows, opts))[0] || null;
}
async function rawById(id, client = { query }) {
  const { rows } = await client.query(`${SELECT} WHERE r.id = $1`, [id]);
  return rows[0] || null;
}

async function writeLines(client, id, ing, steps) {
  await client.query('DELETE FROM bahan_resep WHERE resep_id = $1', [id]);
  await client.query('DELETE FROM langkah_resep WHERE resep_id = $1', [id]);
  for (let i = 0; i < ing.length; i++) await client.query('INSERT INTO bahan_resep (resep_id, urutan, isi) VALUES ($1,$2,$3)', [id, i + 1, ing[i]]);
  for (let i = 0; i < steps.length; i++) await client.query('INSERT INTO langkah_resep (resep_id, urutan, isi) VALUES ($1,$2,$3)', [id, i + 1, steps[i]]);
}

module.exports = { newId, SELECT, PUBLIC_WHERE, shape, findById, rawById, writeLines };
