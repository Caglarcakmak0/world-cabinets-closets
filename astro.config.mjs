// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://worldcabinetsandclosets.com',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [
    react(),
    // Project pages stay noindex until the client writes a description for each.
    sitemap({ filter: (page) => !page.includes('/projects/') && !page.includes('/404') }),
  ],
});
