/* Bagian bersama semua halaman: helper, login, data resep, navigasi, foto */
import { PHOTOS } from './photos.js';

export const $ = (s, r = document) => r.querySelector(s);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const toastEl = $('#toast'); let tt;
export function toast(m) { toastEl.textContent = m; toastEl.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('show'), 2400); }

export const store = {
  get(k, f) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : f; } catch { return f; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }
};

/* ---------- Halaman & navigasi ---------- */
export const PAGES = [
  { name: 'Beranda', href: 'index.html' }, { name: 'Bahan', href: 'bahan.html' }, { name: 'Resep', href: 'resep.html' },
  { name: 'Simpanan', href: 'simpanan.html' }, { name: 'Tips', href: 'tips.html' }
];
export const go = (page, hash = '') => { location.href = PAGES.find(p => p.name === page).href + hash; };

/* ---------- Akun (sementara di localStorage; ganti dengan fetch() ke API Express) ---------- */
export const user = () => store.get('syf_session', null);
const dk = () => 'syf_data_' + user().toLowerCase();
export const getData = () => ({ stock: [], saved: [], eaten: 0, ...store.get(dk(), {}) });
export const setData = d => store.set(dk(), d);
export function requireLogin() {
  if (user()) return true;
  location.replace('masuk.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.hash));
  return false;
}
export async function sha(t) {
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch { return btoa(unescape(encodeURIComponent(t))); }
}

export function buildNav() {
  document.querySelectorAll('#menu a, #bottom a').forEach(a => a.addEventListener('click', () => $('#menu').classList.remove('open')));
  $('#burger').addEventListener('click', () => $('#menu').classList.toggle('open'));
  const u = user();
  $('#auth').innerHTML = u
    ? `<span>Hai, ${esc(u)}</span><button class="btn sm" id="out" type="button">Keluar</button>`
    : `<a class="btn sm" href="masuk.html">Login</a>`;
  $('#out')?.addEventListener('click', () => { try { localStorage.removeItem('syf_session'); } catch {} location.href = 'index.html'; });
}

/* ---------- Data resep (nanti bisa diambil dari database) ---------- */
export const RECIPES = [
  { id: 'dadar-kol-seledri', name: 'Telur Dadar Kol Seledri', time: 10, gram: 150, keys: ['telur ayam', 'kubis (kol)', 'seledri'],
    ing: ['2 butir telur', '1 genggam kol iris tipis', '1 batang seledri iris halus', 'Garam', 'Merica bubuk', 'Minyak goreng'],
    steps: ['Kocok lepas telur bersama garam, merica, irisan kol, dan seledri hingga rata', 'Panaskan sedikit minyak di wajan dengan api sedang', 'Tuang adonan telur, ratakan, lalu masak hingga bagian bawah kecokelatan', 'Balik telur dan masak sebentar sampai matang merata, lalu angkat dan sajikan'] },
  { id: 'orak-arik-buncis', name: 'Orak-Arik Telur Buncis', time: 10, gram: 160, keys: ['telur ayam', 'buncis'],
    ing: ['2 butir telur', '1 genggam buncis iris kecil', '1 siung bawang putih cincang', 'Garam', 'Merica bubuk', 'Minyak goreng'],
    steps: ['Tumis bawang putih dengan sedikit minyak hingga harum', 'Masukkan buncis, masak 2 menit hingga agak layu', 'Tuang telur kocok bersama garam dan merica', 'Aduk perlahan sampai telur matang, lalu angkat'] },
  { id: 'dadar-sayur-bayam', name: 'Telur Dadar Sayur Bayam', time: 10, gram: 140, keys: ['telur ayam', 'bayam', 'bawang merah'],
    ing: ['2 butir telur', '1 ikat kecil bayam, petik daunnya', '1 siung bawang merah iris', 'Garam', 'Merica bubuk', 'Minyak goreng'],
    steps: ['Kocok telur dengan bayam, bawang merah, garam, dan merica', 'Panaskan minyak di wajan dengan api sedang', 'Tuang adonan, masak hingga bawahnya kecokelatan', 'Balik, masak sebentar, lalu sajikan'] },
  { id: 'ceplok-kuah-bayam', name: 'Telur Ceplok Kuah Bening Bayam', time: 15, gram: 250, photoText: 'Foto masakan', keys: ['telur ayam', 'bayam', 'bawang putih'],
    ing: ['1 butir telur', '1 ikat bayam', '2 siung bawang putih geprek', '500 ml air', 'Garam', 'Merica bubuk', 'Minyak goreng'],
    steps: ['Ceplok telur dengan sedikit minyak, sisihkan', 'Didihkan air bersama bawang putih', 'Masukkan bayam, garam, dan merica, masak 2 menit', 'Sajikan kuah bening dengan telur ceplok di atasnya'] },
  { id: 'nasi-goreng-kulkas', name: 'Nasi Goreng Sayur Isi Kulkas', time: 15, gram: 280, photoText: 'Foto masakan', com: true, keys: ['nasi', 'telur ayam', 'wortel', 'bawang merah'],
    ing: ['1 piring nasi sisa', '1 butir telur', '1/2 buah wortel potong dadu', '2 siung bawang merah iris', 'Kecap manis', 'Garam', 'Minyak goreng'],
    steps: ['Tumis bawang merah hingga harum', 'Masukkan wortel, masak sampai agak empuk', 'Geser ke pinggir, buat orak-arik telur', 'Masukkan nasi, kecap, dan garam, aduk rata hingga panas'] }
];
/** Resep bawaan + resep komunitas yang dikirim pengguna (tersimpan di localStorage) */
export function allRecipes() {
  const mine = store.get('syf_community', []).map((c, i) => ({
    id: c.id || 'u-lama-' + i, name: c.name, time: c.time || null, gram: c.gram || Math.max(100, c.ing.length * 50),
    com: true, user: true, by: c.by, photo: c.photo || '', keys: c.ing.map(x => x.toLowerCase()), ing: c.ing, steps: c.steps
  }));
  return [...RECIPES, ...mine];
}
export const timeTxt = r => r.time ? r.time + ' menit' : 'Waktu fleksibel';
export const rec = id => allRecipes().find(r => r.id === id);
export const isSaved = id => !!user() && getData().saved.includes(id);
/** true = disimpan, false = dihapus, null = belum login */
export function toggleSave(id) {
  if (!requireLogin()) return null;
  const d = getData(), i = d.saved.indexOf(id);
  i < 0 ? d.saved.push(id) : d.saved.splice(i, 1);
  setData(d); toast(i < 0 ? 'Resep disimpan ke Simpanan.' : 'Dihapus dari Simpanan.');
  return i < 0;
}

/* ---------- Foto: diatur developer di src/photos.js (pengguna tidak bisa mengganti) ---------- */
function renderPhoto(slot) {
  const key = slot.dataset.photo, old = $('img', slot);
  if (old) old.remove();
  const set = slot._src || PHOTOS[key], img = document.createElement('img');
  img.alt = slot.dataset.label || 'Foto'; img.onerror = () => img.remove();
  img.src = set ? (/^(https?:|\/|data:)/.test(set) ? set : import.meta.env.BASE_URL + set) : `${import.meta.env.BASE_URL}images/${key}.jpg`;
  slot.appendChild(img);
}
export function bindPhotos(root = document) {
  root.querySelectorAll('.photo[data-photo]').forEach(s => { if (s.dataset.bound) return; s.dataset.bound = 1; if (s.dataset.nophoto) return; renderPhoto(s); });
}

/* ---------- Kartu resep (dipakai Beranda, Resep, Simpanan) ---------- */
export function cardEl(r, { match = null, onSave } = {}) {
  const el = document.createElement('article'); el.className = 'card'; el.tabIndex = 0;
  const btn = '<button class="btn" type="button"></button>';
  el.innerHTML = `<div class="photo" data-photo="recipe-${r.id}" data-label="${esc(r.name)}">${r.photoText || 'Foto: ' + esc(r.name)}</div>
    <div class="body"><h3>${esc(r.name)}</h3><div class="chips">${r.com ? '<span class="chip">Komunitas</span>' : ''}<span class="chip">${timeTxt(r)}</span><span class="chip g">± ${r.gram} g</span></div>
    ${match == null ? btn : `<div class="foot"><span>${match} bahan cocok</span>${btn}</div>`}</div>`;
  const ph = $('.photo', el); if (r.user) { if (r.photo) ph._src = r.photo; else ph.dataset.nophoto = 1; }
  const b = $('.btn', el), paint = () => { const on = isSaved(r.id); b.textContent = on ? 'Tersimpan' : 'Simpan'; b.classList.toggle('saved', on); };
  paint();
  b.addEventListener('click', e => { e.stopPropagation(); const on = toggleSave(r.id); if (on == null) return; paint(); onSave && onSave(on); });
  const open = () => go('Resep', '#' + r.id);
  el.addEventListener('click', open); el.addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
  bindPhotos(el); return el;
}