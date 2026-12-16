const { query, transaction } = require('../db');
const { fail } = require('../utils/errors');
const { cleanRecipe, requireId } = require('../utils/validate');
const { savePhoto, removePhoto } = require('../utils/images');
const repo = require('../utils/recipeRepo');

/** GET /recipes : semua resep yang boleh dilihat publik (terbaru dulu). Bisa dicari dengan ?q= */
exports.list = async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 60) : '';
  const params = [], cond = [repo.PUBLIC_WHERE];
  if (q) { params.push(`%${q.replace(/[%_\\]/g, '\\$&')}%`); cond.push(`(r.nama ILIKE $1 OR p.username ILIKE $1)`); }
  const { rows } = await query(`${repo.SELECT} WHERE ${cond.join(' AND ')} ORDER BY r.dibuat_pada DESC`, params);
  res.json(await repo.shape(rows));
};

/** GET /recipes/mine : resep milik pengguna yang login */
exports.mine = async (req, res) => {
  const { rows } = await query(`${repo.SELECT} WHERE r.pengguna_id = $1 ORDER BY r.dibuat_pada DESC`, [req.user.id]);
  res.json(await repo.shape(rows));
};

exports.get = async (req, res) => {
  const id = requireId(req.params.id), { rows } = await query(`${repo.SELECT} WHERE r.id = $1 AND ${repo.PUBLIC_WHERE}`, [id]);
  if (!rows.length) fail(404, 'Resep tidak ditemukan.');
  res.json((await repo.shape(rows))[0]);
};

exports.create = async (req, res) => {
  const c = cleanRecipe(req.body), id = repo.newId('u-');
  const photo = savePhoto(c.photo);
  try {
    await transaction(async db => {
      await db.query(`INSERT INTO resep (id, jenis, pengguna_id, nama, waktu_menit, gram, foto) VALUES ($1,'community',$2,$3,$4,$5,$6)`,
        [id, req.user.id, c.name, c.time, c.gram, photo]);
      await repo.writeLines(db, id, c.ing, c.steps);
    });
  } catch (e) { removePhoto(photo); throw e; }
  res.status(201).json(await repo.findById(id));
};

/** Ambil resep milik pengguna; 404 kalau tidak ada, 403 kalau milik orang lain. */
async function ownRecipe(req) {
  const id = requireId(req.params.id), r = await repo.rawById(id);
  if (!r) fail(404, 'Resep tidak ditemukan.');
  return r;
}

exports.update = async (req, res) => {
  const r = await ownRecipe(req);
  if (r.jenis !== 'community' || r.pengguna_id !== req.user.id) fail(403, 'Kamu hanya bisa mengedit resepmu sendiri.');
  const c = cleanRecipe(req.body), photo = savePhoto(c.photo, { keep: r.foto });
  try {
    await transaction(async db => {
      await db.query(`UPDATE resep SET nama=$2, waktu_menit=$3, gram=$4, foto=$5, diedit_pada=now() WHERE id=$1`, [r.id, c.name, c.time, c.gram, photo]);
      await repo.writeLines(db, r.id, c.ing, c.steps);
    });
  } catch (e) { if (photo !== r.foto) removePhoto(photo); throw e; }
  if (photo !== r.foto) removePhoto(r.foto);
  res.json(await repo.findById(r.id));
};

exports.remove = async (req, res) => {
  const r = await ownRecipe(req);
  if (r.jenis !== 'community' || r.pengguna_id !== req.user.id) fail(403, 'Kamu hanya bisa menghapus resepmu sendiri.');
  await query('DELETE FROM resep WHERE id = $1', [r.id]);
  await query('DELETE FROM simpanan WHERE resep_id = $1', [r.id]);   // simpanan tidak punya FK ke resep
  removePhoto(r.foto);
  res.json({ ok: true });
};

/**
 * GET /recipes/recommend : rekomendasi berdasarkan bahan aktif di stok kulkas pengguna.
 * Urut dari yang paling banyak bahan cocok. ?all=1 menampilkan juga yang tidak cocok.
 * Aturan pencocokan sama dengan yang dipakai halaman Resep di frontend.
 */
exports.recommend = async (req, res) => {
  const stock = (await query('SELECT lower(nama) AS nama FROM stok_kulkas WHERE pengguna_id = $1 AND aktif', [req.user.id])).rows.map(x => x.nama);
  const { rows } = await query(`${repo.SELECT} WHERE ${repo.PUBLIC_WHERE} ORDER BY r.dibuat_pada DESC`);
  const shaped = await repo.shape(rows);
  const scored = shaped.map(r => {
    const keys = (r.kind === 'default' && r.keys.length ? r.keys : r.ing).map(x => x.toLowerCase());
    const match = keys.filter(k => stock.some(x => x === k || x.includes(k) || (x.split(' ')[0].length > 2 && k.includes(x.split(' ')[0])))).length;
    return { ...r, match };
  }).sort((a, b) => b.match - a.match);
  res.json(req.query.all === '1' ? scored : scored.filter(r => r.match > 0));
};
