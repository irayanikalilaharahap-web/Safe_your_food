/* Halaman Bahan: stok kulkas + pilih cepat */
import { $, esc, toast, getData, setData, requireLogin, buildNav, go } from './common.js';

const CAT = {
  Protein: {
    'Hewani': ['Telur ayam', 'Telur bebek', 'Telur puyuh', 'Dada ayam', 'Paha ayam', 'Daging sapi', 'Daging kambing', 'Bebek', 'Ikan lele', 'Ikan nila', 'Ikan kembung', 'Ikan tongkol', 'Ikan tuna', 'Ikan salmon', 'Udang', 'Cumi', 'Kerang', 'Susu cair/UHT', 'Greek yogurt', 'Keju'],
    'Nabati': ['Tahu putih', 'Tahu kuning', 'Tempe', 'Edamame', 'Kacang kedelai', 'Kacang hijau', 'Kacang merah', 'Kacang hitam', 'Kacang tolo', 'Kacang tanah', 'Kacang almond', 'Kacang mete', 'Kacang kenari', 'Chia seed', 'Biji labu', 'Biji bunga matahari', 'Selai kacang']
  },
  Karbohidrat: {
    'Beras dan olahannya': ['Beras putih', 'Beras merah', 'Beras hitam', 'Beras ketan', 'Nasi', 'Lontong/ketupat', 'Bihun', 'Soun', 'Kwetiau', 'Mi telur', 'Mi gandum'],
    'Umbi-umbian': ['Kentang', 'Ubi jalar kuning/ungu/putih', 'Singkong', 'Talas', 'Garut'],
    'Gandum, jagung, dan sereal': ['Oat/oatmeal', 'Roti tawar putih', 'Roti gandum utuh', 'Jagung manis', 'Jagung pipil', 'Quinoa', 'Couscous', 'Makaroni/pasta']
  },
  Sayuran: {
    '': ['Bayam', 'Kangkung', 'Sawi hijau (caisim)', 'Sawi putih', 'Pakcoy', 'Selada', 'Daun singkong', 'Daun pepaya', 'Daun katuk', 'Daun kelor', 'Kemangi', 'Kubis (kol)', 'Kailan', 'Seledri', 'Daun bawang', 'Kucai', 'Asparagus', 'Rebung', 'Brokoli', 'Kembang kol', 'Wortel', 'Kentang', 'Lobak', 'Ubi jalar', 'Singkong', 'Talas', 'Bit', 'Bengkuang', 'Bawang merah', 'Bawang putih', 'Bawang bombai', 'Tomat', 'Mentimun', 'Terung', 'Labu siam', 'Labu kuning', 'Zukini', 'Pare', 'Oyong (gambas)', 'Paprika', 'Cabai', 'Okra', 'Kacang panjang', 'Buncis', 'Kapri', 'Kacang polong', 'Edamame', 'Tauge (kecambah)', 'Jamur tiram', 'Jamur kancing']
  }
};
const ALL = Object.entries(CAT).flatMap(([c, g]) => Object.values(g).flat().map(n => [n, c]));
const catOf = n => (ALL.find(a => a[0].toLowerCase() === n.toLowerCase()) || [])[1];
const app = $('#app');

function render() {
  const d = getData(), on = d.stock.filter(s => s.on), has = n => on.some(s => s.name.toLowerCase() === n.toLowerCase());
  const chips = l => l.map(n => `<button type="button" class="pk ${has(n) ? 'on' : ''}" data-a="q" data-n="${esc(n)}">${esc(n)}</button>`).join('');
  app.innerHTML = `<h1 class="pg">Apa yang ada di kulkasmu?</h1><p class="sub">Catat stok bahanmu, lalu pilih bahan yang mau dipakai untuk mencari resep.</p>
  <section class="panel"><h3>Stok kulkasmu</h3><div class="pb">
    <div class="row"><input type="text" id="n" list="names" placeholder="Nama bahan" maxlength="40"><select id="c">${Object.keys(CAT).map(c => `<option>${c}</option>`).join('')}</select><input type="number" id="g" min="1" placeholder="Berat (g)"></div>
    <datalist id="names">${ALL.map(a => `<option value="${a[0]}">`).join('')}</datalist>
    <label class="chk"><input type="checkbox" id="ok"> Bahan ini masih layak dikonsumsi (tidak basi, tidak berjamur)</label>
    <button class="btn" type="button" data-a="add">Tambah ke stok</button>
    <ul class="stock">${d.stock.map((s, i) => `<li><label><input type="checkbox" data-a="tog" data-i="${i}" ${s.on ? 'checked' : ''}> ${esc(s.name)} · ${s.cat}</label><b>${s.g} g</b><button class="lnk" type="button" data-a="ubah" data-i="${i}">Ubah</button><button class="lnk" type="button" data-a="del" data-i="${i}">Hapus</button></li>`).join('') || '<li class="muted">Belum ada bahan. Tambahkan di atas atau pilih cepat di bawah.</li>'}</ul>
  </div></section>
  <h2 class="t2">Atau pilih cepat dari daftar bahan</h2>
  <div class="qs"><input type="search" id="s" list="names" placeholder="Cari bahan, mis. telur atau bayam"><button class="plus" type="button" data-a="plus" aria-label="Tambah">+</button></div>
  <div class="selchips">${on.map(s => `<span class="pk s">${esc(s.name)} <button class="lnk" type="button" data-a="q" data-n="${esc(s.name)}" aria-label="Lepas ${esc(s.name)}">×</button></span>`).join('')}</div>
  ${Object.entries(CAT).map(([c, gs]) => `<section class="panel" id="${c.toLowerCase()}"><div class="pb"><h2 class="t2">${c === 'Protein' ? 'Sumber protein' : c === 'Karbohidrat' ? 'Sumber karbohidrat' : c}</h2>${Object.entries(gs).map(([g, l]) => `${g ? `<div class="grp">${g}</div>` : ''}<div class="pks">${chips(l)}</div>`).join('')}</div></section>`).join('')}
  <p class="note">Tidak menemukan bahanmu? Ketik namanya di kolom cari lalu tekan +.</p>
  <button class="btn wide" type="button" data-a="cari">Cari resep dari ${on.length} bahan</button>`;
}

app.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
  if (a === 'cari') { if (!getData().stock.some(s => s.on)) return toast('Pilih minimal satu bahan dulu.'); return go('Resep'); }
  const d = getData();
  const add = (name, cat, g) => { const x = d.stock.find(s => s.name.toLowerCase() === name.toLowerCase()); x ? (x.on = true, g && (x.g = g)) : d.stock.push({ name, cat, g: g || 100, on: true }); };
  if (a === 'add') {
    const n = $('#n').value.trim(), g = +$('#g').value;
    if (!n) return toast('Isi nama bahan dulu.'); if (!(g > 0)) return toast('Isi berat bahan (gram).');
    if (!$('#ok').checked) return toast('Bahan basi atau berjamur tidak boleh ditambahkan.');
    add(n, catOf(n) || $('#c').value, g);
  }
  if (a === 'plus') { const n = $('#s').value.trim(); if (!n) return; add(n, catOf(n) || 'Protein'); }
  if (a === 'q') { const x = d.stock.find(s => s.name.toLowerCase() === b.dataset.n.toLowerCase()); x ? x.on = !x.on : add(b.dataset.n, catOf(b.dataset.n)); }
  if (a === 'tog') d.stock[b.dataset.i].on = b.checked;
  if (a === 'del') d.stock.splice(b.dataset.i, 1);
  if (a === 'ubah') { const s = d.stock[b.dataset.i], v = +prompt('Berat baru untuk ' + s.name + ' (gram):', s.g); if (!(v > 0)) return; s.g = v; }
  setData(d); render();
});

buildNav();
if (requireLogin()) { render(); if (location.hash.length > 1) setTimeout(() => $(location.hash)?.scrollIntoView(), 50); }