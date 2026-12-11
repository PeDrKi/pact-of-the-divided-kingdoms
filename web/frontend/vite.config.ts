// Vite: frontend nằm trong thư mục này, build ra frontend/dist.
// Khi chạy `npm run dev`, mọi yêu cầu /api và /ws được chuyển sang backend ở PDK_BACKEND (mặc định cổng 8787),
// dù backend đó là máy chủ Node hay `wrangler dev`.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const backend = process.env.PDK_BACKEND ?? 'http://localhost:8787';

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: './',                         // đường dẫn tương đối: đặt trang ở thư mục con hay tên miền nào cũng chạy
  build: { outDir: 'dist', emptyOutDir: true, target: 'es2022' },
  server: {
    proxy: {
      '/api': backend,
      '/ws': { target: backend.replace(/^http/, 'ws'), ws: true },
    },
  },
});
