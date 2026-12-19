# Versalo landing page

A one-page landing page for Versalo, a (fictional) app that translates Shopify stores into 30 languages in one click. Built with Astro 7 as a static site: system fonts, inline CSS, one small inline script, no third-party requests.

## Run it

```sh
npm install
npm run dev
```

The site is served at the domain root (`/`), the same as on Vercel.

## Test it

```sh
npm test                                  # builds, serves dist/ on port 4321, runs Playwright
TARGET_URL=https://conveythis-task.vercel.app/ npm test   # test the live site instead
npm run lighthouse                        # mobile Lighthouse, median of 3 runs
```

`npm run lighthouse` expects the built site to be served: run `npm run build`, then `npm run preview` (or `node scripts/serve.mjs`) in another terminal.

To regenerate the social image (`public/og.png`, 1200x630): `node scripts/og-image.mjs`.

## Deploy

Hosted on Vercel through its Git integration. Vercel detects Astro, runs `npm run build` and serves `dist/`. Every push to `main` deploys to production, and pull requests get preview URLs.

At build time `astro.config.mjs` reads Vercel's `VERCEL_PROJECT_PRODUCTION_URL`, so the canonical link and `og:image` always use the production address.

`.github/workflows/test.yml` runs the Playwright tests on every push and pull request.
