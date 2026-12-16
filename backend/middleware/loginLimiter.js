// Pembatas percobaan login: 3 kali salah = terkunci 30 detik, berlipat dua sampai maksimal 15 menit.
// Disimpan di memori server (hilang saat server restart; cukup untuk satu server).
const { fail } = require('../utils/errors');

const locks = new Map();   // id -> { fails, level, until }

function check(id) {
  const e = locks.get(id);
  if (e && e.until > Date.now()) {
    const s = Math.ceil((e.until - Date.now()) / 1000);
    fail(429, `Terlalu banyak percobaan. Coba lagi dalam ${s} detik.`, { retryAfter: s });
  }
}
function recordFail(id) {
  const e = locks.get(id) || { fails: 0, level: 0, until: 0 };
  if (++e.fails >= 3) { e.level++; e.fails = 0; e.until = Date.now() + Math.min(30 * 2 ** (e.level - 1), 900) * 1000; }
  locks.set(id, e);
}
const clear = id => locks.delete(id);

// Bersihkan data kedaluwarsa tiap 10 menit
setInterval(() => { for (const [k, v] of locks) if (v.until < Date.now() - 3600_000) locks.delete(k); }, 600_000).unref();

module.exports = { check, recordFail, clear };
