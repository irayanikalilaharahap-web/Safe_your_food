const bcrypt = require('bcryptjs');
const { query } = require('../db');
const { fail } = require('../utils/errors');
const { USERNAME_RE, str } = require('../utils/validate');
const limiter = require('../middleware/loginLimiter');
const { currentUser, setUserSession, clearUserSession } = require('../middleware/auth');

const ROUNDS = 12;
// Hash palsang supaya waktu pemeriksaan sama walau nama tidak ada (mencegah penebakan nama pengguna)
const DUMMY_HASH = bcrypt.hashSync('dummy-password-untuk-waktu-konstan', ROUNDS);

exports.register = async (req, res) => {
  const name = str(req.body.name, 20), pw = typeof req.body.password === 'string' ? req.body.password : '';
  if (!name || !pw) fail(400, 'Nama dan kata sandi wajib diisi.');
  if (!USERNAME_RE.test(name)) fail(400, 'Nama 3–20 karakter, hanya huruf, angka, titik, atau garis bawah.');
  if (pw.length < 6) fail(400, 'Kata sandi minimal 6 karakter.');
  if (pw.length > 72) fail(400, 'Kata sandi terlalu panjang (maksimal 72 karakter).');   // batas bcrypt
  const key = name.toLowerCase();
  const taken = await query(
    `SELECT 1 FROM pengguna WHERE username_key = $1 UNION SELECT 1 FROM daftar_blokir WHERE username_key = $1`, [key]);
  if (taken.rowCount) fail(409, `Nama “${name}” sudah dipakai. Silakan ganti dengan nama baru.`);
  const hash = await bcrypt.hash(pw, ROUNDS);
  let user;
  try {
    user = (await query('INSERT INTO pengguna (username, username_key, password_hash) VALUES ($1,$2,$3) RETURNING id, username', [name, key, hash])).rows[0];
  } catch (e) { if (e.code === '23505') fail(409, `Nama “${name}” sudah dipakai. Silakan ganti dengan nama baru.`); throw e; }
  setUserSession(res, user.id);
  res.status(201).json({ name: user.username });
};

exports.login = async (req, res) => {
  const name = str(req.body.name, 20), pw = typeof req.body.password === 'string' ? req.body.password.slice(0, 72) : '';
  if (!name || !pw) fail(400, 'Nama dan kata sandi wajib diisi.');
  const key = name.toLowerCase(), lockId = 'u|' + key;
  limiter.check(lockId);
  const { rows } = await query('SELECT id, username, password_hash FROM pengguna WHERE username_key = $1', [key]);
  const u = rows[0];
  const ok = await bcrypt.compare(pw, u ? u.password_hash : DUMMY_HASH);
  if (!u || !ok) { limiter.recordFail(lockId); fail(401, 'Nama atau kata sandi salah.'); }
  limiter.clear(lockId);
  if ((await query('SELECT 1 FROM daftar_blokir WHERE username_key = $1', [key])).rowCount)
    fail(403, 'Akun ini diblokir oleh admin. Hubungi pengelola aplikasi.');
  setUserSession(res, u.id);
  res.json({ name: u.username });
};

exports.logout = (req, res) => { clearUserSession(res); res.json({ ok: true }); };

exports.me = async (req, res) => {
  const u = await currentUser(req);
  if (!u) clearUserSession(res);
  res.json({ name: u ? u.username : null });
};
