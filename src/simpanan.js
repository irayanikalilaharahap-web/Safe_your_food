/* Halaman Simpanan */
import { $, getData, setData, toast, requireLogin, buildNav, cardEl, rec } from './common.js';

const app = $('#app');
let selecting = false; const picked = new Set();
const X = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const CK = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

function removeIds(ids) {
  const d = getData(); d.saved = d.saved.filter(i => !ids.includes(i)); setData(d);
}

function render() {
  const d = getData(), L = d.saved.map(rec).filter(Boolean);
  const ids = L.map(r => r.id);
  [...picked].forEach(i => { if (!ids.includes(i)) picked.delete(i); });
  if (!L.length) { selecting = false; picked.clear(); }
  app.innerHTML = `<h1 class="pg">Simpanan resep</h1><p class="sub">Resep favorit yang kamu simpan ada di sini. Klik resep untuk membukanya lagi.</p>
  ${L.length ? '<div class="selbar" id="bar"></div><div class="recipes all" id="g"></div>' : `<div class="emptybox"><h3>Belum ada resep tersimpan</h3><p>Tekan tombol Simpan pada resep yang kamu suka, lalu resepnya muncul di sini.</p><a class="btn sm" href="resep.html">Lihat resep</a></div>`}`;
  if (!L.length) return;

  const bar = $('#bar');
  const paintBar = () => {
    if (!selecting) {
      bar.innerHTML = `<div class="st"><b>Kelola simpanan</b><span>${L.length} resep tersimpan</span></div>
        <div class="ac"><button type="button" class="btn sm" id="pilih">Pilih untuk dihapus</button></div>`;
      $('#pilih').onclick = () => { selecting = true; picked.clear(); render(); }; return;
    }
    const n = picked.size, all = n === L.length;
    bar.innerHTML = `<div class="st"><b>${n ? n + ' resep dipilih' : 'Pilih resep'}</b><span>${n ? 'Siap dihapus dari simpanan' : 'Ketuk resep yang mau dihapus'}</span></div>
      <div class="ac"><button type="button" class="btn sm" id="all">${all ? 'Batal pilih semua' : 'Pilih semua'}</button>
      <button type="button" class="btn sm dng" id="del" ${n ? '' : 'disabled'}>Hapus${n ? ' (' + n + ')' : ''}</button>
      <button type="button" class="btn sm pl" id="done">Selesai</button></div>`;
    $('#all').onclick = () => { all ? picked.clear() : L.forEach(r => picked.add(r.id)); paintAll(); };
    $('#done').onclick = () => { selecting = false; picked.clear(); render(); };
    $('#del').onclick = () => {
      if (!picked.size) return;
      if (picked.size > 1 && !confirm(`Hapus ${picked.size} resep dari simpanan? Resepnya sendiri tidak ikut terhapus.`)) return;
      const n = picked.size; removeIds([...picked]); picked.clear(); selecting = false; toast(n > 1 ? n + ' resep dihapus dari Simpanan.' : 'Dihapus dari Simpanan.'); render();
    };
  };
  const cards = [];
  const paintAll = () => { cards.forEach(([el, r]) => { const on = picked.has(r.id); el.classList.toggle('sel', on); el.setAttribute('aria-pressed', on); }); paintBar(); };

  L.forEach(r => {
    const el = cardEl(r, { onSave: render });
    if (selecting) {
      el.classList.add('selmode');
      el.insertAdjacentHTML('beforeend', `<span class="pick" aria-hidden="true">${CK}</span>`);
      const toggle = e => { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); picked.has(r.id) ? picked.delete(r.id) : picked.add(r.id); paintAll(); };
      el.addEventListener('click', toggle, true);
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') toggle(e); }, true);
    } else {
      const x = document.createElement('button'); x.type = 'button'; x.className = 'rm'; x.innerHTML = X;
      x.title = 'Hapus dari simpanan'; x.setAttribute('aria-label', 'Hapus ' + r.name + ' dari simpanan');
      x.onclick = e => { e.stopPropagation(); removeIds([r.id]); toast('Dihapus dari Simpanan.'); render(); };
      x.onkeydown = e => e.stopPropagation();
      el.appendChild(x);
    }
    cards.push([el, r]); $('#g').appendChild(el);
  });
  paintAll();
}
buildNav();
if (requireLogin()) render();
