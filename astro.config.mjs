import { defineConfig } from 'astro/config';
export default defineConfig({
  site: process.env.SITE_URL || 'https://fundedandhiring.pages.dev',
  trailingSlash: 'never',
  build: { format: 'file' },
});
