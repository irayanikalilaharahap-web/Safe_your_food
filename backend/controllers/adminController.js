// Panel admin: login dengan kode saja, statistik, moderasi resep, pengguna, ekspor.
const bcrypt = require('bcryptjs');
const { query, transaction } = require('../db');
const { fail } = require('../utils/errors');
const { cleanRecipe, requireId, KEY_RE } = require('../utils/validate');
const { savePhoto, removePhoto } = require('../utils/images');
const repo = require('../utils/recipeRepo');
const limiter = require('../middleware/loginLimiter');
const { isAdmin, setAdminSession, clearAdminSession } = require('../middleware/auth');
const tips = require('./tipsController');

const getHash = async () => (await query('SELECT kode_hash FROM admin ORDER BY id LIMIT 1')).rows[0]?.kode_hash || null;
const DUMMY = bcrypt.hashSync('dummy-kode-admin-waktu-konstan', 12);

/* ---------- sesi admin ---------- */
exports.login = async (req, res) => {
  const pw = typeof req.body.password === 'string' ? req.body.password.slice(0, 72) : '';
  if (!pw) fail(400, 'Isi kode admin.');
  limiter.check('admin');
  const hash = await getHash();
  const ok = await bcrypt.compare(pw, hash || DUMMY);
  if (!hash || !ok) { limiter.recordFail('admin'); fail(401, 'Kode admin salah.'); }
  limiter.clear('admin');
  setAdminSession(res);
  res.json({ name: 'Admin' });
};
exports.logout = (req, res) => { clearAdminSession(res); res.json({ ok: true }); };
exports.me = async (req, res) => {
  const on = isAdmin(req);
  if (on) setAdminSession(res);
  res.json({ name: on ? 'Admin' : null, configured: !!(await getHash()) });
};

/* ---------- statistik & ekspor ---------- */
exports.stats = async (req, res) => {
  const { rows } = await query(`SELECT
    (SELECT count(*) FROM pengguna)::int AS users,
    (SELECT count(*) FROM resep WHERE jenis='community')::int AS community,
    (SELECT count(*) FROM resep WHERE jenis='community' AND disembunyikan)::int AS hidden,
    (SELECT count(*) FROM daftar_blokir)::int AS banned,
    (SELECT count(*) FROM resep WHERE jenis='default')::int AS bawaan,
    (SELECT count(*) FROM stok_kulkas)::int AS stok,
    (SELECT count(*) FROM simpanan)::int AS simpanan`);
  res.json(rows[0]);
};

exports.exportAll = async (req, res) => {
  const [users, recipes, banned] = await Promise.all([
    query(`SELECT p.username_key, p.username, p.dibuat_pada,
             COALESCE((SELECT json_agg(json_build_object('name', s.nama, 'cat', s.kategori, 'g', s.gram, 'on', s.aktif) ORDER BY s.id) FROM stok_kulkas s WHERE s.pengguna_id = p.id), '[]') AS stock,
             COALESCE((SELECT json_agg(m.resep_id ORDER BY m.disimpan_pada) FROM simpanan m WHERE m.pengguna_id = p.id), '[]') AS saved
           FROM pengguna p ORDER BY p.id`),
    query(`${repo.SELECT} ORDER BY r.dibuat_pada DESC`),
    query('SELECT username_key FROM daftar_blokir ORDER BY id'),
  ]);
  const shaped = (await repo.shape(recipes.rows, { admin: true })).map(({ photo, ...r }) => ({ ...r, has_photo: !!photo }));
  res.json({
    exported_at: new Date().toISOString(),
    users: users.rows.map(u => ({ username_key: u.username_key, display_name: u.username, stock: u.stock, saved: u.saved, created_at: u.dibuat_pada })),
    recipes: shaped, tips: await tips.loadTips(), banned_names: banned.rows.map(b => b.username_key),
  });
};

/* ---------- resep bawaan admin (jenis = default) ---------- */
exports.defaultList = async (req, res) => {
  const { rows } = await query(`${repo.SELECT} WHERE r.jenis = 'default' ORDER BY r.dibuat_pada DESC`);
  res.json(await repo.shape(rows));
};
exports.defaultCreate = async (req, res) => {
  const c = cleanRecipe(req.body, { withKeys: true }), id = repo.newId('d-'), photo = savePhoto(c.photo);
  try {
    await transaction(async db => {
      await db.query(`INSERT INTO resep (id, jenis, nama, waktu_menit, gram, foto, tampil_beranda, kata_kunci) VALUES ($1,'default',$2,$3,$4,$5,$6,$7)`,
        [id, c.name, c.time, c.gram, photo, c.home, c.keys]);
      await repo.writeLines(db, id, c.ing, c.steps);
    });
  } catch (e) { removePhoto(photo); throw e; }
  res.status(201).json(await repo.findById(id));
};
exports.defaultUpdate = async (req, res) => {
  const id = requireId(req.params.id), r = await repo.rawById(id);
  if (!r || r.jenis !== 'default') fail(404, 'Resep tidak ditemukan.');
  const c = cleanRecipe(req.body, { withKeys: true }), photo = savePhoto(c.photo, { keep: r.foto });
  try {
    await transaction(async db => {
      await db.query(`UPDATE resep SET nama=$2, waktu_menit=$3, gram=$4, foto=$5, tampil_beranda=$6, kata_kunci=$7, diedit_pada=now() WHERE id=$1`,
        [id, c.name, c.time, c.gram, photo, c.home, c.keys]);
      await repo.writeLines(db, id, c.ing, c.steps);
    });
  } catch (e) { if (photo !== r.foto) removePhoto(photo); throw e; }
  if (photo !== r.foto) removePhoto(r.foto);
  res.json(await repo.findById(id));
};
exports.defaultRemove = async (req, res) => {
  const id = requireId(req.params.id), r = await query(`DELETE FROM resep WHERE id = $1 AND jenis = 'default' RETURNING foto`, [id]);
  if (r.rowCount) { await query('DELETE FROM simpanan WHERE resep_id = $1', [id]); removePhoto(r.rows[0].foto); }
  res.json({ ok: true });
};

/* ---------- moderasi resep komunitas ---------- */
exports.communityList = async (req, res) => {
  const { rows } = await query(`${repo.SELECT} WHERE r.jenis = 'community' ORDER BY r.dibuat_pada DESC`);
  res.json(await repo.shape(rows, { admin: true }));
};
exports.communityHide = async (req, res) => {
  const r = await query(`UPDATE resep SET disembunyikan = $2 WHERE id = $1 AND jenis = 'community'`, [requireId(req.params.id), !!req.body.hidden]);
  if (!r.rowCount) fail(404, 'Resep tidak ditemukan.');
  res.json({ ok: true });
};
exports.communityRemove = async (req, res) => {
  const id = requireId(req.params.id), r = await query(`DELETE FROM resep WHERE id = $1 AND jenis = 'community' RETURNING foto`, [id]);
  if (r.rowCount) { await query('DELETE FROM simpanan WHERE resep_id = $1', [id]); removePhoto(r.rows[0].foto); }
  res.json({ ok: true });
};

/* ---------- pengguna ---------- */
const keyOf = v => { const k = String(v).toLowerCase(); if (!KEY_RE.test(k)) fail(400, 'Nama tidak valid.'); return k; };

exports.users = async (req, res) => {
  const { rows } = await query(`
    SELECT p.username_key AS k, p.username AS name, true AS has,
           EXISTS (SELECT 1 FROM daftar_blokir b WHERE b.username_key = p.username_key) AS banned,
           (SELECT count(*) FROM resep r WHERE r.pengguna_id = p.id)::int AS posts,
           (SELECT count(*) FROM simpanan s WHERE s.pengguna_id = p.id)::int AS saved
      FROM pengguna p
    UNION ALL
    SELECT b.username_key, b.username_key, false, true, 0, 0 FROM daftar_blokir b
      WHERE NOT EXISTS (SELECT 1 FROM pengguna p WHERE p.username_key = b.username_key)
    ORDER BY name`);
  res.json(rows.sort((a, b) => a.name.localeCompare(b.name)));
};
exports.ban = async (req, res) => {
  const k = keyOf(req.params.key);
  await query(`INSERT INTO daftar_blokir (username_key, pengguna_id) VALUES ($1::varchar, (SELECT id FROM pengguna WHERE username_key = $1::varchar)) ON CONFLICT DO NOTHING`, [k]);
  res.json({ ok: true });
};
exports.unban = async (req, res) => {
  await query('DELETE FROM daftar_blokir WHERE username_key = $1', [keyOf(req.params.key)]);
  res.json({ ok: true });
};
exports.removeUser = async (req, res) => {
  const k = keyOf(req.params.key);
  const u = (await query('SELECT id FROM pengguna WHERE username_key = $1', [k])).rows[0];
  if (!u) fail(404, 'Akun tidak ditemukan.');
  const photos = (await query('SELECT foto FROM resep WHERE pengguna_id = $1', [u.id])).rows.map(r => r.foto);
  const ids = (await query('SELECT id FROM resep WHERE pengguna_id = $1', [u.id])).rows.map(r => r.id);
  await transaction(async db => {
    await db.query('DELETE FROM simpanan WHERE resep_id = ANY($1)', [ids]);
    await db.query('DELETE FROM pengguna WHERE id = $1', [u.id]);   // stok, simpanan, resep ikut terhapus (ON DELETE CASCADE)
  });
  photos.forEach(removePhoto);
  res.json({ ok: true });
};
