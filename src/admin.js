/* Panel admin: kelola Tips, moderasi resep komunitas, dan pengguna. Masuk hanya dengan kode admin (lihat ADMIN.md). */
import { $, esc, toast, RECIPES, EYE, bindEyes } from './common.js';
import { api } from './api.js';
import { PHOTOS } from './photos.js';
import { mountPhotoEditor } from './photoeditor.js';
import { DEFAULT_FEATURE, DEFAULT_TIPS } from './tipsdata.js';

const app = $('#app');
const TABS = [['ringkasan', 'Ringkasan'], ['tips', 'Tips'], ['bawaan', 'Resep bawaan'], ['resep', 'Resep komunitas'], ['pengguna', 'Pengguna']];
const fmt = ts => ts ? new Date(ts).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';
const ask = m => confirm(m);

let adminName = null, notice = '';
class Expired extends Error {}
/** Panggil API. Kalau sesi admin sudah berakhir (401), tampilkan halaman masuk lagi. */
async function A(method, path, body) {
  try { return await api(method, '/admin' + path, body); }
  catch (e) {
    if (e.status === 401) { adminName = null; notice = 'Sesi berakhir. Silakan masuk lagi.'; gate(); throw new Expired(); }
    throw e;
  }
}
const safe = fn => async (...a) => { try { await fn(...a); } catch (e) { if (!(e instanceof Expired)) toast(e.message || 'Terjadi kesalahan.'); } };

function gate(configured = true) {
  $('#adm-out').innerHTML = '';
  if (!configured) {
    app.innerHTML = `<div class="authcard panel"><h3>Admin belum disiapkan</h3><div class="pb"><p class="note l">Kode admin belum dibuat di database. Jalankan <code>npm run db:init</code> di folder backend, lalu muat ulang halaman.</p></div></div>`;
    return;
  }
  app.innerHTML = `<div class="authcard panel"><h3>Masuk admin</h3><div class="pb">
    ${notice ? `<div class="infonote">${esc(notice)}</div>` : ''}
    <form id="f" novalidate>
    <label class="f">Kode admin<span class="pw"><input type="password" id="p" autocomplete="off" autocapitalize="none" spellcheck="false">${EYE}</span></label>
    <div id="e" aria-live="polite"></div><button class="btn wide" id="go" type="submit">Masuk</button></form></div></div>`;
  notice = '';
  const err = m => { $('#e').innerHTML = m ? `<div class="err">${esc(m)}</div>` : ''; };
  let timer = 0;
  const countdown = secs => {
    clearInterval(timer); let left = secs; const go = $('#go');
    const tick = () => { if (!$('#go')) return clearInterval(timer); if (left > 0) { err(`Terlalu banyak percobaan. Coba lagi dalam ${left} detik.`); go.disabled = true; left--; } else { go.disabled = false; clearInterval(timer); err(''); } };
    tick(); timer = setInterval(tick, 1000);
  };
  $('#p').focus();
  bindEyes(app);
  $('#f').onsubmit = async e => {
    e.preventDefault();
    const pw = $('#p').value;
    if (!pw) return err('Isi kode admin.');
    const go = $('#go'); go.disabled = true; go.textContent = 'Memeriksa…';
    try { adminName = (await api('POST', '/admin/login', { password: pw })).name; }
    catch (x) {
      go.textContent = 'Masuk'; $('#p').value = '';
      if (x.status === 429) return countdown(x.data.retryAfter || 30);
      go.disabled = false; err(x.message); $('#p').focus(); return;
    }
    lastAct = lastPing = Date.now(); show();
  };
}

/* Keluar otomatis kalau 30 menit tidak ada aktivitas; selama ada aktivitas, sesi admin diperpanjang */
const IDLE = 30 * 60 * 1000;
let lastAct = Date.now(), lastPing = Date.now(), watching = false;
function watchSession() {
  if (watching) return; watching = true;
  ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, () => {
    lastAct = Date.now();
    if (adminName && lastAct - lastPing > 5 * 60 * 1000) { lastPing = lastAct; api('GET', '/admin/me').catch(() => {}); }
  }, true));
  setInterval(async () => {
    if (!adminName || Date.now() - lastAct < IDLE) return;
    adminName = null; try { await api('POST', '/admin/logout'); } catch { /* abaikan */ }
    notice = 'Sesi berakhir karena tidak ada aktivitas. Silakan masuk lagi.'; gate();
  }, 15000);
}

const tab = () => { const h = location.hash.slice(1); return TABS.some(t => t[0] === h) ? h : 'ringkasan'; };
function show() {
  if (!adminName) return;
  watchSession();
  $('#adm-out').innerHTML = '<button type="button" class="btn sm" id="out">Keluar</button>';
  $('#out').onclick = safe(async () => { await api('POST', '/admin/logout'); adminName = null; location.href = 'index.html'; });
  const t = tab();
  app.innerHTML = `<h1 class="pg">Panel admin</h1><p class="sub">Halo, ${esc(adminName)}. Kelola isi dan pengguna Safe Your Food dari sini.</p>
    <nav class="atabs" aria-label="Menu admin">${TABS.map(([k, n]) => `<a href="#${k}" class="${k === t ? 'on' : ''}">${n}</a>`).join('')}</nav>
    <div id="pane"><p class="note l">Memuat…</p></div>`;
  safe(() => ({ ringkasan, tips, bawaan, resep, pengguna })[t]($('#pane')))();
}
window.addEventListener('hashchange', () => { if (adminName) show(); });

async function ringkasan(el) {
  const st = await A('GET', '/stats');
  if (!el.isConnected) return;
  el.innerHTML = `<div class="astats">
    <div class="astat"><b>${st.users}</b><span>Pengguna terdaftar</span></div>
    <div class="astat"><b>${st.community}</b><span>Resep komunitas</span></div>
    <div class="astat"><b>${st.hidden}</b><span>Resep disembunyikan</span></div>
    <div class="astat"><b>${st.banned}</b><span>Nama diblokir</span></div></div>
    <section class="acard"><h3>Ekspor data</h3>
      <div class="arow"><button type="button" class="btn sm" id="exp">Unduh ekspor data</button></div></section>`;
  $('#exp').onclick = safe(async () => {
    const data = await A('GET', '/export');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
    a.download = `safeyourfood-ekspor-${new Date().toISOString().slice(0, 10)}.json`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
}

async function tips(el) {
  const c = await A('GET', '/tips');
  const custom = !!(c && Array.isArray(c.list));
  /* photo: alamat foto yang tampil sekarang. kosong = foto bawaan di folder public/images (tips-utama.jpg, tips-1.jpg, dst.) */
  const D = {
    f: { ...DEFAULT_FEATURE, ...(c && c.feature) },
    l: (custom ? c.list : DEFAULT_TIPS).map((x, i) => ({ t: x[0], p: x[1], alt: !!x[2], photo: x[3] ?? PHOTOS['tips-' + (i + 1)] ?? '' }))
  };
  D.f.photo = D.f.photo ?? PHOTOS['tips-utama'] ?? '';
  let eds = [], fed = null;
  const sync = () => { if (fed) D.f.photo = fed.get(); eds.forEach((e, i) => { if (D.l[i]) D.l[i].photo = e.get(); }); };
  const draw = () => {
    el.innerHTML = `<section class="acard"><h3>Tips utama</h3>
      <label class="f">Judul<input type="text" id="ft" maxlength="80" value="${esc(D.f.t)}"></label>
      <label class="f">Isi<textarea id="fp" maxlength="400">${esc(D.f.p)}</textarea></label>
      <div class="f" style="font-weight:700;margin-top:12px">Foto</div><div id="fph" class="tipph"></div></section>
      <section class="acard"><h3>Daftar tips <span class="muted">(${D.l.length})</span></h3>
      ${D.l.map((x, i) => `<div class="atip" data-i="${i}"><div class="atip-h"><b class="atip-n">Tip ${i + 1}</b><span class="atip-b">
        <button type="button" class="ib" data-a="up" ${i ? '' : 'disabled'} aria-label="Naikkan">↑</button><button type="button" class="ib" data-a="down" ${i < D.l.length - 1 ? '' : 'disabled'} aria-label="Turunkan">↓</button><button type="button" class="ib del" data-a="del">Hapus</button></span></div>
        <input type="text" data-k="t" maxlength="60" placeholder="Judul tip" value="${esc(x.t)}"><textarea data-k="p" maxlength="300" placeholder="Isi tip">${esc(x.p)}</textarea>
        <div class="f" style="font-weight:700;margin-top:10px">Foto</div><div class="tipph" data-ph></div>
        <label class="achk"><input type="checkbox" data-k="alt" ${x.alt ? 'checked' : ''}> Kartu berwarna biru</label></div>`).join('') || '<p class="note l">Belum ada tip.</p>'}
      <div class="arow"><button type="button" class="btn sm" id="add">+ Tambah tip</button></div></section>
      <div class="arow sticky"><button type="button" class="btn" id="save">Simpan perubahan</button><a class="btn sm" href="tips.html" target="_blank" rel="noopener">Lihat halaman Tips</a><button type="button" class="btn sm ghost" id="rst">Kembalikan ke bawaan</button></div>`;
    const onError = m => toast(m);
    fed = mountPhotoEditor($('#fph'), { photo: D.f.photo, onError, ratio: [4, 5], label: 'Unggah foto Tips utama (opsional)' });
    $('#ft').oninput = e => { D.f.t = e.target.value; }; $('#fp').oninput = e => { D.f.p = e.target.value; };
    eds = [];
    el.querySelectorAll('.atip').forEach(r => {
      const i = +r.dataset.i;
      eds[i] = mountPhotoEditor($('[data-ph]', r), { photo: D.l[i].photo, onError, ratio: [3, 4], label: 'Unggah foto tip (opsional)' });
      r.querySelectorAll('[data-k]').forEach(f => { f.oninput = () => { D.l[i][f.dataset.k] = f.type === 'checkbox' ? f.checked : f.value; }; });
      r.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
        const a = b.dataset.a;
        if (a === 'del') { if (!ask('Hapus tip ini?')) return; sync(); D.l.splice(i, 1); }
        else { sync(); const j = a === 'up' ? i - 1 : i + 1; [D.l[i], D.l[j]] = [D.l[j], D.l[i]]; }
        draw();
      });
    });
    $('#add').onclick = () => { sync(); D.l.push({ t: '', p: '', alt: false, photo: '' }); draw(); const t = el.querySelectorAll('.atip input[data-k=t]'); t[t.length - 1].focus(); };
    $('#save').onclick = safe(async () => {
      if (!D.f.t.trim() || !D.f.p.trim()) return toast('Judul dan isi Tips utama wajib diisi.');
      if (D.l.some(x => !x.t.trim() || !x.p.trim())) return toast('Setiap tip harus punya judul dan isi.');
      sync();
      const newBytes = [D.f.photo, ...D.l.map(x => x.photo)].reduce((n, p) => n + (p && p.startsWith('data:') ? p.length : 0), 0);
      if (newBytes > 2.6e6) return toast('Foto baru terlalu banyak sekaligus. Simpan dulu beberapa, lalu tambahkan sisanya.');
      await A('PUT', '/tips', { feature: { t: D.f.t.trim(), p: D.f.p.trim(), photo: D.f.photo }, list: D.l.map(x => [x.t.trim(), x.p.trim(), x.alt ? 1 : 0, x.photo]) });
      toast('Tips disimpan.'); await tips(el);
    });
    $('#rst').onclick = safe(async () => { if (!ask('Kembalikan semua Tips ke isi bawaan? Perubahanmu akan hilang.')) return; await A('DELETE', '/tips'); toast('Tips dikembalikan.'); await tips(el); });
  };
  draw();
}

async function bawaan(el) {
  let mode = null, DEF = await A('GET', '/default-recipes');   // null = daftar, 'new' = resep baru, atau id resep yang diedit
  const reload = async () => { DEF = await A('GET', '/default-recipes'); };
  const list = () => {
    const thumb = src => `<div class="arec-ph">${src ? `<img src="${esc(src)}" alt="">` : 'Tanpa foto'}</div>`;
    el.innerHTML = `<div class="arow" style="margin:0 0 12px"><button type="button" class="btn" id="new">+ Tambah resep bawaan</button></div>
      <h3 class="ah">Ditambahkan admin <span class="muted">(${DEF.length})</span></h3>
      ${DEF.map(c => `<article class="arec" data-id="${esc(c.id)}">${thumb(c.photo)}
        <div class="arec-b"><h4>${esc(c.name)}</h4><p class="muted">${c.time ? c.time + ' menit' : 'Waktu fleksibel'} · ± ${c.gram || Math.max(100, c.ing.length * 50)} g · ${c.ing.length} bahan · ${c.steps.length} langkah</p>
        <div class="chips">${c.home ? '<span class="chip g">Di Beranda</span>' : ''}</div>
        <div class="arow"><button type="button" class="btn sm" data-a="edit">Edit</button><button type="button" class="btn sm ghost" data-a="del">Hapus</button></div></div></article>`).join('') || '<div class="emptybox"><h3>Belum ada</h3><p>Resep yang kamu tambahkan di sini tampil ke semua pengguna sebagai resep bawaan, bukan komunitas.</p></div>'}
      <h3 class="ah">Bawaan dari kode <span class="muted">(${RECIPES.length}, hanya bisa diubah lewat file kode)</span></h3>
      <div class="abuilt">${RECIPES.map(r => `<div class="abi"><div class="arec-ph sm">${PHOTOS['recipe-' + r.id] ? `<img src="${esc(PHOTOS['recipe-' + r.id])}" alt="" loading="lazy">` : ''}</div><div><b>${esc(r.name)}</b><span class="muted">${r.time} menit · ± ${r.gram} g${r.com ? ' · Komunitas' : ''}</span></div></div>`).join('')}</div>`;
    $('#new').onclick = () => { mode = 'new'; form(); };
    el.querySelectorAll('.arec').forEach(r => r.querySelectorAll('[data-a]').forEach(b => b.onclick = safe(async () => {
      const id = r.dataset.id;
      if (b.dataset.a === 'edit') { mode = id; return form(); }
      const c = DEF.find(x => x.id === id); if (!c || !ask(`Hapus resep “${c.name}”?`)) return;
      await A('DELETE', '/default-recipes/' + encodeURIComponent(id)); await reload(); toast('Resep dihapus.'); list();
    })));
  };

  const form = () => {
    const cur = mode === 'new' ? null : DEF.find(x => x.id === mode);
    if (mode !== 'new' && !cur) { mode = null; return list(); }
    const c = cur || { name: '', time: '', gram: '', ing: [], steps: [], keys: [], home: false, photo: '' };
    el.innerHTML = `<section class="acard"><h3>${cur ? 'Edit resep bawaan' : 'Tambah resep bawaan'}</h3>
      <label class="f">Nama resep<input type="text" id="bn" maxlength="60" value="${esc(c.name)}"></label>
      <div class="arow2"><label class="f">Waktu memasak (opsional)<span class="unit"><input type="number" id="bt" min="1" inputmode="numeric" placeholder="Contoh: 25" value="${esc(c.time || '')}"><em>menit</em></span></label>
      <label class="f">Terselamatkan (opsional)<span class="unit"><input type="number" id="bg" min="1" inputmode="numeric" placeholder="Otomatis" value="${esc(c.gram || '')}"><em>gram</em></span></label></div>
      <div class="f" style="font-weight:700;margin-top:12px">Foto</div><div id="pe"></div>
      <label class="f">Daftar bahan, satu bahan per baris<textarea id="bi" rows="6">${esc(c.ing.join('\n'))}</textarea></label>
      <label class="f">Langkah memasak, satu langkah per baris<textarea id="bs" rows="8">${esc(c.steps.join('\n'))}</textarea></label>
      <label class="f">Bahan utama, pisahkan dengan koma (opsional)<input type="text" id="bk" maxlength="200" placeholder="Contoh: telur ayam, wortel, nasi" value="${esc((c.keys || []).join(', '))}"></label>
      <label class="achk"><input type="checkbox" id="bh" ${c.home ? 'checked' : ''}> Tampilkan di Beranda (bagian Resep)</label>
      <div id="e"></div>
      <div class="arow"><button type="button" class="btn" id="sv">${cur ? 'Simpan perubahan' : 'Tambah resep'}</button><button type="button" class="btn sm" id="cancel">Batal</button></div></section>`;
    const err = m => { $('#e').innerHTML = `<div class="err">${esc(m)}</div>`; };
    const ep = mountPhotoEditor($('#pe'), { photo: c.photo, onError: err });
    $('#cancel').onclick = () => { mode = null; list(); };
    $('#sv').onclick = async () => {
      const lines = id => $(id).value.split('\n').map(x => x.trim()).filter(Boolean);
      const name = $('#bn').value.trim(), ing = lines('#bi'), steps = lines('#bs');
      if (!name || !ing.length || !steps.length) return err('Nama resep, bahan, dan langkah wajib diisi.');
      const body = {
        name, time: +$('#bt').value || null, gram: +$('#bg').value || null, ing, steps,
        keys: $('#bk').value.split(',').map(x => x.trim().toLowerCase()).filter(Boolean), home: $('#bh').checked, photo: ep.get()
      };
      const btn = $('#sv'); btn.disabled = true;
      try {
        if (cur) await A('PUT', '/default-recipes/' + encodeURIComponent(cur.id), body); else await A('POST', '/default-recipes', body);
        await reload();
      } catch (e) { btn.disabled = false; if (!(e instanceof Expired)) err(e.message); return; }
      toast(cur ? 'Perubahan disimpan.' : 'Resep ditambahkan.'); mode = null; list();
    };
  };
  list();
}

async function resep(el) {
  let q = '', ALL = await A('GET', '/recipes');
  const draw = () => {
    const L = ALL.filter(c => !q || (c.name + ' ' + (c.by || '')).toLowerCase().includes(q));
    el.innerHTML = `<div class="arow"><input type="search" id="q" placeholder="Cari nama resep atau penulis" value="${esc(q)}"></div>
      <p class="note l">${L.length} dari ${ALL.length} resep</p>
      ${L.map(c => `<article class="arec" data-id="${esc(c.id)}"><div class="arec-ph">${c.photo ? `<img src="${esc(c.photo)}" alt="">` : 'Tanpa foto'}</div>
        <div class="arec-b"><h4>${esc(c.name)}</h4><p class="muted">oleh ${esc(c.by || '-')} · ${fmt(c.ts)}</p>
        <div class="chips"><span class="chip ${c.hidden || c.authorBanned ? '' : 'g'}">${c.hidden ? 'Disembunyikan' : c.authorBanned ? 'Penulis diblokir' : 'Tampil'}</span></div>
        <div class="arow"><button type="button" class="btn sm" data-a="see">Lihat isi</button><button type="button" class="btn sm" data-a="hide">${c.hidden ? 'Tampilkan' : 'Sembunyikan'}</button><button type="button" class="btn sm ghost" data-a="del">Hapus</button></div>
        <div class="arec-d" hidden><b>Bahan</b><ul>${c.ing.map(x => `<li>${esc(x)}</li>`).join('')}</ul><b>Langkah</b><ol>${c.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div></div></article>`).join('') || '<div class="emptybox"><h3>Tidak ada resep</h3><p>Belum ada resep komunitas yang cocok.</p></div>'}`;
    const s = $('#q'); s.oninput = () => { q = s.value.trim().toLowerCase(); const p = s.selectionStart; draw(); const n = $('#q'); n.focus(); n.setSelectionRange(p, p); };
    el.querySelectorAll('.arec').forEach(r => r.querySelectorAll('[data-a]').forEach(b => b.onclick = safe(async () => {
      const a = b.dataset.a, c = ALL.find(x => x.id === r.dataset.id);
      if (a === 'see') { const d = $('.arec-d', r); d.hidden = !d.hidden; return; }
      if (!c) return draw();
      if (a === 'hide') { await A('PATCH', '/recipes/' + encodeURIComponent(c.id), { hidden: !c.hidden }); c.hidden = !c.hidden; toast(c.hidden ? 'Resep disembunyikan.' : 'Resep ditampilkan lagi.'); }
      if (a === 'del') { if (!ask(`Hapus resep “${c.name}” secara permanen?`)) return; await A('DELETE', '/recipes/' + encodeURIComponent(c.id)); ALL = ALL.filter(x => x !== c); toast('Resep dihapus.'); }
      draw();
    })));
  };
  draw();
}

async function pengguna(el) {
  let rows = await A('GET', '/users');
  const draw = () => {
    el.innerHTML = `${rows.map(u => `<article class="auser" data-k="${esc(u.k)}"><div class="auser-i"><h4>${esc(u.name)}</h4><p class="muted">${u.posts} resep dibagikan · ${u.saved} tersimpan${u.has ? '' : ' · akun sudah dihapus'}</p></div>
        <span class="chip ${u.banned ? '' : 'g'}">${u.banned ? 'Diblokir' : 'Aktif'}</span>
        <div class="arow"><button type="button" class="btn sm" data-a="ban">${u.banned ? 'Buka blokir' : 'Blokir'}</button>${u.has ? '<button type="button" class="btn sm ghost" data-a="del">Hapus akun</button>' : ''}</div></article>`).join('') || '<div class="emptybox"><h3>Belum ada pengguna</h3><p>Pengguna yang mendaftar akan muncul di sini.</p></div>'}`;
    el.querySelectorAll('.auser').forEach(r => r.querySelectorAll('[data-a]').forEach(b => b.onclick = safe(async () => {
      const k = r.dataset.k, a = b.dataset.a, u = rows.find(x => x.k === k); if (!u) return;
      const path = '/users/' + encodeURIComponent(k);
      if (a === 'ban') {
        if (u.banned) await A('POST', path + '/unban');
        else { if (!ask(`Blokir “${u.name}”?`)) return; await A('POST', path + '/ban'); }
      } else {
        if (!ask(`Hapus akun “${u.name}” beserta datanya dan semua resepnya? Tindakan ini tidak bisa dibatalkan.`)) return;
        await A('DELETE', path); toast('Akun dihapus.');
      }
      rows = await A('GET', '/users'); draw();
    })));
  };
  draw();
}

(async () => {
  try {
    const me = await api('GET', '/admin/me');
    if (me.name) { adminName = me.name; lastAct = lastPing = Date.now(); show(); } else gate(me.configured);
  } catch (e) {
    app.innerHTML = `<div class="authcard panel"><h3>Penyimpanan tidak tersedia</h3><div class="pb"><p class="note l">${esc(e.message)}</p></div></div>`;
  }
})();
