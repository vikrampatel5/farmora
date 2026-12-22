/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';
import { localAnalytics } from './server/analytics/dev.ts';
import { categories, farms, recipes, seedProducts } from './src/data/seed.ts';

const SITE = (process.env.VITE_SITE_URL ?? 'https://farmora-neon.vercel.app').replace(/\/$/, '');

/** Emits sitemap.xml from the catalogue so new products are listed automatically. */
function sitemap(): Plugin {
  return {
    name: 'farmora-sitemap',
    apply: 'build',
    generateBundle() {
      const paths = [
        '/',
        '/shop',
        '/collections',
        '/daily-basket',
        '/farms',
        '/harvest',
        '/seasons',
        '/recipes',
        '/support',
        '/policy/shipping',
        '/policy/returns',
        '/policy/privacy',
        '/policy/terms',
        ...categories.map((c) => `/shop/${c.slug}`),
        ...seedProducts.map((p) => `/product/${p.slug}`),
        ...recipes.map((r) => `/recipes/${r.slug}`),
        ...farms.map((f) => `/farms/${f.slug}`),
      ];
      const body = paths.map((p) => `  <url><loc>${SITE}${p}</loc></url>`).join('\n');
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`,
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), sitemap(), localAnalytics()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    target: 'es2022',
    sourcemap: true,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'server/**/*.test.ts'],
    css: false,
    restoreMocks: true,
  },
});
