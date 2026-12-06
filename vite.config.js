import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths, so the build works on GitHub Pages under /<repo>/ or at any domain root.
  base: './',
  build: {
    outDir: 'dist',
  },
});
