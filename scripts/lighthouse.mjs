// Runs Lighthouse with its default mobile settings (the same profile PageSpeed
// Insights uses for "Mobile") three times and reports the median scores.
// Fails if median performance is below 90.
//   node scripts/lighthouse.mjs                 -> builds nothing; expects `npm run preview` running
//   TARGET_URL=https://…/ node scripts/lighthouse.mjs
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';

const url = process.env.TARGET_URL ?? `http://localhost:4321${process.env.BASE_PATH ?? '/conveythis-task'}/`;
const RUNS = Number(process.env.RUNS ?? 3);
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

const runs = [];
for (let i = 0; i < RUNS; i++) {
  const chrome = await chromeLauncher.launch({ chromeFlags: ['--headless=new', '--no-sandbox'] });
  try {
    const { lhr } = await lighthouse(url, { port: chrome.port, logLevel: 'error', output: 'json' });
    runs.push(lhr);
  } finally {
    await chrome.kill();
  }
}

const cats = ['performance', 'accessibility', 'best-practices', 'seo'];
const scores = Object.fromEntries(cats.map((c) => [c, median(runs.map((r) => Math.round(r.categories[c].score * 100)))]));
const last = runs.at(-1);
console.log(`Lighthouse (mobile, median of ${RUNS}) for ${url}`);
console.table(scores);
for (const id of ['first-contentful-paint', 'largest-contentful-paint', 'total-blocking-time', 'cumulative-layout-shift', 'speed-index']) {
  console.log(`${id.padEnd(26)} ${last.audits[id].displayValue}`);
}
if (scores.performance < 90) {
  console.error(`FAIL: performance ${scores.performance} < 90`);
  process.exit(1);
}
console.log('PASS: performance >= 90');
