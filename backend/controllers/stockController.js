// Stok kulkas milik pengguna yang login. Semua query memakai pengguna_id dari sesi, jadi data orang lain tidak bisa disentuh.
const { query } = require('../db');
const { fail } = require('../utils/errors');
const { str, intInRange, requireInt } = require('../utils/validate');

const out = r => ({ id: r.id, name: r.nama, cat: r.kategori, g: r.gram, on: r.aktif });
const COLS = 'id, nama, kategori, gram, aktif';

function cleanItem(b, { partial = false } = {}) {
  b = b || {};
  const o = {};
  if (!partial || b.name !== undefined) { o.name = str(b.name, 40); if (!o.name) fail(400, 'Nama bahan wajib diisi.'); }
  if (!partial || b.g !== undefined) o.g = intInRange(b.g, 1, 1e7, 'Jumlah (gram)');
  if (!partial || b.cat !== undefined) o.cat = str(b.cat, 30) || 'Protein';
  if (!partial || b.on !== undefined) o.on = b.on === undefined ? true : !!b.on;
  return o;
}

exports.list = async (req, res) => {
  const { rows } = await query(`SELECT ${COLS} FROM stok_kulkas WHERE pengguna_id = $1 ORDER BY id`, [req.user.id]);
  res.json(rows.map(out));
};

exports.create = async (req, res) => {
  const b = cleanItem(req.body);
  try {
    const { rows } = await query(
      `INSERT INTO stok_kulkas (pengguna_id, nama, kategori, gram, aktif) VALUES ($1,$2,$3,$4,$5) RETURNING ${COLS}`,
      [req.user.id, b.name, b.cat, b.g, b.on]);
    res.status(201).json(out(rows[0]));
  } catch (e) { if (e.code === '23505') fail(409, `Bahan “${b.name}” sudah ada di stokmu. Ubah jumlahnya saja.`); throw e; }
};

/** PUT /stok/:id  : ubah sebagian atau semua field (name, g, cat, on) */
exports.update = async (req, res) => {
  const id = requireInt(req.params.id), b = cleanItem(req.body, { partial: true });
  if (!Object.keys(b).length) fail(400, 'Tidak ada data yang diubah.');
  try {
    const { rows } = await query(
      `UPDATE stok_kulkas SET nama = COALESCE($3, nama), kategori = COALESCE($4, kategori), gram = COALESCE($5, gram),
              aktif = COALESCE($6, aktif), diperbarui = now()
        WHERE id = $1 AND pengguna_id = $2 RETURNING ${COLS}`,
      [id, req.user.id, b.name ?? null, b.cat ?? null, b.g ?? null, b.on ?? null]);
    if (!rows.length) fail(404, 'Bahan tidak ditemukan.');
    res.json(out(rows[0]));
  } catch (e) { if (e.code === '23505') fail(409, 'Nama bahan itu sudah ada di stokmu.'); throw e; }
};

/** PATCH /stok/:id/status : hanya ubah status aktif (dipilih untuk dimasak atau tidak) */
exports.setStatus = async (req, res) => {
  const id = requireInt(req.params.id);
  if (typeof req.body.on !== 'boolean') fail(400, 'Field "on" harus true atau false.');
  const { rows } = await query(
    `UPDATE stok_kulkas SET aktif = $3, diperbarui = now() WHERE id = $1 AND pengguna_id = $2 RETURNING ${COLS}`, [id, req.user.id, req.body.on]);
  if (!rows.length) fail(404, 'Bahan tidak ditemukan.');
  res.json(out(rows[0]));
};

exports.remove = async (req, res) => {
  const r = await query('DELETE FROM stok_kulkas WHERE id = $1 AND pengguna_id = $2', [requireInt(req.params.id), req.user.id]);
  if (!r.rowCount) fail(404, 'Bahan tidak ditemukan.');
  res.json({ ok: true });
};
