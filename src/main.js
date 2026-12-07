/* Beranda */
import { $, go, buildNav, bindPhotos, cardEl, RECIPES } from './common.js';

const CATEGORIES = ['Protein', 'Karbohidrat', 'Sayuran'];

function buildCategories() {
  const box = $('#cats');
  CATEGORIES.forEach(c => {
    const el = document.createElement('div');
    el.className = 'cat'; el.tabIndex = 0;
    el.innerHTML = `<div class="photo" data-photo="cat-${c.toLowerCase()}" data-label="${c}"></div>${c}`;
    const open = () => go('Bahan', '#' + c.toLowerCase());
    el.addEventListener('click', open);
    el.addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
    box.appendChild(el); bindPhotos(el);
  });
}

buildNav();
buildCategories();
RECIPES.filter(r => !r.com).forEach(r => $('#recipes').appendChild(cardEl(r)));
$('#btnMulai').addEventListener('click', () => go('Bahan'));
bindPhotos($('.hero'));