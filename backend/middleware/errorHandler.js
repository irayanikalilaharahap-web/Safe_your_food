// Penanganan error terpusat. Semua error dikirim sebagai JSON { message, ...data }.
function notFound(req, res) { res.status(404).json({ message: 'Alamat tidak ditemukan.' }); }

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Data terlalu besar. Coba foto yang lebih kecil.' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Format JSON tidak valid.' });
  if (err.code === '23505') return res.status(409).json({ message: 'Data sudah ada.' });          // unique violation
  if (err.code === '23503') return res.status(400).json({ message: 'Data terkait tidak ditemukan.' }); // foreign key
  if (err.status && err.status < 500) return res.status(err.status).json({ message: err.message, ...(err.data || {}) });
  console.error(err);
  res.status(500).json({ message: 'Terjadi kesalahan di server.' });
}
module.exports = { notFound, errorHandler };
