/* Halaman Simpanan */
import { $, getData, requireLogin, buildNav, cardEl, rec } from './common.js';

const app = $('#app');
function render() {
  const d = getData(), L = d.saved.map(rec).filter(Boolean);
  app.innerHTML = `<h1 class="pg">Simpanan resep</h1><p class="sub">Resep favorit yang kamu simpan ada di sini. Klik resep untuk membukanya lagi.</p>
  ${L.length ? '<div class="recipes all" id="g"></div>' : `<div class="emptybox"><h3>Belum ada resep tersimpan</h3><p>Tekan tombol Simpan pada resep yang kamu suka, lalu resepnya muncul di sini.</p><a class="btn sm" href="resep.html">Lihat resep</a></div>`}
  ${d.eaten ? `<p class="sub top"><span class="chip g big">Total terselamatkan: ± ${d.eaten} g</span></p>` : ''}`;
  L.forEach(r => $('#g').appendChild(cardEl(r, { onSave: render })));
}
buildNav();
if (requireLogin()) render();