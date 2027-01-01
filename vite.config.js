import { statSync } from 'node:fs';
import { defineConfig } from 'vite';

const size = (name) => statSync(new URL(`./public/models/${name}.bin`, import.meta.url)).size;

export default defineConfig({
  // Relative asset paths, so the build works on GitHub Pages under /<repo>/ or at any domain root.
  base: './',
  // servers that compress on the way do not say how big a file is, and the loading bar has to know
  define: {
    __GLOBE_BYTES__: JSON.stringify([size('battleworld-light'), size('battleworld-full')]),
    // where the heavy files of this version are on GitHub (src/lib/heavy.js). Only Vercel sets it
    __COMMIT__: JSON.stringify(process.env.VERCEL_GIT_COMMIT_SHA ?? ''),
  },
  worker: { format: 'es' },
  build: {
    outDir: 'dist',
    // three.js is lazy-loaded with the timeline section, so a large separate chunk is expected
    chunkSizeWarningLimit: 700,
  },
});
