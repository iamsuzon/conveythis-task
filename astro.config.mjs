// @ts-check
import { defineConfig } from 'astro/config';

// Vercel serves the site at the domain root. At build time Vercel sets
// VERCEL_PROJECT_PRODUCTION_URL (e.g. conveythis-task.vercel.app, no protocol),
// even on preview builds, so the canonical link and og:image always point at
// the production address.
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export default defineConfig({
  site: process.env.SITE_URL ?? (vercelHost ? `https://${vercelHost}` : 'https://conveythis-task.vercel.app'),
  base: process.env.BASE_PATH ?? '/',
  trailingSlash: 'always',
  build: { inlineStylesheets: 'always' },
});
