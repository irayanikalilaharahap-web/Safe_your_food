/* Bagian bersama semua halaman: helper, login, data resep, navigasi, foto */
import { PHOTOS } from './photos.js';
import { EXTRA_RECIPES } from './recipes-extra.js';
import { api } from './api.js';

export const $ = (s, r = document) => r.querySelector(s);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const EYE = `<button type="button" class="eye" aria-label="Tampilkan kata sandi" aria-pressed="false"><svg class="on" viewBox="0 0 24 24"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg><svg class="off" viewBox="0 0 24 24"><path d="M17.94 17.94A10.9 10.9 0 0 1 12 19C5 19 1 12 1 12a18.5 18.5 0 0 1 5.06-5.94M9.9 4.24A10.9 10.9 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M1 1l22 22"/></svg></button>`;
export function bindEyes(root) {
  root.querySelectorAll('.eye').forEach(b => b.onclick = () => {
    const i = b.parentElement.querySelector('input'), show = i.type === 'password';
    i.type = show ? 'text' : 'password';
    b.classList.toggle('show', show);
    b.setAttribute('aria-pressed', show);
    b.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
  });
}

const toastEl = $('#toast'); let tt;
export function toast(m) { toastEl.textContent = m; toastEl.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('show'), 2400); }

const state = { me: null, data: { stock: [], saved: [], eaten: 0 }, recipes: [] };

export async function refreshRecipes() { state.recipes = await api('GET', '/recipes'); }

async function init() {
  try {
    const [me] = await Promise.all([api('GET', '/auth/me'), refreshRecipes()]);
    state.me = me.name;
    if (state.me) state.data = { stock: [], saved: [], eaten: 0, ...(await api('GET', '/me/data')) };
  } catch (e) {
    toast(e.message);
    document.body.insertAdjacentHTML('afterbegin', `<div class="srvdown" role="alert" style="background:#fdecea;color:#8a1c12;padding:10px 16px;text-align:center;font-weight:600">${esc(e.message)}</div>`);
  }
}
await init();

export const PAGES = [
  { name: 'Beranda', href: 'index.html' }, { name: 'Bahan', href: 'bahan.html' }, { name: 'Resep', href: 'resep.html' },
  { name: 'Simpanan', href: 'simpanan.html' }, { name: 'Tips', href: 'tips.html' }
];
export const go = async (page, hash = '') => { await saved(); location.href = PAGES.find(p => p.name === page).href + hash; };

export const user = () => state.me;

/* Stok & simpanan: dibaca dari salinan di memori, perubahan disimpan ke penyimpanan browser di latar belakang */
export const getData = () => state.data;
let dirty = false, flushing = null;
async function flush() {
  while (dirty) {
    dirty = false;
    try { await api('PUT', '/me/data', state.data, { keepalive: true }); }
    catch (e) { toast(e.status === 401 ? 'Sesi berakhir. Silakan masuk lagi.' : 'Gagal menyimpan: ' + e.message); }
  }
  flushing = null;
}
export const setData = d => { state.data = d; dirty = true; flushing ||= flush(); return true; };
export const saved = async () => { while (flushing) await flushing; };

export function requireLogin() {
  if (user()) return true;
  location.replace('masuk.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.hash));
  return false;
}

export function buildNav() {
  document.querySelectorAll('#menu a, #bottom a').forEach(a => a.addEventListener('click', () => $('#menu').classList.remove('open')));
  $('#burger').addEventListener('click', () => $('#menu').classList.toggle('open'));
  const u = user();
  $('#auth').innerHTML = u
    ? `<span>Hai, ${esc(u)}</span><button class="btn sm" id="out" type="button">Keluar</button>`
    : `<a class="btn sm" href="masuk.html">Login</a>`;
  $('#out')?.addEventListener('click', async () => { await saved(); try { await api('POST', '/auth/logout'); } catch { /* abaikan */ } location.href = 'index.html'; });
}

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
].concat(EXTRA_RECIPES);
export function allRecipes() {
  const fromServer = state.recipes.map(c => c.kind === 'default'
    ? { id: c.id, name: c.name, time: c.time || null, gram: c.gram || Math.max(100, c.ing.length * 50), adm: true, home: !!c.home,
        photo: c.photo || '', keys: (c.keys && c.keys.length ? c.keys : c.ing).map(x => x.toLowerCase()), ing: c.ing, steps: c.steps }
    : { id: c.id, name: c.name, time: c.time || null, gram: c.gram || Math.max(100, c.ing.length * 50),
        com: true, user: true, by: c.by, photo: c.photo || '', keys: c.ing.map(x => x.toLowerCase()), ing: c.ing, steps: c.steps });
  return [...RECIPES, ...fromServer.filter(r => r.adm), ...fromServer.filter(r => r.user)];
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

export function cardEl(r, { match = null, onSave } = {}) {
  const el = document.createElement('article'); el.className = 'card'; el.tabIndex = 0;
  const btn = '<button class="btn" type="button"></button>';
  el.innerHTML = `<div class="photo" data-photo="recipe-${r.id}" data-label="${esc(r.name)}">${r.photoText || 'Foto: ' + esc(r.name)}</div>
    <div class="body"><h3>${esc(r.name)}</h3><div class="chips">${r.com ? '<span class="chip">Komunitas</span>' : ''}<span class="chip">${timeTxt(r)}</span><span class="chip g">± ${r.gram} g</span></div>
    ${match == null ? btn : `<div class="foot"><span>${match} bahan cocok</span>${btn}</div>`}</div>`;
  const ph = $('.photo', el); if (r.user || r.adm) { if (r.photo) ph._src = r.photo; else ph.dataset.nophoto = 1; }
  const b = $('.btn', el), paint = () => { const on = isSaved(r.id); b.textContent = on ? 'Tersimpan' : 'Simpan'; b.classList.toggle('saved', on); };
  paint();
  b.addEventListener('click', e => { e.stopPropagation(); const on = toggleSave(r.id); if (on == null) return; paint(); onSave && onSave(on); });
  const open = () => go('Resep', '#' + r.id);
  el.addEventListener('click', open); el.addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
  bindPhotos(el); return el;
}