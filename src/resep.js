/* Halaman Resep: daftar cocok, detail, dan form bagikan resep */
import { $, esc, toast, user, getData, requireLogin, buildNav, bindPhotos, cardEl, isSaved, toggleSave, allRecipes, timeTxt, rec, refreshRecipes } from './common.js';
import { api } from './api.js'; //com

const app = $('#app');
const lines = id => $(id).value.split('\n').map(s => s.trim()).filter(Boolean);
const err = m => { $('#e').innerHTML = `<div class="err">${esc(m)}</div>`; };

async function deleteMine(id) { //menghapus resep
  if (!confirm('Hapus resep ini dari komunitas?')) return;
  try { await api('DELETE', '/recipes/' + encodeURIComponent(id)); await refreshRecipes(); }
  catch (e) { return toast(e.message); }
  toast('Resep dihapus.'); location.hash = '';
}
//tmpilkan resep komunit
const COM_MAX = 10;   // resep komunitas yang tampil; sisanya dicari lewat kotak pencarian
let comQuery = '';
function communityView(list) {
  const q = comQuery.trim().toLowerCase(), box = $('#cs'), g = $('#g2'), info = $('#cinfo');
  const found = q ? list.filter(([r]) => [r.name, r.by || '', ...r.ing].join(' ').toLowerCase().includes(q)) : list;
  const shown = found.slice(0, COM_MAX);
  g.innerHTML = '';
  shown.forEach(([r, m]) => g.appendChild(cardEl(r, { match: m })));
  info.textContent = !list.length ? 'Belum ada resep komunitas. Bagikan resepmu, nanti muncul di sini.'
    : !found.length ? 'Tidak ada resep komunitas yang cocok dengan pencarianmu.'
    : found.length > COM_MAX ? `Menampilkan ${COM_MAX} dari ${found.length} resep. Gunakan pencarian untuk menemukan resep lainnya.`
    : q ? `${found.length} resep ditemukan.` : '';
  box.value = comQuery;
  box.oninput = () => { comQuery = box.value; communityView(list); };
}

let showAll = false;   // true = tampilkan juga resep yang tidak cocok (hanya selama halaman ini terbuka)
function listView() {
  const sel = user() ? getData().stock.filter(s => s.on).map(s => s.name.toLowerCase()) : [];
  const match = r => r.keys.filter(k => sel.some(x => x === k || x.includes(k) || ((r.user || r.adm) && x.split(' ')[0].length > 2 && k.includes(x.split(' ')[0])))).length;
  const ALL = allRecipes().map(r => [r, match(r)]).sort((a, b) => b[1] - a[1]);
  const filtering = sel.length > 0;                           // belum login / belum ada bahan terpilih: tampilkan semua seperti biasa
  const hit = ALL.filter(([, m]) => m > 0), miss = ALL.length - hit.length;
  const L = filtering && !showAll ? hit : ALL;
  const toggle = filtering && miss ? `<button type="button" class="btn sm" id="tgl">${showAll ? 'Hanya yang cocok' : `Tampilkan semua resep (+${miss})`}</button>` : '';
  const none = filtering && !L.length ? `<div class="emptybox"><h3>Belum ada resep yang cocok</h3><p>Belum ada resep yang memakai bahan yang kamu pilih. Coba tambah bahan, atau lihat semua resep.</p></div>` : '';
  app.innerHTML = `<h1 class="pg">Resep yang cocok untukmu</h1><p class="sub">${filtering && !showAll ? `Menampilkan ${L.length} resep yang memakai bahanmu. Klik resep untuk melihat bahan dan cara membuatnya.` : 'Klik resep untuk melihat bahan dan cara membuatnya.'}</p>
  ${toggle ? `<div class="actions" style="margin:0 0 12px">${toggle}</div>` : ''}${none}
  <div class="recipes all" id="g1"></div>
  <div class="info"><h3>Bahan kurang?</h3><p>Resep dengan bahan paling banyak cocok ditampilkan paling atas. Tambah bahan untuk melihat pilihan lain.</p></div>
  <div class="comhead"><h2 class="title">Resep komunitas</h2><input type="search" id="cs" placeholder="Cari resep komunitas" aria-label="Cari resep komunitas" autocomplete="off"></div>
  <p class="sub" id="cinfo"></p><div class="recipes all" id="g2"></div>
  <div class="actions"><a class="btn" href="#bagikan">Bagikan ide resepmu</a><a class="btn sm" href="bahan.html">Ubah bahan</a></div>`;
  L.forEach(([r, m]) => $('#g1').appendChild(cardEl(r, { match: m })));
  communityView(ALL.filter(([r]) => r.user));
  const t = $('#tgl'); if (t) t.onclick = () => { showAll = !showAll; listView(); };
}

//tampilkan detail resep 
function detailView(r) {
  const paint = () => { const b = $('#sv'), on = isSaved(r.id); b.textContent = on ? 'Tersimpan' : 'Simpan'; b.classList.toggle('saved', on); };
  app.innerHTML = `<a class="btn sm" href="#" id="back">Kembali ke resep utama</a>
  <div class="detail"><div><div class="photo big" data-photo="recipe-${r.id}" data-label="${esc(r.name)}">${r.photoText || 'Foto: ' + esc(r.name)}</div>
    <div class="stats"><div class="stat">Waktu masak<b>${timeTxt(r)}</b></div><div class="stat">Terselamatkan<b>± ${r.gram} g</b></div><div class="stat">Jumlah bahan<b>${r.ing.length}</b></div><div class="stat">Langkah<b>${r.steps.length}</b></div><div class="stat w">Waktu dan gram adalah perkiraan.</div></div></div>
  <div><h1 class="pg">${esc(r.name)}</h1>
    <section class="panel"><h3>Bahan yang dibutuhkan</h3><div class="pb"><ul class="ing">${r.ing.map(i => `<li><label><input type="checkbox"> ${esc(i)}</label></li>`).join('')}</ul></div></section>
    <section class="panel"><h3>Cara membuat</h3><div class="pb steps">${r.steps.map((s, i) => `<div><b>Langkah ${i + 1}.</b>${esc(s)}</div>`).join('')}</div></section>
    <div class="actions"><button class="btn sm" id="sv" type="button"></button></div></div></div>`;
  const ph = $('.photo', app); if (r.user || r.adm) { if (r.photo) ph._src = r.photo; else ph.dataset.nophoto = 1; }
  if (r.user) $('h1.pg', app).insertAdjacentHTML('afterend', `<p class="sub">Dibagikan oleh ${esc(r.by || 'pengguna')}</p>`);
  if (r.user && r.by && r.by === user()) {
    const edt = document.createElement('a'); edt.className = 'btn sm'; edt.href = '#edit-' + r.id; edt.textContent = 'Edit resepku';
    const del = document.createElement('button'); del.type = 'button'; del.className = 'btn sm'; del.textContent = 'Hapus resepku';
    del.onclick = () => deleteMine(r.id);
    $('.actions', app).append(edt, del);
  }
  bindPhotos(app); paint();
  $('#sv').onclick = () => { if (toggleSave(r.id) != null) paint(); };
}
//form bagikan dan edit resep
function shareView(edit = null) {
  if (!requireLogin()) return;
  app.innerHTML = `<a class="btn sm" href="#" id="back">Kembali ke resep utama</a><h1 class="pg">${edit ? 'Edit resepmu' : 'Bagikan ide resepmu'}</h1><p class="sub">${edit ? 'Ubah resepmu, lalu simpan perubahannya.' : 'Resepmu akan langsung tampil di bagian Resep komunitas.'}</p>
  <section class="panel"><h3>Formulir resep</h3><div class="pb">
    <label class="f">Nama resep<input type="text" id="rn" maxlength="60"></label>
    <label class="f">Waktu memasak (opsional)<span class="unit"><input type="number" id="rm" min="1" inputmode="numeric" placeholder="Contoh: 15"><em>menit</em></span></label>
    <label class="drop" id="dz"><span>Unggah foto masakan (opsional)</span><input type="file" id="rf" accept="image/*" hidden></label>
    <div class="cropbox" id="cb" hidden>
      <div class="crop" id="crop" tabindex="0" aria-label="Bingkai foto. Geser untuk mengatur posisi.">
        <i class="bgb" id="bgb"></i><img id="ci" alt="Pratinjau foto"><i class="grid" aria-hidden="true"></i>
        <button type="button" class="pen" id="pen" aria-label="Atur foto" title="Atur foto" aria-expanded="true"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg></button>
      </div>
      <div class="ctl" id="ctl">
        <div class="zoomrow"><button type="button" class="lnk" id="zout" aria-label="Perkecil">−</button><input type="range" id="zm" min="0.3" max="3" step="any" value="1" aria-label="Zoom foto"><button type="button" class="lnk" id="zin" aria-label="Perbesar">+</button></div>
        <div class="tools"><button type="button" class="lnk" id="rot">Putar</button><button type="button" class="lnk" id="fit">Utuh</button><button type="button" class="lnk" id="rst">Penuhi</button><button type="button" class="lnk" id="chg">Ganti foto</button><button type="button" class="lnk" id="rmph">Hapus foto</button></div>
      </div>
    </div>
    <label class="f">Daftar bahan, satu bahan per baris<textarea id="ri"></textarea></label>
    <label class="f">Langkah memasak, satu langkah per baris<textarea id="rs"></textarea></label>
    <label class="chk"><input type="checkbox" id="ro"> Foto dan resep ini milik saya, atau saya mencantumkan sumbernya</label>
    <div id="e"></div>
    <div class="actions"><button class="btn" id="send" type="button">${edit ? 'Simpan perubahan' : 'Kirim resep'}</button><a class="btn sm" href="#" id="cancel">Batal</a>${edit ? '<button type="button" class="lnk" id="delr">Hapus resep ini</button>' : ''}</div></div></section>`;
  //pengaturan foto
  const OW = 800, OH = 500;
  const ed = { img: null, zoom: 1, min: 1, u: .5, v: .5 };
  const crop = $('#crop'), ci = $('#ci');
  /* zoom 1 = foto memenuhi bingkai (cover). Di bawah 1 foto mengecil sampai terlihat utuh (contain), sisanya putih. */
  const bounds = () => {
    const W = crop.clientWidth, H = crop.clientHeight, nw = ed.img.naturalWidth, nh = ed.img.naturalHeight;
    const cover = Math.max(W / nw, H / nh), contain = Math.min(W / nw, H / nh);
    return { W, H, nw, nh, cover, min: Math.min(1, contain / cover) };
  };
  const layout = () => {
    if (!ed.img || !crop.isConnected) return;
    const { W, H, nw, nh, cover, min } = bounds();
    if (!W || !H) return;
    ed.min = min; $('#zm').min = min; ed.zoom = Math.min(3, Math.max(min, ed.zoom)); $('#zm').value = ed.zoom;
    const sc = cover * ed.zoom, dw = nw * sc, dh = nh * sc;
    let ox = W / 2 - ed.u * dw, oy = H / 2 - ed.v * dh;
    ox = dw <= W ? (W - dw) / 2 : Math.min(0, Math.max(W - dw, ox));
    oy = dh <= H ? (H - dh) / 2 : Math.min(0, Math.max(H - dh, oy));
    ed.u = (W / 2 - ox) / dw; ed.v = (H / 2 - oy) / dh;
    Object.assign(ci.style, { width: dw + 'px', height: dh + 'px', left: ox + 'px', top: oy + 'px' });
    return { ox, oy, dw, dh, W };
  };
  const setZoom = z => { ed.zoom = z; layout(); };
  const showEditor = (url, im, open) => {
    ed.img = im; ed.zoom = 1; ed.u = .5; ed.v = .5; ci.src = url; $('#bgb').style.backgroundImage = `url(${url})`;
    $('#cb').hidden = false; $('#dz').hidden = true; $('#ctl').hidden = !open; $('#pen').setAttribute('aria-expanded', open);
    layout();
  };
  const resetPhoto = () => { ed.img = null; $('#cb').hidden = true; $('#dz').hidden = false; $('#rf').value = ''; };
  $('#rf').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const im = new Image(), url = URL.createObjectURL(f);
    im.onload = () => { $('#e').innerHTML = ''; showEditor(url, im, true); };
    im.onerror = () => { if (!ed.img) resetPhoto(); err('Foto tidak bisa dibuka. Coba format JPG atau PNG.'); };
    im.src = url;
  };
  $('#zm').oninput = e => setZoom(+e.target.value);
  $('#zin').onclick = () => setZoom(ed.zoom + .25);
  $('#zout').onclick = () => setZoom(ed.zoom - .25);
  $('#rmph').onclick = resetPhoto;
  $('#chg').onclick = () => $('#rf').click();
  $('#rst').onclick = () => { ed.u = .5; ed.v = .5; setZoom(1); };
  $('#fit').onclick = () => { ed.u = .5; ed.v = .5; setZoom(0); };
  $('#pen').onpointerdown = e => e.stopPropagation();
  $('#pen').onclick = () => { const h = $('#ctl').hidden = !$('#ctl').hidden; $('#pen').setAttribute('aria-expanded', !h); };
  $('#rot').onclick = () => {
    if (!ed.img) return;
    const c = document.createElement('canvas'), w = ed.img.naturalWidth, h = ed.img.naturalHeight; c.width = h; c.height = w;
    const g = c.getContext('2d'); g.translate(h, 0); g.rotate(Math.PI / 2); g.drawImage(ed.img, 0, 0);
    const url = c.toDataURL('image/jpeg', .92), im = new Image();
    im.onload = () => { const z = ed.zoom; ed.img = im; ci.src = url; $('#bgb').style.backgroundImage = `url(${url})`; ed.u = .5; ed.v = .5; setZoom(z); };
    im.src = url;
  };
  const ptrs = new Map(); let last = null; // menggeser dan memperbesar foto dengan jari/maouse
  crop.onpointerdown = e => {
    if (!ed.img) return; crop.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    last = ptrs.size === 2 ? { d: Math.hypot(...[...ptrs.values()].reduce((a, p, i) => i ? [a[0] - p.x, a[1] - p.y] : [p.x, p.y], [])), z: ed.zoom } : null;
    crop.classList.add('grab');
  };
  crop.onpointermove = e => {
    if (!ptrs.has(e.pointerId)) return; const L = layout(); if (!L) return;
    const prev = ptrs.get(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2 && last) {
      const [a, b] = [...ptrs.values()]; setZoom(last.z * Math.hypot(a.x - b.x, a.y - b.y) / last.d); return;
    }
    ed.u -= (e.clientX - prev.x) / L.dw; ed.v -= (e.clientY - prev.y) / L.dh; layout();
  };
  crop.onpointerup = crop.onpointercancel = e => { ptrs.delete(e.pointerId); last = null; if (!ptrs.size) crop.classList.remove('grab'); };
  crop.onkeydown = e => {
    if (!ed.img) return; const s = .03 / ed.zoom, k = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
    if (k) { e.preventDefault(); ed.u += k[0]; ed.v += k[1]; layout(); }
    else if (e.key === '+' || e.key === '=') setZoom(ed.zoom + .1); else if (e.key === '-') setZoom(ed.zoom - .1);
  };
  crop.addEventListener('wheel', e => { if (!ed.img) return; e.preventDefault(); setZoom(ed.zoom - e.deltaY * .002); }, { passive: false });
  window.addEventListener('resize', layout);
  const exportPhoto = () => { //menyimpan foto hasil edit 
    const L = layout(); if (!L) return '';
    const k = OW / L.W, c = document.createElement('canvas'); c.width = OW; c.height = OH;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, OW, OH);
    if ('filter' in g) { const f = Math.max(OW / ed.img.naturalWidth, OH / ed.img.naturalHeight) * 1.15, bw = ed.img.naturalWidth * f, bh = ed.img.naturalHeight * f; g.filter = 'blur(22px)'; g.drawImage(ed.img, (OW - bw) / 2, (OH - bh) / 2, bw, bh); g.filter = 'none'; }
    g.drawImage(ed.img, L.ox * k, L.oy * k, L.dw * k, L.dh * k);
    return c.toDataURL('image/jpeg', .85);
  };

  if (edit) { //isi edit resep
    $('#rn').value = edit.name; $('#rm').value = edit.time || '';
    $('#ri').value = edit.ing.join('\n'); $('#rs').value = edit.steps.join('\n'); $('#ro').checked = true;
    if (edit.photo) {
      const im = new Image();
      im.onload = () => showEditor(edit.photo, im, true);
      im.src = edit.photo;
    }
  }

  /* Draf teks formulir disimpan selama tab terbuka, jadi tidak hilang saat pindah halaman lalu kembali */
  const DK = 'syf.draft.' + (edit ? edit.id : 'baru'), F = ['rn', 'rm', 'ri', 'rs'];
  const clearDraft = () => { try { sessionStorage.removeItem(DK); } catch { /* abaikan */ } };
  try {
    const dr = JSON.parse(sessionStorage.getItem(DK) || 'null');
    if (dr) { F.forEach(k => { if (typeof dr[k] === 'string') $('#' + k).value = dr[k]; }); if (dr.ro) $('#ro').checked = true; }
  } catch { /* abaikan */ }
  const saveDraft = () => { try { sessionStorage.setItem(DK, JSON.stringify({ ...Object.fromEntries(F.map(k => [k, $('#' + k).value])), ro: $('#ro').checked })); } catch { /* abaikan */ } };
  ['input', 'change'].forEach(ev => $('.panel', app).addEventListener(ev, saveDraft));
  $('#cancel').onclick = clearDraft;

  if (edit) $('#delr').onclick = () => deleteMine(edit.id);

  $('#send').onclick = async () => { //mengirim simpan resep
    const n = $('#rn').value.trim(), I = lines('#ri'), S = lines('#rs');
    if (!n || !I.length || !S.length) return err('Nama resep, bahan, dan langkah wajib diisi.');
    if (!$('#ro').checked) return err('Centang pernyataan kepemilikan foto/resep terlebih dahulu.');
    const body = { name: n, time: +$('#rm').value || null, ing: I, steps: S, photo: exportPhoto() };
    const btn = $('#send'); btn.disabled = true; $('#e').innerHTML = '';
    try {
      // Batas panjang dan kepemilikan resep dicek oleh api.js
      if (edit) await api('PUT', '/recipes/' + encodeURIComponent(edit.id), body); else await api('POST', '/recipes', body);
      await refreshRecipes();
    } catch (e) { btn.disabled = false; return err(e.message); }
    clearDraft();
    toast(edit ? 'Perubahan resep disimpan.' : 'Resep terkirim dan sudah tampil di Resep komunitas.'); location.hash = edit ? edit.id : '';
  };
}

/* Ingat halaman terakhir di bagian Resep (per tab). Pindah ke Simpanan lalu kembali tidak mengembalikan ke halaman utama;
   pengguna sendiri yang kembali lewat tombol "Kembali ke resep utama". */
const LAST = 'syf.resep.last';
const lastGet = () => { try { return sessionStorage.getItem(LAST) || ''; } catch { return ''; } };
const lastSet = h => { try { h ? sessionStorage.setItem(LAST, h) : sessionStorage.removeItem(LAST); } catch { /* abaikan */ } };
if (!location.hash && lastGet()) history.replaceState(null, '', location.pathname + location.search + '#' + lastGet());

function route() { //mengtur pindah hal route
  const h = location.hash.slice(1);
  lastSet(h);
  if (h === 'bagikan') return shareView();
  if (h.startsWith('edit-')) {
    const r = rec(h.slice(5));
    if (r && r.user && r.by && r.by === user()) return shareView(r);
    toast('Kamu hanya bisa mengedit resepmu sendiri.'); location.hash = ''; return;
  }
  const r = rec(h); if (r) return detailView(r);
  if (h) lastSet('');
  listView();
}
window.addEventListener('hashchange', route); //jlnkan hal resep
window.scrollTo(0, 0);
buildNav(); route();
