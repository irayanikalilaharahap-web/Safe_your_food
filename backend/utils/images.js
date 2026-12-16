// Menyimpan foto kiriman frontend (data URL base64) sebagai file di folder uploads/.
// Database hanya menyimpan alamat file (mis. /uploads/abc123.jpg), bukan isi fotonya.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { fail } = require('./errors');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const MAX_BYTES = 1_200_000;
const DATA_RE = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/;
const EXT = { jpeg: 'jpg', png: 'png', webp: 'webp' };

// Pastikan isi file benar-benar gambar (cek byte awal), bukan sekadar label "image/..."
const MAGIC = {
  jpeg: b => b[0] === 0xff && b[1] === 0xd8,
  png: b => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  webp: b => b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP',
};

const isUploadPath = p => typeof p === 'string' && /^\/uploads\/[a-f0-9]{32}\.(jpg|png|webp)$/.test(p);

/**
 * Terima foto dari input pengguna dan kembalikan alamat yang disimpan di database.
 *  - ''                   -> '' (tanpa foto)
 *  - '/uploads/xxx.jpg'   -> dipertahankan kalau sama dengan foto lama (`keep`)
 *  - data URL base64      -> disimpan jadi file baru
 *  - '/images/xxx.jpg'    -> hanya jika allowStatic (foto bawaan frontend, khusus Tips)
 */
function savePhoto(input, { keep = '', allowStatic = false } = {}) {
  if (typeof input !== 'string' || !input) return '';
  if (isUploadPath(input)) { if (input === keep) return input; fail(400, 'Foto tidak valid.'); }
  if (allowStatic && /^\/images\/[A-Za-z0-9_%. -]{1,100}\.(jpe?g|png|webp)$/.test(input) && !input.includes('..')) return input;
  const m = DATA_RE.exec(input);
  if (!m) fail(400, 'Format foto tidak didukung. Pakai JPG atau PNG.');
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > MAX_BYTES) fail(400, 'Foto terlalu besar. Coba foto yang lebih kecil.');
  if (!MAGIC[m[1]](buf)) fail(400, 'Isi file bukan gambar yang valid.');
  const name = crypto.randomBytes(16).toString('hex') + '.' + EXT[m[1]];
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  fs.writeFileSync(path.join(UPLOAD_DIR, name), buf);
  return '/uploads/' + name;
}

/** Hapus file foto dari disk (diabaikan kalau bukan file unggahan atau sudah tidak ada). */
function removePhoto(p) {
  if (!isUploadPath(p)) return;
  fs.unlink(path.join(UPLOAD_DIR, path.basename(p)), () => {});
}

module.exports = { UPLOAD_DIR, savePhoto, removePhoto, isUploadPath };
