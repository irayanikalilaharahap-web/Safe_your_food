// Tips makanan. Publik hanya membaca; admin mengelola lewat adminController.
const { query, transaction } = require('../db');
const { fail } = require('../utils/errors');
const { str, requireInt } = require('../utils/validate');
const { savePhoto, removePhoto } = require('../utils/images');

/** Bentuk yang dipakai halaman Tips: { feature: {t,p,photo}, list: [[judul, isi, selang, foto], ...] } atau {} bila belum diatur */
async function loadTips() {
  const { rows } = await query(`SELECT id, jenis, judul, isi, selang, foto FROM tips ORDER BY jenis DESC, urutan, id`);
  if (!rows.length) return {};
  const f = rows.find(r => r.jenis === 'utama');
  return {
    feature: f ? { t: f.judul, p: f.isi, photo: f.foto } : undefined,
    list: rows.filter(r => r.jenis === 'daftar').map(r => [r.judul, r.isi, r.selang ? 1 : 0, r.foto]),
  };
}
exports.loadTips = loadTips;

exports.list = async (req, res) => res.json(await loadTips());

/** Daftar tips lengkap dengan id, untuk CRUD per tips (admin) */
exports.listRaw = async (req, res) => {
  const { rows } = await query('SELECT id, jenis, urutan, judul, isi, selang, foto FROM tips ORDER BY jenis DESC, urutan, id');
  res.json(rows.map(r => ({ id: r.id, kind: r.jenis, order: r.urutan, title: r.judul, text: r.isi, alt: r.selang, photo: r.foto })));
};

function cleanTip(b) {
  const t = str(b.title ?? b.t, 60), p = str(b.text ?? b.p, 300);
  if (!t || !p) fail(400, 'Setiap tip harus punya judul dan isi.');
  return { t, p, alt: !!(b.alt ?? b.selang), photo: savePhoto(typeof (b.photo) === 'string' ? b.photo : '', { allowStatic: true }) };
}

exports.create = async (req, res) => {
  const c = cleanTip(req.body ?? {});
  const { rows } = await query(
    `INSERT INTO tips (jenis, urutan, judul, isi, selang, foto)
     VALUES ('daftar', COALESCE((SELECT MAX(urutan) FROM tips WHERE jenis='daftar'),0)+1, $1,$2,$3,$4) RETURNING id`,
    [c.t, c.p, c.alt, c.photo]);
  res.status(201).json({ id: rows[0].id });
};

exports.update = async (req, res) => {
  const id = requireInt(req.params.id), old = (await query('SELECT foto FROM tips WHERE id = $1', [id])).rows[0];
  if (!old) fail(404, 'Tips tidak ditemukan.');
  const c = cleanTip(req.body ?? {});
  await query('UPDATE tips SET judul=$2, isi=$3, selang=$4, foto=$5 WHERE id=$1', [id, c.t, c.p, c.alt, c.photo]);
  if (old.foto !== c.photo) removePhoto(old.foto);
  res.json({ ok: true });
};

exports.remove = async (req, res) => {
  const r = await query('DELETE FROM tips WHERE id = $1 RETURNING foto', [requireInt(req.params.id)]);
  if (!r.rowCount) fail(404, 'Tips tidak ditemukan.');
  removePhoto(r.rows[0].foto);
  res.json({ ok: true });
};

/** PUT /admin/tips : ganti seluruh isi halaman Tips sekaligus (dipakai panel admin frontend) */
exports.replaceAll = async (req, res) => {
  const b = req.body || {}, f = b.feature || {}, list = b.list;
  const ft = str(f.t, 80), fp = str(f.p, 400);
  if (!ft || !fp) fail(400, 'Judul dan isi Tips utama wajib diisi.');
  if (!Array.isArray(list) || list.length > 50) fail(400, 'Daftar tips tidak valid.');
  const oldPhotos = (await query('SELECT foto FROM tips')).rows.map(r => r.foto);
  const newPhotos = [];
  const keep = new Set(oldPhotos);
  const photo = v => { const p = savePhoto(v, { keep: keep.has(v) ? v : '', allowStatic: true }); newPhotos.push(p); return p; };
  try {
    const rows = list.map(x => {
      if (!Array.isArray(x)) fail(400, 'Daftar tips tidak valid.');
      const t = str(x[0], 60), p = str(x[1], 300);
      if (!t || !p) fail(400, 'Setiap tip harus punya judul dan isi.');
      return [t, p, !!x[2], photo(x[3])];
    });
    const fphoto = photo(f.photo);
    await transaction(async db => {
      await db.query('DELETE FROM tips');
      await db.query(`INSERT INTO tips (jenis, urutan, judul, isi, selang, foto) VALUES ('utama',0,$1,$2,false,$3)`, [ft, fp, fphoto]);
      for (let i = 0; i < rows.length; i++) await db.query(`INSERT INTO tips (jenis, urutan, judul, isi, selang, foto) VALUES ('daftar',$1,$2,$3,$4,$5)`, [i + 1, ...rows[i]]);
    });
  } catch (e) { newPhotos.filter(p => !keep.has(p)).forEach(removePhoto); throw e; }
  oldPhotos.filter(p => !newPhotos.includes(p)).forEach(removePhoto);
  res.json({ ok: true });
};

/** DELETE /admin/tips : kosongkan, frontend kembali memakai Tips bawaan */
exports.clear = async (req, res) => {
  const old = (await query('DELETE FROM tips RETURNING foto')).rows;
  old.forEach(r => removePhoto(r.foto));
  res.json({ ok: true });
};
