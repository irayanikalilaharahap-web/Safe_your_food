/* Halaman Resep: daftar cocok, detail, dan form bagikan resep */
import { $, esc, toast, store, user, getData, setData, requireLogin, buildNav, bindPhotos, cardEl, isSaved, toggleSave, RECIPES, rec } from './common.js';

const app = $('#app');
const lines = id => $(id).value.split('\n').map(s => s.trim()).filter(Boolean);
const err = m => { $('#e').innerHTML = `<div class="err">${m}</div>`; };

function listView() {
  const sel = user() ? getData().stock.filter(s => s.on).map(s => s.name.toLowerCase()) : [];
  const match = r => r.keys.filter(k => sel.some(x => x === k || x.includes(k))).length;
  const L = RECIPES.map(r => [r, match(r)]).sort((a, b) => b[1] - a[1]);
  app.innerHTML = `<h1 class="pg">Resep yang cocok untukmu</h1><p class="sub">Klik resep untuk melihat bahan dan cara membuatnya.</p>
  <div class="recipes all" id="g1"></div>
  <div class="info"><h3>Bahan kurang?</h3><p>Resep dengan bahan paling banyak cocok ditampilkan paling atas. Tambah bahan untuk melihat pilihan lain.</p></div>
  <h2 class="title">Resep komunitas</h2><div class="recipes all" id="g2"></div>
  <div class="actions"><a class="btn" href="#bagikan">Bagikan ide resepmu</a><a class="btn sm" href="bahan.html">Ubah bahan</a></div>`;
  L.forEach(([r, m]) => $(r.com ? '#g2' : '#g1').appendChild(cardEl(r, { match: m })));
}

function detailView(r) {
  const paint = () => { const b = $('#sv'), on = isSaved(r.id); b.textContent = on ? 'Tersimpan' : 'Simpan'; b.classList.toggle('saved', on); };
  app.innerHTML = `<a class="btn sm" href="#">Kembali ke resep</a>
  <div class="detail"><div><div class="photo big" data-photo="recipe-${r.id}" data-label="${esc(r.name)}">${r.photoText || 'Foto: ' + esc(r.name)}</div>
    <div class="stats"><div class="stat">Waktu masak<b>${r.time} menit</b></div><div class="stat">Terselamatkan<b>± ${r.gram} g</b></div><div class="stat">Jumlah bahan<b>${r.ing.length}</b></div><div class="stat">Langkah<b>${r.steps.length}</b></div><div class="stat w">Waktu dan gram adalah perkiraan. Sumber foto: dicantumkan di sini.</div></div></div>
  <div><h1 class="pg">${esc(r.name)}</h1>
    <section class="panel"><h3>Bahan yang dibutuhkan</h3><div class="pb"><ul class="ing">${r.ing.map(i => `<li><label><input type="checkbox"> ${esc(i)}</label></li>`).join('')}</ul><p class="note l">Centang bahan saat kamu menyiapkannya.</p></div></section>
    <section class="panel"><h3>Cara membuat</h3><div class="pb steps">${r.steps.map((s, i) => `<div><b>Langkah ${i + 1}.</b>${esc(s)}</div>`).join('')}</div></section>
    <div class="actions"><button class="btn sm" id="sv" type="button"></button><button class="btn" id="cook" type="button">Tandai sudah dimasak</button></div></div></div>`;
  bindPhotos(app); paint();
  $('#sv').onclick = () => { if (toggleSave(r.id) != null) paint(); };
  $('#cook').onclick = () => {
    if (!requireLogin()) return; const d = getData(); d.eaten += r.gram; setData(d);
    toast(`Mantap! ± ${r.gram} g makanan terselamatkan. Total kamu: ${d.eaten} g.`);
  };
}

function shareView() {
  if (!requireLogin()) return;
  app.innerHTML = `<h1 class="pg">Bagikan ide resepmu</h1><p class="sub">Resepmu akan tampil sebagai resep komunitas setelah dicek.</p>
  <section class="panel"><h3>Formulir resep</h3><div class="pb">
    <label class="f">Nama resep<input type="text" id="rn" maxlength="60"></label>
    <label class="f">Waktu memasak dalam menit (opsional)<input type="number" id="rm" min="1"></label>
    <label class="drop" id="dz"><span>Unggah foto masakan (opsional)</span><input type="file" id="rf" accept="image/*" hidden></label>
    <label class="f">Daftar bahan, satu bahan per baris<textarea id="ri"></textarea></label>
    <label class="f">Langkah memasak, satu langkah per baris<textarea id="rs"></textarea></label>
    <label class="chk"><input type="checkbox" id="ro"> Foto dan resep ini milik saya, atau saya mencantumkan sumbernya</label>
    <p class="note l">Data pribadimu tidak dibagikan ke pengguna lain tanpa izin.</p><div id="e"></div>
    <div class="actions"><button class="btn" id="send" type="button">Kirim resep</button><a class="btn sm" href="#">Batal</a></div></div></section>`;
  $('#rf').onchange = e => { const f = e.target.files[0]; $('#dz span').textContent = f ? '📷 ' + f.name : 'Unggah foto masakan (opsional)'; };
  $('#send').onclick = () => {
    const n = $('#rn').value.trim(), I = lines('#ri'), S = lines('#rs');
    if (!n || !I.length || !S.length) return err('Nama resep, bahan, dan langkah wajib diisi.');
    if (!$('#ro').checked) return err('Centang pernyataan kepemilikan foto/resep terlebih dahulu.');
    const c = store.get('syf_community', []); c.push({ by: user(), name: n, time: +$('#rm').value || null, ing: I, steps: S, ok: false });
    store.set('syf_community', c); toast('Resep terkirim, akan tampil setelah dicek.'); location.hash = '';
  };
}

function route() {
  const h = location.hash.slice(1);
  if (h === 'bagikan') return shareView();
  const r = rec(h); if (r) return detailView(r);
  listView();
}
window.addEventListener('hashchange', route);
buildNav(); route();