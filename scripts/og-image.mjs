// Renders public/og.png (1200x630) from a small HTML template using Playwright's Chromium.
//   node scripts/og-image.mjs
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const out = fileURLToPath(new URL('../public/og.png', import.meta.url));

const chips = ['English', 'Español', 'Français', 'Deutsch', '日本語', 'العربية', 'Português', '한국어', 'Italiano', 'Türkçe', 'Русский', 'हिन्दी'];

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; }
  body { width: 1200px; height: 630px; background: #f5f6fb; color: #0d1330; padding: 72px 80px;
    font-family: "Avenir Next", "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif;
    display: flex; flex-direction: column; justify-content: space-between; }
  .brand { display: flex; align-items: center; gap: 16px; font-size: 40px; font-weight: 800; letter-spacing: -0.02em; }
  h1 { font-size: 92px; line-height: 1.04; font-weight: 800; letter-spacing: -0.04em; max-width: 1040px; }
  .chips { display: flex; flex-wrap: wrap; gap: 12px; }
  .chips span { padding: 8px 20px; border: 3px solid #0d1330; border-radius: 999px; font-size: 26px; font-weight: 600; background: #fff; }
  .chips span:nth-child(3n+2) { background: #2236e0; border-color: #2236e0; color: #fff; }
  .chips span:nth-child(5n+4) { background: #ffd23f; border-color: #ffd23f; }
  .chips span:first-child { background: #0d1330; color: #fff; }
</style></head><body>
  <div class="brand"><svg width="56" height="56" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#2236e0"/><path d="M8 9h4.2l3.8 10.2L19.8 9H24l-6 14h-4z" fill="#fff"/><circle cx="25" cy="8" r="3" fill="#ffd23f"/></svg>Versalo</div>
  <h1>Sell in 30 languages by Friday</h1>
  <div class="chips">${chips.map((c) => `<span>${c}</span>`).join('')}</div>
</body></html>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(html);
  await page.screenshot({ path: out, type: 'png' });
  console.log(`Wrote ${out}`);
} finally {
  await browser.close();
}
