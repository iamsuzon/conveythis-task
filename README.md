# Versalo landing page

A one-page landing page for Versalo, a (fictional) app that translates Shopify stores into 30 languages in one click. Built with Astro 7 as a static site: system fonts, inline CSS, one small inline script, no third-party requests.

## Run it

```sh
npm install
npm run dev
```

The dev server serves the page under the base path `/conveythis-task/`.

## Test it

```sh
npm test                                  # builds, serves dist/ on port 4321, runs Playwright
TARGET_URL=https://iamsuzon.github.io/conveythis-task/ npm test   # test the live site instead
npm run lighthouse                        # mobile Lighthouse, median of 3 runs
```

`npm run lighthouse` expects the built site to be served: run `npm run build`, then `npm run preview` (or `node scripts/serve.mjs`) in another terminal.

To regenerate the social image (`public/og.png`, 1200x630): `node scripts/og-image.mjs`.

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`: it installs dependencies, runs the Playwright tests, builds the site with the real GitHub Pages address (`SITE_URL`, `BASE_PATH`) and publishes `dist/` to GitHub Pages. Enable Pages with "GitHub Actions" as the source in the repository settings.
