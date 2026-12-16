/* Halaman Tips — ditulis dengan React */
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { buildNav, bindPhotos, go } from './common.js';
import { api } from './api.js';
import { DEFAULT_FEATURE, DEFAULT_TIPS } from './tipsdata.js';

/* Foto tampil utuh (tidak dipotong); sisi kosong diisi versi buram dari foto yang sama */
function fitPhotos(root) {
  root.querySelectorAll('.photo[data-photo]').forEach(slot => {
    const im = slot.querySelector('img'); if (!im) return;
    slot.classList.add('fit'); slot.style.setProperty('--bg', `url("${im.src}")`);
  });
}

/* Kotak foto: kalau alamatnya '' (kosong) berarti tanpa foto */
function Photo({ id, label, src, children }) {
  const ref = useRef(null);
  useEffect(() => { if (ref.current && src) ref.current._src = src; }, [src]);
  if (src === '') return null;
  return <div className="photo" data-photo={id} data-label={label} ref={ref}>{children}</div>;
}

function Tips() {
  const [cfg, setCfg] = useState(undefined);
  const root = useRef(null);

  /* Isi bisa diubah admin; kalau belum pernah, pakai isi bawaan */
  useEffect(() => { api('GET', '/tips').then(setCfg).catch(() => setCfg(null)); }, []);

  useEffect(() => {
    if (cfg === undefined || !root.current) return;
    buildNav(); bindPhotos(root.current); fitPhotos(root.current);
  }, [cfg]);

  if (cfg === undefined) return null;
  const F = { ...DEFAULT_FEATURE, ...(cfg && cfg.feature) };
  const tips = cfg && Array.isArray(cfg.list) ? cfg.list : DEFAULT_TIPS;
  /* teks = alamat foto, '' = tanpa foto, tidak ada = foto bawaan dari src/photos.js */
  const featurePhoto = typeof F.photo === 'string' ? F.photo : undefined;

  return (
    <div ref={root}>
      <h1 className="pg">Tips anti food waste</h1>
      <p className="sub">Biar bahan awet dan tidak terbuang sia-sia.</p>
      <section className={'feature' + (featurePhoto === '' ? ' nop' : '')}>
        <Photo id="tips-utama" label="Tips utama" src={featurePhoto}>Ilustrasi tips</Photo>
        <div>
          <h2>{F.t}</h2>
          <p>{F.p}</p>
          <button className="btn" type="button" onClick={() => go('Bahan')}>Coba masak dari sisa</button>
        </div>
      </section>
      <section className="tips">
        {tips.map(([t, p, alt, photo], i) => (
          <article className={'tip' + (alt ? ' alt' : '')} key={i}>
            <Photo id={`tips-${i + 1}`} label={t} src={typeof photo === 'string' ? photo : undefined}>Ilustrasi</Photo>
            <div className="tb"><h3>{t}</h3><p>{p}</p></div>
          </article>
        ))}
      </section>
    </div>
  );
}

createRoot(document.getElementById('app')).render(<Tips />);
