import { defineConfig } from 'vite';

// Multi-halaman: semua file .html di root harus didaftarkan agar ikut saat `npm run build`
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        index: 'index.html', bahan: 'bahan.html', resep: 'resep.html',
        simpanan: 'simpanan.html', tips: 'tips.html', masuk: 'masuk.html'
      }
    }
  }
});