/* Halaman Masuk & Daftar */
import { $, esc, store, user, sha, buildNav, toast } from './common.js';

const app = $('#app');
const EYE = `<button type="button" class="eye" aria-label="Tampilkan kata sandi" aria-pressed="false"><svg class="on" viewBox="0 0 24 24"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg><svg class="off" viewBox="0 0 24 24"><path d="M17.94 17.94A10.9 10.9 0 0 1 12 19C5 19 1 12 1 12a18.5 18.5 0 0 1 5.06-5.94M9.9 4.24A10.9 10.9 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M1 1l22 22"/></svg></button>`;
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
  app.querySelectorAll('.eye').forEach(b => b.onclick = () => {
    const i = b.parentElement.querySelector('input'), show = i.type === 'password';
    i.type = show ? 'text' : 'password';
    b.classList.toggle('show', show);
    b.setAttribute('aria-pressed', show);
    b.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
  });
  $('#f').onsubmit = e => { e.preventDefault(); submit(daftar); };
}
const err = m => { $('#e').innerHTML = `<div class="err">${m}</div>`; };

async function submit(daftar) {
  const u = $('#u').value.trim(), p = $('#p').value, U = store.get('syf_users', {}), k = u.toLowerCase();
  if (!u || !p) return err('Nama dan kata sandi wajib diisi.');
  if (daftar) {
    if (!/^[A-Za-z0-9._]{3,20}$/.test(u)) return err('Nama 3–20 karakter, hanya huruf, angka, titik, atau garis bawah.');
    if (U[k]) return err(`Nama “${esc(u)}” sudah dipakai. Silakan ganti dengan nama baru.`);
    if (p.length < 6) return err('Kata sandi minimal 6 karakter.');
    if (p !== $('#p2').value) return err('Ulangi kata sandi tidak sama.');
    U[k] = { name: u, h: await sha(p) }; store.set('syf_users', U); store.set('syf_session', u);
  } else {
    if (!U[k] || U[k].h !== await sha(p)) return err('Nama atau kata sandi salah.');
    store.set('syf_session', U[k].name);
  }
  const n = new URLSearchParams(location.search).get('next');
  location.href = /^[a-z]+\.html(#[\w-]*)?$/.test(n || '') ? n : (daftar ? 'bahan.html' : 'index.html');
}

if (user()) location.replace('index.html');
window.addEventListener('hashchange', render);
buildNav(); render();