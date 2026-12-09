/* Halaman Resep: daftar cocok, detail, dan form bagikan resep */
import { $, esc, toast, store, user, getData, setData, requireLogin, buildNav, bindPhotos, cardEl, isSaved, toggleSave, allRecipes, timeTxt, rec } from './common.js';

const app = $('#app');
const lines = id => $(id).value.split('\n').map(s => s.trim()).filter(Boolean);
const err = m => { $('#e').innerHTML = `<div class="err">${m}</div>`; };

function listView() {
  const sel = user() ? getData().stock.filter(s => s.on).map(s => s.name.toLowerCase()) : [];
  const match = r => r.keys.filter(k => sel.some(x => x === k || x.includes(k) || (r.user && x.split(' ')[0].length > 2 && k.includes(x.split(' ')[0])))).length;
  const L = allRecipes().map(r => [r, match(r)]).sort((a, b) => b[1] - a[1]);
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
    <div class="stats"><div class="stat">Waktu masak<b>${timeTxt(r)}</b></div><div class="stat">Terselamatkan<b>± ${r.gram} g</b></div><div class="stat">Jumlah bahan<b>${r.ing.length}</b></div><div class="stat">Langkah<b>${r.steps.length}</b></div><div class="stat w">Waktu dan gram adalah perkiraan. Sumber foto: dicantumkan di sini.</div></div></div>
  <div><h1 class="pg">${esc(r.name)}</h1>
    <section class="panel"><h3>Bahan yang dibutuhkan</h3><div class="pb"><ul class="ing">${r.ing.map(i => `<li><label><input type="checkbox"> ${esc(i)}</label></li>`).join('')}</ul><p class="note l">Centang bahan saat kamu menyiapkannya.</p></div></section>
    <section class="panel"><h3>Cara membuat</h3><div class="pb steps">${r.steps.map((s, i) => `<div><b>Langkah ${i + 1}.</b>${esc(s)}</div>`).join('')}</div></section>
    <div class="actions"><button class="btn sm" id="sv" type="button"></button><button class="btn" id="cook" type="button">Tandai sudah dimasak</button></div></div></div>`;
  const ph = $('.photo', app); if (r.user) { if (r.photo) ph._src = r.photo; else ph.dataset.nophoto = 1; }
  if (r.user) $('h1.pg', app).insertAdjacentHTML('afterend', `<p class="sub">Dibagikan oleh ${esc(r.by || 'pengguna')}</p>`);
  if (r.user && r.by && r.by === user()) {   // hanya pemilik resep yang melihat tombol ini
    const edt = document.createElement('a'); edt.className = 'btn sm'; edt.href = '#edit-' + r.id; edt.textContent = 'Edit resepku';
    const del = document.createElement('button'); del.type = 'button'; del.className = 'btn sm'; del.textContent = 'Hapus resepku';
    del.onclick = () => {
      if (!confirm('Hapus resep ini dari komunitas?')) return;
      const all = store.get('syf_community', []);
      // dihapus hanya kalau id cocok DAN pembuatnya adalah user yang sedang login
      const next = all.filter((c, i) => !((c.id || 'u-lama-' + i) === r.id && c.by === user()));
      if (next.length === all.length) return toast('Kamu hanya bisa menghapus resepmu sendiri.');
      store.set('syf_community', next); toast('Resep dihapus.'); location.hash = '';
    };
    $('.actions', app).append(edt, del);
  }
  bindPhotos(app); paint();
  $('#sv').onclick = () => { if (toggleSave(r.id) != null) paint(); };
  $('#cook').onclick = () => {
    if (!requireLogin()) return; const d = getData(); d.eaten += r.gram; setData(d);
    toast(`Mantap! ± ${r.gram} g makanan terselamatkan. Total kamu: ${d.eaten} g.`);
  };
}

function shareView(edit = null) {
  if (!requireLogin()) return;
  app.innerHTML = `<h1 class="pg">${edit ? 'Edit resepmu' : 'Bagikan ide resepmu'}</h1><p class="sub">${edit ? 'Ubah resepmu, lalu simpan perubahannya.' : 'Resepmu akan langsung tampil di bagian Resep komunitas.'}</p>
  <section class="panel"><h3>Formulir resep</h3><div class="pb">
    <label class="f">Nama resep<input type="text" id="rn" maxlength="60"></label>
    <label class="f">Waktu memasak dalam menit (opsional)<input type="number" id="rm" min="1"></label>
    <label class="drop" id="dz"><span>Unggah foto masakan (opsional)</span><input type="file" id="rf" accept="image/*" hidden></label>
    <div class="cropbox" id="cb" hidden>
      <p class="note l">Geser foto untuk mengatur posisi, dan pakai slider untuk zoom. Bagian di dalam bingkai inilah yang akan tampil.</p>
      <div class="crop" id="crop"><img id="ci" alt="Pratinjau foto"></div>
      <div class="zoomrow"><span>−</span><input type="range" id="zm" min="1" max="3" step="0.01" value="1" aria-label="Zoom foto"><span>+</span></div>
      <button type="button" class="btn sm" id="rmph">Hapus foto</button>
    </div>
    <label class="f">Daftar bahan, satu bahan per baris<textarea id="ri"></textarea></label>
    <label class="f">Langkah memasak, satu langkah per baris<textarea id="rs"></textarea></label>
    <label class="chk"><input type="checkbox" id="ro"> Foto dan resep ini milik saya, atau saya mencantumkan sumbernya</label>
    <p class="note l">Data pribadimu tidak dibagikan ke pengguna lain tanpa izin.</p><div id="e"></div>
    <div class="actions"><button class="btn" id="send" type="button">${edit ? 'Simpan perubahan' : 'Kirim resep'}</button><a class="btn sm" href="#">Batal</a></div></div></section>`;
  /* ----- editor foto: geser + zoom, hasilnya dipotong 16:10 ----- */
  const OW = 800, OH = 500;
  const ed = { img: null, zoom: 1, u: .5, v: .5 };
  const crop = $('#crop'), ci = $('#ci');
  const layout = () => {
    if (!ed.img || !crop.isConnected) return;
    const W = crop.clientWidth, H = crop.clientHeight, nw = ed.img.naturalWidth, nh = ed.img.naturalHeight;
    const sc = Math.max(W / nw, H / nh) * ed.zoom, dw = nw * sc, dh = nh * sc;
    let ox = W / 2 - ed.u * dw, oy = H / 2 - ed.v * dh;
    ox = Math.min(0, Math.max(W - dw, ox)); oy = Math.min(0, Math.max(H - dh, oy));
    ed.u = (W / 2 - ox) / dw; ed.v = (H / 2 - oy) / dh;
    Object.assign(ci.style, { width: dw + 'px', height: dh + 'px', left: ox + 'px', top: oy + 'px' });
    return { ox, oy, dw, dh, W };
  };
  const resetPhoto = () => { ed.img = null; $('#cb').hidden = true; $('#rf').value = ''; $('#dz span').textContent = 'Unggah foto masakan (opsional)'; };
  $('#rf').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const im = new Image(), url = URL.createObjectURL(f);
    im.onload = () => {
      ed.img = im; ed.zoom = 1; ed.u = .5; ed.v = .5; $('#zm').value = 1; ci.src = url;
      $('#cb').hidden = false; $('#dz span').textContent = '📷 ' + f.name + ' (klik untuk ganti)'; layout();
    };
    im.onerror = () => { resetPhoto(); err('Foto tidak bisa dibuka. Coba format JPG atau PNG.'); };
    im.src = url;
  };
  $('#zm').oninput = e => { ed.zoom = +e.target.value; layout(); };
  $('#rmph').onclick = resetPhoto;
  let drag = null;
  crop.onpointerdown = e => { if (!ed.img) return; drag = { x: e.clientX, y: e.clientY }; crop.setPointerCapture(e.pointerId); crop.classList.add('grab'); };
  crop.onpointermove = e => {
    if (!drag) return; const L = layout(); if (!L) return;
    ed.u -= (e.clientX - drag.x) / L.dw; ed.v -= (e.clientY - drag.y) / L.dh; drag = { x: e.clientX, y: e.clientY }; layout();
  };
  crop.onpointerup = crop.onpointercancel = () => { drag = null; crop.classList.remove('grab'); };
  crop.addEventListener('wheel', e => { if (!ed.img) return; e.preventDefault(); ed.zoom = Math.min(3, Math.max(1, ed.zoom - e.deltaY * .002)); $('#zm').value = ed.zoom; layout(); }, { passive: false });
  window.addEventListener('resize', layout);
  const exportPhoto = () => {
    const L = layout(); if (!L) return '';
    const k = OW / L.W, c = document.createElement('canvas'); c.width = OW; c.height = OH;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, OW, OH);
    g.drawImage(ed.img, L.ox * k, L.oy * k, L.dw * k, L.dh * k);
    return c.toDataURL('image/jpeg', .85);
  };

  if (edit) {
    $('#rn').value = edit.name; $('#rm').value = edit.time || '';
    $('#ri').value = edit.ing.join('\n'); $('#rs').value = edit.steps.join('\n'); $('#ro').checked = true;
    if (edit.photo) {
      const im = new Image();
      im.onload = () => { ed.img = im; ci.src = edit.photo; $('#cb').hidden = false; $('#dz span').textContent = '📷 Foto saat ini (klik untuk ganti)'; layout(); };
      im.src = edit.photo;
    }
  }

  $('#send').onclick = () => {
    const n = $('#rn').value.trim(), I = lines('#ri'), S = lines('#rs');
    if (!n || !I.length || !S.length) return err('Nama resep, bahan, dan langkah wajib diisi.');
    if (!$('#ro').checked) return err('Centang pernyataan kepemilikan foto/resep terlebih dahulu.');
    const c = store.get('syf_community', []);
    if (edit) {
      const i = c.findIndex((x, k) => (x.id || 'u-lama-' + k) === edit.id);
      if (i < 0 || c[i].by !== user()) { toast('Kamu hanya bisa mengedit resepmu sendiri.'); location.hash = ''; return; }
      c[i] = { ...c[i], id: edit.id, name: n, time: +$('#rm').value || null, ing: I, steps: S, photo: exportPhoto(), edited: Date.now() };
    } else {
      c.unshift({ id: 'u-' + Date.now(), by: user(), name: n, time: +$('#rm').value || null, ing: I, steps: S, photo: exportPhoto(), ts: Date.now() });
    }
    if (!store.set('syf_community', c)) return err('Resep gagal disimpan (penyimpanan browser penuh). Coba foto yang lebih kecil atau hapus resep lama.');
    toast(edit ? 'Perubahan resep disimpan.' : 'Resep terkirim dan sudah tampil di Resep komunitas.'); location.hash = edit ? edit.id : '';
  };
}

function route() {
  const h = location.hash.slice(1);
  if (h === 'bagikan') return shareView();
  if (h.startsWith('edit-')) {
    const r = rec(h.slice(5));
    if (r && r.user && r.by && r.by === user()) return shareView(r);
    toast('Kamu hanya bisa mengedit resepmu sendiri.'); location.hash = ''; return;
  }
  const r = rec(h); if (r) return detailView(r);
  listView();
}
window.addEventListener('hashchange', route);
buildNav(); route();