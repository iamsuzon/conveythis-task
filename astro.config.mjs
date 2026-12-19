// @ts-check
import { defineConfig } from 'astro/config';

// GitHub Pages serves the site at https://<owner>.github.io/<repo>/.
// CI passes the real values; the defaults are used for local builds.
export default defineConfig({
  site: process.env.SITE_URL ?? 'https://iamsuzon.github.io',
  base: process.env.BASE_PATH ?? '/conveythis-task',
  trailingSlash: 'always',
  build: { inlineStylesheets: 'always' },
});
