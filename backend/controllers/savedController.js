// Simpanan (resep favorit) milik pengguna yang login.
const { query } = require('../db');
const { fail } = require('../utils/errors');
const { requireId } = require('../utils/validate');
const repo = require('../utils/recipeRepo');

/** GET /simpanan : id semua resep tersimpan, plus detail untuk resep yang ada di database */
exports.list = async (req, res) => {
  const ids = (await query('SELECT resep_id FROM simpanan WHERE pengguna_id = $1 ORDER BY disimpan_pada DESC', [req.user.id])).rows.map(r => r.resep_id);
  const { rows } = await query(`${repo.SELECT} WHERE r.id = ANY($1) AND ${repo.PUBLIC_WHERE}`, [ids]);
  const recipes = await repo.shape(rows);
  res.json({ ids, recipes });
};

exports.add = async (req, res) => {
  const id = requireId(req.params.resepId, 'ID resep');
  // Resep dari database harus ada; id lain dianggap resep bawaan yang ada di kode frontend
  if (/^[ud]-/.test(id) && !(await repo.rawById(id))) fail(404, 'Resep tidak ditemukan.');
  const r = await query('INSERT INTO simpanan (pengguna_id, resep_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [req.user.id, id]);
  res.status(r.rowCount ? 201 : 200).json({ ok: true, saved: true });
};

exports.remove = async (req, res) => {
  const r = await query('DELETE FROM simpanan WHERE pengguna_id = $1 AND resep_id = $2', [req.user.id, requireId(req.params.resepId, 'ID resep')]);
  if (!r.rowCount) fail(404, 'Resep ini tidak ada di simpananmu.');
  res.json({ ok: true, saved: false });
};
