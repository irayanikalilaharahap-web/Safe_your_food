/* Halaman Tips */
import { $, buildNav, bindPhotos, go } from './common.js';

const TIPS = [
  ['Simpan dengan benar', 'Bungkus sayuran dengan tisu dapur lalu masukkan ke wadah tertutup agar tidak cepat layu.'],
  ['Sayur mulai layu?', 'Tumis, buat sup, atau campur ke telur dadar. Layu belum tentu busuk.', 1],
  ['Nasi sisa semalam', 'Simpan di kulkas maksimal sehari, lalu olah jadi nasi goreng atau bakwan.'],
  ['Pakai yang lama dulu', 'Taruh bahan yang hampir habis masa simpannya di barisan paling depan.'],
  ['Cek sebelum diolah', 'Bau asam, berlendir, atau berjamur berarti jangan dimakan.', 1],
  ['Bekukan per porsi', 'Potong dan bekukan sisa ayam atau sosis per porsi supaya mudah dipakai.']
];
$('#app').innerHTML = `<h1 class="pg">Tips anti food waste</h1><p class="sub">Biar bahan awet dan tidak terbuang sia-sia.</p>
<section class="feature"><div class="photo" data-photo="tips-utama" data-label="Tips utama">Ilustrasi tips</div><div><h2>Simpan makanan supaya awet lebih lama</h2><p>Kelompokkan bahan berdasarkan tanggal kedaluwarsa, dan bekukan bahan tertentu agar tahan lebih lama. Atur porsi masak supaya tidak ada makanan yang tersisa.</p><button class="btn" id="coba" type="button">Coba masak dari sisa</button></div></section>
<section class="tips">${TIPS.map(([t, p, b], i) => `<article class="tip ${b ? 'alt' : ''}"><div class="photo" data-photo="tips-${i + 1}" data-label="${t}">Ilustrasi</div><div class="tb"><h3>${t}</h3><p>${p}</p></div></article>`).join('')}</section>`;
buildNav(); bindPhotos();
$('#coba').onclick = () => go('Bahan');