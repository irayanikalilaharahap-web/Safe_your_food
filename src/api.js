/* Penghubung ke backend (Express + PostgreSQL).
 *
 * Semua halaman memanggil api('GET', '/recipes'), api('POST', '/auth/login', {...}), dst.
 * Fungsi ini meneruskannya ke REST API di alamat /api (saat pengembangan diteruskan oleh proxy Vite ke http://localhost:3000).
 * Sesi login disimpan server di cookie httpOnly, jadi tidak ada data sesi atau kata sandi di browser.
 * Kalau backend ada di alamat lain, buat file .env di folder frontend berisi: VITE_API_URL=https://alamat-backend/api
 */
const API_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(status, message, data) { super(message); this.status = status; this.data = data || {}; }
}

export async function api(method, path, body, opts = {}) {
  let res;
  try {
    res = await fetch(API_URL + path, {
      method,
      credentials: 'include',
      keepalive: !!opts.keepalive,
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Tidak bisa terhubung ke server. Pastikan backend sudah berjalan.');
  }
  let data = null;
  try { data = await res.json(); } catch { /* balasan kosong */ }
  if (!res.ok) throw new ApiError(res.status, (data && data.message) || 'Terjadi kesalahan di server.', data || {});
  return data;
}
