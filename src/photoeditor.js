/* Editor foto yang bisa dipakai ulang: geser, zoom, putar, tampilkan utuh. Hasilnya JPEG (data URL) sesuai rasio bingkai. */
const PEN = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>';

/** host: elemen kosong tempat editor dipasang. photo: data URL foto yang sudah ada (opsional).
 *  Mengembalikan { get(): data URL foto (atau '' bila tanpa foto), error: (msg) => void (opsional diganti pemanggil) } */
export function mountPhotoEditor(host, { photo = '', onError = () => {}, ratio = [8, 5], label = 'Unggah foto masakan (opsional)' } = {}) {
  const [rw, rh] = ratio, OW = rw >= rh ? 800 : Math.round(800 * rw / rh), OH = rw >= rh ? Math.round(800 * rh / rw) : 800;
  let dirty = false;   // true kalau foto digeser/di-zoom/diputar/diganti; kalau belum, foto lama dikembalikan apa adanya
  host.innerHTML = `<label class="drop" data-r="dz"><span>${label}</span><input type="file" data-r="file" accept="image/*" hidden></label>
    <div class="cropbox" data-r="cb" hidden>
      <div class="crop" data-r="crop" tabindex="0" aria-label="Bingkai foto. Geser untuk mengatur posisi.">
        <i class="bgb" data-r="bgb"></i><img data-r="img" alt="Pratinjau foto"><i class="grid" aria-hidden="true"></i>
        <button type="button" class="pen" data-r="pen" aria-label="Atur foto" title="Atur foto" aria-expanded="true">${PEN}</button>
      </div>
      <div class="ctl" data-r="ctl">
        <div class="zoomrow"><button type="button" class="lnk" data-r="zout" aria-label="Perkecil">−</button><input type="range" data-r="zm" min="0.3" max="3" step="any" value="1" aria-label="Zoom foto"><button type="button" class="lnk" data-r="zin" aria-label="Perbesar">+</button></div>
        <div class="tools"><button type="button" class="lnk" data-r="rot">Putar</button><button type="button" class="lnk" data-r="fit">Utuh</button><button type="button" class="lnk" data-r="rst">Penuhi</button><button type="button" class="lnk" data-r="chg">Ganti foto</button><button type="button" class="lnk" data-r="rm">Hapus foto</button></div>
      </div>
    </div>`;
  const q = n => host.querySelector(`[data-r="${n}"]`);
  const crop = q('crop'), ci = q('img'), zm = q('zm'), ctl = q('ctl'), pen = q('pen');
  crop.style.aspectRatio = `${rw} / ${rh}`;
  const ed = { img: null, zoom: 1, u: .5, v: .5 };

  const bounds = () => {
    const W = crop.clientWidth, H = crop.clientHeight, nw = ed.img.naturalWidth, nh = ed.img.naturalHeight;
    const cover = Math.max(W / nw, H / nh), contain = Math.min(W / nw, H / nh);
    return { W, H, nw, nh, cover, min: Math.min(1, contain / cover) };
  };
  const layout = () => {
    if (!ed.img || !crop.isConnected) return;
    const { W, H, nw, nh, cover, min } = bounds();
    if (!W || !H) return;
    zm.min = min; ed.zoom = Math.min(3, Math.max(min, ed.zoom)); zm.value = ed.zoom;
    const sc = cover * ed.zoom, dw = nw * sc, dh = nh * sc;
    let ox = W / 2 - ed.u * dw, oy = H / 2 - ed.v * dh;
    ox = dw <= W ? (W - dw) / 2 : Math.min(0, Math.max(W - dw, ox));
    oy = dh <= H ? (H - dh) / 2 : Math.min(0, Math.max(H - dh, oy));
    ed.u = (W / 2 - ox) / dw; ed.v = (H / 2 - oy) / dh;
    Object.assign(ci.style, { width: dw + 'px', height: dh + 'px', left: ox + 'px', top: oy + 'px' });
    return { ox, oy, dw, dh, W };
  };
  const setZoom = z => { dirty = true; ed.zoom = z; layout(); };
  const show = (url, im, open) => {
    ed.img = im; ed.zoom = 1; ed.u = .5; ed.v = .5; ci.src = url; q('bgb').style.backgroundImage = `url(${url})`;
    q('cb').hidden = false; q('dz').hidden = true; ctl.hidden = !open; pen.setAttribute('aria-expanded', open);
    layout();
  };
  const reset = () => { ed.img = null; q('cb').hidden = true; q('dz').hidden = false; q('file').value = ''; };

  q('file').onchange = e => {
    const f = e.target.files[0]; if (!f) return; dirty = true;
    const im = new Image(), url = URL.createObjectURL(f);
    im.onload = () => show(url, im, true);
    im.onerror = () => { if (!ed.img) reset(); onError('Foto tidak bisa dibuka. Coba format JPG atau PNG.'); };
    im.src = url;
  };
  zm.oninput = e => setZoom(+e.target.value);
  q('zin').onclick = () => setZoom(ed.zoom + .25);
  q('zout').onclick = () => setZoom(ed.zoom - .25);
  q('rm').onclick = reset;
  q('chg').onclick = () => q('file').click();
  q('rst').onclick = () => { ed.u = .5; ed.v = .5; setZoom(1); };
  q('fit').onclick = () => { ed.u = .5; ed.v = .5; setZoom(0); };
  pen.onpointerdown = e => e.stopPropagation();
  pen.onclick = () => { ctl.hidden = !ctl.hidden; pen.setAttribute('aria-expanded', !ctl.hidden); };
  q('rot').onclick = () => {
    if (!ed.img) return; dirty = true;
    const c = document.createElement('canvas'), w = ed.img.naturalWidth, h = ed.img.naturalHeight; c.width = h; c.height = w;
    const g = c.getContext('2d'); g.translate(h, 0); g.rotate(Math.PI / 2); g.drawImage(ed.img, 0, 0);
    const url = c.toDataURL('image/jpeg', .92), im = new Image();
    im.onload = () => { const z = ed.zoom; ed.img = im; ci.src = url; q('bgb').style.backgroundImage = `url(${url})`; ed.u = .5; ed.v = .5; setZoom(z); };
    im.src = url;
  };

  const ptrs = new Map(); let last = null;
  crop.onpointerdown = e => {
    if (!ed.img) return; crop.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    last = ptrs.size === 2 ? { d: dist(), z: ed.zoom } : null; crop.classList.add('grab');
  };
  const dist = () => { const [a, b] = [...ptrs.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  crop.onpointermove = e => {
    if (!ptrs.has(e.pointerId)) return; const L = layout(); if (!L) return;
    const prev = ptrs.get(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2 && last) { setZoom(last.z * dist() / last.d); return; }
    dirty = true; ed.u -= (e.clientX - prev.x) / L.dw; ed.v -= (e.clientY - prev.y) / L.dh; layout();
  };
  crop.onpointerup = crop.onpointercancel = e => { ptrs.delete(e.pointerId); last = null; if (!ptrs.size) crop.classList.remove('grab'); };
  crop.onkeydown = e => {
    if (!ed.img) return; const s = .03 / ed.zoom, k = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
    if (k) { e.preventDefault(); dirty = true; ed.u += k[0]; ed.v += k[1]; layout(); }
    else if (e.key === '+' || e.key === '=') setZoom(ed.zoom + .1); else if (e.key === '-') setZoom(ed.zoom - .1);
  };
  crop.addEventListener('wheel', e => { if (!ed.img) return; e.preventDefault(); setZoom(ed.zoom - e.deltaY * .002); }, { passive: false });
  const onResize = () => { if (!crop.isConnected) return window.removeEventListener('resize', onResize); layout(); };
  window.addEventListener('resize', onResize);

  if (photo) { const im = new Image(); im.onload = () => show(photo, im, true); im.src = photo; }

  return {
    get() {
      if (!ed.img) return '';
      if (photo && !dirty) return photo;
      const L = layout(); if (!L) return photo;
      const k = OW / L.W, c = document.createElement('canvas'); c.width = OW; c.height = OH;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, OW, OH);
      if ('filter' in g) { const f = Math.max(OW / ed.img.naturalWidth, OH / ed.img.naturalHeight) * 1.15, bw = ed.img.naturalWidth * f, bh = ed.img.naturalHeight * f; g.filter = 'blur(22px)'; g.drawImage(ed.img, (OW - bw) / 2, (OH - bh) / 2, bw, bh); g.filter = 'none'; }
      g.drawImage(ed.img, L.ox * k, L.oy * k, L.dw * k, L.dh * k);
      return c.toDataURL('image/jpeg', .85);
    }
  };
}
