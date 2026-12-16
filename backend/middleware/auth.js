// Sesi memakai JWT di cookie httpOnly (tidak bisa dibaca JavaScript di browser).
const jwt = require('jsonwebtoken');
const { query } = require('../db');
const { fail, wrap } = require('../utils/errors');

const USER_COOKIE = 'syf_token';
const ADMIN_COOKIE = 'syf_admin';
const USER_TTL_MS = 7 * 24 * 3600 * 1000;
const ADMIN_TTL_MS = 30 * 60 * 1000;   // admin otomatis keluar setelah 30 menit tidak aktif

const secret = () => {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) throw new Error('JWT_SECRET belum diisi atau kurang dari 32 karakter (lihat .env.example).');
  return s;
};
const cookieOpts = maxAge => ({
  httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge, path: '/',
});

const setUserSession = (res, userId) =>
  res.cookie(USER_COOKIE, jwt.sign({ uid: userId, t: 'user' }, secret(), { expiresIn: USER_TTL_MS / 1000 }), cookieOpts(USER_TTL_MS));
const clearUserSession = res => res.clearCookie(USER_COOKIE, cookieOpts(0));
const setAdminSession = res =>
  res.cookie(ADMIN_COOKIE, jwt.sign({ t: 'admin' }, secret(), { expiresIn: ADMIN_TTL_MS / 1000 }), cookieOpts(ADMIN_TTL_MS));
const clearAdminSession = res => res.clearCookie(ADMIN_COOKIE, cookieOpts(0));

function readToken(req, cookie, type) {
  const tok = req.cookies && req.cookies[cookie];
  if (!tok) return null;
  try { const p = jwt.verify(tok, secret()); return p.t === type ? p : null; } catch { return null; }
}

/** Ambil pengguna dari sesi tanpa memaksa login. Pengguna yang diblokir dianggap tidak login. */
async function currentUser(req) {
  const p = readToken(req, USER_COOKIE, 'user');
  if (!p) return null;
  const { rows } = await query(
    `SELECT p.id, p.username, p.username_key FROM pengguna p
      WHERE p.id = $1 AND NOT EXISTS (SELECT 1 FROM daftar_blokir b WHERE b.username_key = p.username_key)`, [p.uid]);
  return rows[0] || null;
}

/** Middleware: wajib login. Mengisi req.user. */
const requireUser = wrap(async (req, res, next) => {
  const u = await currentUser(req);
  if (!u) { clearUserSession(res); fail(401, 'Silakan masuk dulu.'); }
  req.user = u; next();
});

/** Middleware: wajib admin. Setiap permintaan memperpanjang sesi admin (idle timeout). */
const requireAdmin = (req, res, next) => {
  if (!readToken(req, ADMIN_COOKIE, 'admin')) { clearAdminSession(res); return next(Object.assign(new Error('Sesi admin berakhir. Silakan masuk lagi.'), { status: 401 })); }
  setAdminSession(res); next();
};
const isAdmin = req => !!readToken(req, ADMIN_COOKIE, 'admin');

module.exports = { currentUser, requireUser, requireAdmin, isAdmin, setUserSession, clearUserSession, setAdminSession, clearAdminSession };
