/* Halaman Masuk & Daftar */
import { $, esc, user, buildNav, EYE, bindEyes } from './common.js';
import { api } from './api.js';

const app = $('#app');
function render() {
  const daftar = location.hash === '#daftar';
  app.innerHTML = `<div class="authcard panel"><h3>${daftar ? 'Buat akun baru' : 'Selamat datang kembali'}</h3><div class="pb">
    <div class="seg"><button type="button" data-t="masuk" class="${daftar ? '' : 'on'}">Masuk</button><button type="button" data-t="daftar" class="${daftar ? 'on' : ''}">Daftar</button></div>
    <form id="f" novalidate><label class="f">Nama pengguna<input type="text" id="u" autocomplete="username" maxlength="20"></label>
    <label class="f">Kata sandi<span class="pw"><input type="password" id="p" autocomplete="${daftar ? 'new-password' : 'current-password'}">${EYE}</span></label>
    ${daftar ? '<label class="f">Ulangi kata sandi<span class="pw"><input type="password" id="p2" autocomplete="new-password">' + EYE + '</span></label><p class="hint">Nama 3–20 karakter (huruf, angka, titik, garis bawah). Kata sandi minimal 6 karakter.</p>' : ''}
    <div id="e"></div><button class="btn wide" type="submit">${daftar ? 'Daftar' : 'Masuk'}</button></form>
    <p class="note">${daftar ? 'Sudah punya akun?' : 'Belum punya akun?'} <a href="${daftar ? '#' : '#daftar'}"><b>${daftar ? 'Masuk' : 'Daftar'}</b></a></p></div></div>`;
  app.querySelectorAll('.seg button').forEach(b => b.onclick = () => { location.hash = b.dataset.t === 'daftar' ? '#daftar' : ''; });
  bindEyes(app);
  $('#f').onsubmit = e => { e.preventDefault(); submit(daftar); };
}
const err = m => { $('#e').innerHTML = `<div class="err">${esc(m)}</div>`; };

async function submit(daftar) {
  const u = $('#u').value.trim(), p = $('#p').value;
  if (!u || !p) return err('Nama dan kata sandi wajib diisi.');
  if (daftar) {
    if (!/^[A-Za-z0-9._]{3,20}$/.test(u)) return err('Nama 3–20 karakter, hanya huruf, angka, titik, atau garis bawah.');
    if (p.length < 6) return err('Kata sandi minimal 6 karakter.');
    if (p !== $('#p2').value) return err('Ulangi kata sandi tidak sama.');
  }
  const btn = $('#f button[type=submit]'); btn.disabled = true;
  try {
    await api('POST', daftar ? '/auth/register' : '/auth/login', { name: u, password: p });
  } catch (e) { btn.disabled = false; return err(e.message); }
  const n = new URLSearchParams(location.search).get('next');
  location.href = /^[a-z]+\.html(#[\w-]*)?$/.test(n || '') ? n : (daftar ? 'bahan.html' : 'index.html');
}

if (user()) location.replace('index.html');
window.addEventListener('hashchange', render);
buildNav(); render();
/* Pintu admin tersembunyi: titik kecil di pojok kanan bawah. Klik, ketik kode admin (tanpa nama), lalu masuk ke panel admin. */
function adminDoor() {
  const door = document.createElement('div'); door.className = 'admdoor';
  door.innerHTML = `<form class="admpop" hidden novalidate><input type="password" id="adm-code" placeholder="Kode" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="Kode admin"><button type="submit" aria-label="Masuk">→</button><small id="adm-msg" aria-live="polite"></small></form><button type="button" class="admdot" aria-label="Admin"></button>`;
  document.body.appendChild(door);
  const pop = $('.admpop', door), input = $('#adm-code', door), msg = $('#adm-msg', door);
  const setOpen = open => { pop.hidden = !open; door.classList.toggle('open', open); if (open) input.focus(); else { input.value = ''; msg.textContent = ''; } };
  $('.admdot', door).onclick = () => setOpen(pop.hidden);
  document.addEventListener('pointerdown', e => { if (!pop.hidden && !door.contains(e.target)) setOpen(false); });
  door.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
  pop.onsubmit = async e => {
    e.preventDefault();
    const code = input.value, btn = $('button', pop);
    if (!code) { msg.textContent = 'Isi kode.'; return; }
    btn.disabled = true; msg.textContent = '';
    try { await api('POST', '/admin/login', { password: code }); location.href = 'admin.html'; }
    catch (x) { btn.disabled = false; input.value = ''; input.focus(); msg.textContent = x.status === 401 ? 'Kode salah.' : x.message; }
  };
}
adminDoor();
