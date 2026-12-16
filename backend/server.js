require('dotenv').config();
const path = require('path');
const fs = require('fs');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

const { pool } = require('./db');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { UPLOAD_DIR } = require('./utils/images');

const app = express();
const PORT = process.env.PORT || 3000;
const isProd = process.env.NODE_ENV === 'production';

app.disable('x-powered-by');
if (isProd) app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' }, contentSecurityPolicy: false }));
app.use(cors({
  origin: (process.env.FRONTEND_ORIGIN || 'http://localhost:5173').split(',').map(s => s.trim()),
  credentials: true,
}));
app.use(express.json({ limit: '3mb' }));   // foto dikirim sebagai base64
app.use(cookieParser());

// Batas umum: 600 permintaan / 15 menit per IP
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 600, standardHeaders: true, legacyHeaders: false, message: { message: 'Terlalu banyak permintaan. Coba lagi nanti.' } }));
// Batas ketat untuk login/daftar: 40 / 15 menit per IP
app.use(['/api/auth/login', '/api/auth/register', '/api/admin/login'],
  rateLimit({ windowMs: 15 * 60 * 1000, limit: 40, standardHeaders: true, legacyHeaders: false, message: { message: 'Terlalu banyak percobaan. Coba lagi nanti.' } }));

app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d', index: false }));
app.use('/api', routes);

// Kalau frontend sudah di-build (npm run build di folder utama), sajikan juga dari sini
const dist = path.join(__dirname, '..', 'dist');
if (fs.existsSync(dist)) app.use(express.static(dist));

app.use(notFound);
app.use(errorHandler);

if (require.main === module) {
  pool.query('SELECT 1').then(() => {
    app.listen(PORT, () => console.log(`Safe Your Food API berjalan di http://localhost:${PORT}/api  (cek: /api/health)`));
  }).catch(e => { console.error('Gagal terhubung ke database:', e.message); process.exit(1); });
}
module.exports = app;
