import { defineConfig } from 'vite';

// base: './' 讓 build 出來的 dist 可以直接放到 GitHub Pages 子路徑
export default defineConfig({
  base: './',
  server: { open: true },
  build: { outDir: 'docs', chunkSizeWarningLimit: 2000 }
});
