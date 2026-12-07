import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths, so the build works on GitHub Pages under /<repo>/ or at any domain root.
  base: './',
  build: {
    outDir: 'dist',
    // three.js is lazy-loaded with the timeline section, so a large separate chunk is expected
    chunkSizeWarningLimit: 700,
  },
});
