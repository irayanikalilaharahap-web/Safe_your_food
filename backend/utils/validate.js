// Fungsi validasi dan pembersih input. Batasnya sama dengan yang dipakai frontend.
const { fail } = require('./errors');

const LIM = { name: 60, line: 300, step: 1000, key: 60, lines: 60 };
const USERNAME_RE = /^[A-Za-z0-9._]{3,20}$/;
const KEY_RE = /^[a-z0-9._]{1,40}$/;
const ID_RE = /^[A-Za-z0-9_-]{1,100}$/;

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

function lines(v, max, label, maxLen) {
  if (!Array.isArray(v)) fail(400, `${label} tidak valid.`);
  const out = v.map(x => str(x, maxLen)).filter(Boolean);
  if (out.length > max) fail(400, `${label} terlalu banyak (maksimal ${max}).`);
  return out;
}

function intInRange(v, min, max, label, { optional = false } = {}) {
  if (v == null || v === '') { if (optional) return null; fail(400, `${label} wajib diisi.`); }
  const n = Math.round(Number(v));
  if (!Number.isFinite(n) || n < min || n > max) fail(400, `${label} tidak valid.`);
  return n;
}

/** Validasi isi resep (dipakai untuk resep komunitas dan resep bawaan admin). */
function cleanRecipe(b, { withKeys = false } = {}) {
  b = b || {};
  const name = str(b.name, LIM.name);
  const ing = lines(b.ing, LIM.lines, 'Daftar bahan', LIM.line);
  const steps = lines(b.steps, LIM.lines, 'Langkah', LIM.step);
  if (!name || !ing.length || !steps.length) fail(400, 'Nama resep, bahan, dan langkah wajib diisi.');
  return {
    name, ing, steps,
    time: intInRange(b.time, 1, 100000, 'Waktu memasak', { optional: true }),
    gram: intInRange(b.gram, 1, 100000, 'Berat', { optional: true }),
    photo: typeof b.photo === 'string' ? b.photo : '',
    keys: withKeys ? lines(b.keys ?? [], 30, 'Bahan utama', LIM.key).map(x => x.toLowerCase()) : [],
    home: withKeys && b.home ? true : false,
  };
}

const requireId = (v, label = 'ID') => { if (!ID_RE.test(String(v))) fail(400, `${label} tidak valid.`); return String(v); };
const requireInt = (v, label = 'ID') => { const n = Number(v); if (!Number.isInteger(n) || n < 1 || n > 2147483647) fail(400, `${label} tidak valid.`); return n; };

module.exports = { LIM, USERNAME_RE, KEY_RE, ID_RE, str, lines, intInRange, cleanRecipe, requireId, requireInt };
