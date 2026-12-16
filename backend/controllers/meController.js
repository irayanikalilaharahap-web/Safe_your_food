// GET/PUT /me/data : stok + simpanan sekaligus. Dipakai frontend yang menyimpan seluruh data pengguna dalam satu kali kirim.
const { query, transaction } = require('../db');
const { fail } = require('../utils/errors');
const { str, ID_RE } = require('../utils/validate');

exports.get = async (req, res) => {
  const [stock, saved] = await Promise.all([
    query('SELECT nama, kategori, gram, aktif FROM stok_kulkas WHERE pengguna_id = $1 ORDER BY id', [req.user.id]),
    query('SELECT resep_id FROM simpanan WHERE pengguna_id = $1 ORDER BY disimpan_pada', [req.user.id]),
  ]);
  res.json({
    stock: stock.rows.map(r => ({ name: r.nama, cat: r.kategori, g: r.gram, on: r.aktif })),
    saved: saved.rows.map(r => r.resep_id),
    eaten: 0,
  });
};

exports.put = async (req, res) => {
  const b = req.body || {};
  if (!Array.isArray(b.stock) || !Array.isArray(b.saved)) fail(400, 'Data tidak valid.');
  if (b.stock.length > 300 || b.saved.length > 1000) fail(400, 'Data terlalu banyak.');
  const seen = new Set(), stock = [];
  for (const s of b.stock) {
    if (!s || typeof s !== 'object') fail(400, 'Data bahan tidak valid.');
    const name = str(s.name, 40), cat = str(s.cat, 30) || 'Protein', g = Math.round(+s.g);
    if (!name || !(g >= 1 && g <= 1e7)) fail(400, 'Data bahan tidak valid.');
    if (seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase()); stock.push({ name, cat, g, on: !!s.on });
  }
  const saved = [...new Set(b.saved.map(x => str(x, 100)).filter(x => ID_RE.test(x)))];
  await transaction(async db => {
    await db.query('DELETE FROM stok_kulkas WHERE pengguna_id = $1', [req.user.id]);
    for (const s of stock) await db.query('INSERT INTO stok_kulkas (pengguna_id, nama, kategori, gram, aktif) VALUES ($1,$2,$3,$4,$5)', [req.user.id, s.name, s.cat, s.g, s.on]);
    // simpanan: pertahankan urutan simpan lama, hapus yang tidak ada lagi, tambah yang baru
    await db.query('DELETE FROM simpanan WHERE pengguna_id = $1 AND NOT (resep_id = ANY($2))', [req.user.id, saved]);
    for (const id of saved) await db.query('INSERT INTO simpanan (pengguna_id, resep_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [req.user.id, id]);
  });
  res.json({ ok: true });
};
