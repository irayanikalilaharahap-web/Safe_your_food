import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Multi-halaman: semua file .html harus didaftarkan agar ikut saat `npm run build`.
// Saat `npm run dev`, /api dan /uploads diteruskan ke backend (port 3000).
const backend = 'http://localhost:3000';
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': backend, '/uploads': backend } },
  preview: { proxy: { '/api': backend, '/uploads': backend } },
  build: {
    rollupOptions: {
      input: {
        index: 'index.html', bahan: 'bahan.html', resep: 'resep.html',
        simpanan: 'simpanan.html', tips: 'tips.html', masuk: 'masuk.html', admin: 'admin.html'
      }
    }
  }
});
