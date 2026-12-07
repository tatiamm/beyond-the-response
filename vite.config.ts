/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Every build except the publication build ("production" mode) is kept out of search indexes.
 * The owner-review build (`npm run build:review`) and the development server get a noindex tag.
 */
function reviewGuards(mode: string): Plugin {
  return {
    name: 'review-guards',
    transformIndexHtml() {
      if (mode === 'production') return [];
      return [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex, nofollow' }, injectTo: 'head' }];
    },
  };
}

// Static build only: no server code, no environment variables, no external services.
// A relative base lets the build be served from a domain root or from a subdirectory.
//
// Modes "standalone" and "standalone-review" exist only for private single-file previews
// (`npm run build:standalone`): they embed every asset so the result is one HTML file. They are
// never published, and the publication gate only accepts the "production" build in dist/.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), reviewGuards(mode)],
  build: {
    sourcemap: false,
    // The module-preload polyfill would be the bundle's only network code; modern browsers do not need it.
    modulePreload: { polyfill: false },
    // Inline the fonts so the build stays self-contained. Images are never inlined: they ship as
    // separate files, load lazily, and are checked against approved-assets.json by hash.
    assetsInlineLimit: mode.startsWith('standalone') ? () => true : (file: string) => file.endsWith('.woff2'),
    // The optional soundtrack is a separate chunk (about 1.2 MB, an embedded MP3) that loads only
    // when a visitor turns sound on; the standalone preview folds it into its single file.
    chunkSizeWarningLimit: 1300,
    ...(mode.startsWith('standalone') ? { rolldownOptions: { output: { codeSplitting: false } } } : {}),
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
  },
}));
