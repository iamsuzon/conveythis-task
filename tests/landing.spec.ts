import { test, expect, type Page, type Locator } from '@playwright/test';

/**
 * Acceptance tests for the Versalo landing page.
 * One test per requirement in the brief, plus a few guard rails
 * (no console errors, no third-party requests, small page weight)
 * that keep the mobile PageSpeed score high.
 *
 * Run locally:  npm test                (builds + previews the site)
 * Run on live:  TARGET_URL=https://…/ npm test
 */

const HEADLINE = 'Sell in 30 languages by Friday';
const LEAD_EVENT = { event: 'generate_lead', plan: 'starter' };
const EXACT_PUSH_SOURCE = 'window.dataLayer.push({event: "generate_lead", plan: "starter"})';

// ---------- helpers ----------

function signupForm(page: Page): Locator {
  return page.locator('form', { has: page.locator('input[name="email"]') });
}

function nameField(page: Page): Locator {
  return signupForm(page).locator('input[name="name"]');
}

function emailField(page: Page): Locator {
  return signupForm(page).locator('input[name="email"]');
}

function submitButton(page: Page): Locator {
  return signupForm(page).locator('button[type="submit"], input[type="submit"]');
}

/** Records every dataLayer.push call made after this point. */
async function spyOnDataLayer(page: Page) {
  await page.evaluate(() => {
    const w = window as any;
    w.__pushes = [];
    const dl = (w.dataLayer = w.dataLayer || []);
    const original = dl.push.bind(dl);
    dl.push = (...args: unknown[]) => {
      w.__pushes.push(JSON.parse(JSON.stringify(args)));
      return original(...args);
    };
  });
}

async function leadPushes(page: Page): Promise<unknown[][]> {
  return page.evaluate(() =>
    ((window as any).__pushes as unknown[][]).filter(
      (args) => (args[0] as any)?.event === 'generate_lead',
    ),
  );
}

async function leadEntriesInDataLayer(page: Page): Promise<unknown[]> {
  return page.evaluate(() =>
    ((window as any).dataLayer || []).filter((e: any) => e && e.event === 'generate_lead'),
  );
}

/** The error element linked to a field via aria-describedby. */
async function errorFor(field: Locator): Promise<Locator> {
  const ids = (await field.getAttribute('aria-describedby')) ?? '';
  expect(ids.trim(), 'field must reference its error via aria-describedby').not.toBe('');
  const page = field.page();
  // Pick the referenced element that carries error text (ignore hint text ids).
  const selector = ids
    .trim()
    .split(/\s+/)
    .map((id) => `[id="${id}"]`)
    .join(', ');
  return page.locator(selector).filter({ hasText: /\S/ }).first();
}

/** Asserts an error is visible, linked to the field, and placed right next to it. */
async function expectErrorNextTo(field: Locator) {
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  const error = await errorFor(field);
  await expect(error).toBeVisible();
  await expect(error).not.toHaveText(/^\s*$/);

  const f = await field.boundingBox();
  const e = await error.boundingBox();
  expect(f && e, 'field and error must both be rendered').toBeTruthy();
  // Gap between the two boxes, horizontally and vertically (0 if they overlap).
  const gapX = Math.max(0, e!.x - (f!.x + f!.width), f!.x - (e!.x + e!.width));
  const gapY = Math.max(0, e!.y - (f!.y + f!.height), f!.y - (e!.y + e!.height));
  expect(Math.hypot(gapX, gapY), 'error must sit right next to its field').toBeLessThanOrEqual(48);
}

async function expectNoVisibleErrorOn(field: Locator) {
  await expect(field).not.toHaveAttribute('aria-invalid', 'true');
  const ids = ((await field.getAttribute('aria-describedby')) ?? '').trim();
  if (!ids) return;
  for (const id of ids.split(/\s+/)) {
    const el = field.page().locator(`[id="${id}"]`);
    if ((await el.count()) && (await el.isVisible())) {
      // A visible described-by element is only allowed if it is a neutral hint, not an error.
      await expect(el).not.toHaveAttribute('role', 'alert');
      await expect(el).not.toHaveClass(/error/i);
    }
  }
}

async function successMessage(page: Page): Promise<Locator> {
  return page.locator('[role="status"]').filter({ hasText: /\S/ }).first();
}

async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(() => {
    const doc = document.documentElement;
    return Math.max(doc.scrollWidth, document.body.scrollWidth) - doc.clientWidth;
  });
}

// ---------- content ----------

test.describe('content', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('./');
  });

  test('headline is exactly "Sell in 30 languages by Friday"', async ({ page }) => {
    const h1 = page.locator('h1');
    await expect(h1).toHaveCount(1);
    expect((await h1.innerText()).trim()).toBe(HEADLINE);
  });

  test('has exactly three benefit blocks with their own copy', async ({ page }) => {
    const blocks = page.locator('#benefits article');
    await expect(blocks).toHaveCount(3);
    for (let i = 0; i < 3; i++) {
      const block = blocks.nth(i);
      await expect(block).toBeVisible();
      expect((await block.locator('h3').innerText()).trim().length).toBeGreaterThan(3);
      expect((await block.locator('p').first().innerText()).trim().length).toBeGreaterThanOrEqual(20);
    }
  });

  test('pricing card shows Starter at $19/month', async ({ page }) => {
    const card = page.locator('#pricing');
    await expect(card).toBeVisible();
    await expect(card).toContainText('Starter');
    const text = (await card.innerText()).replace(/\s+/g, ' ');
    expect(text).toContain('$19/month');
  });

  test('signup form has labelled name and email fields', async ({ page }) => {
    await expect(nameField(page)).toBeVisible();
    await expect(emailField(page)).toBeVisible();
    await expect(emailField(page)).toHaveAttribute('type', 'email');
    await expect(nameField(page)).toHaveAccessibleName(/name/i);
    await expect(emailField(page)).toHaveAccessibleName(/email/i);
    await expect(submitButton(page)).toBeVisible();
  });
});

// ---------- form behaviour ----------

test.describe('signup form', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('./');
    await spyOnDataLayer(page);
  });

  test('empty submit shows an error next to each field and no success', async ({ page }) => {
    await submitButton(page).click();
    await expectErrorNextTo(nameField(page));
    await expectErrorNextTo(emailField(page));
    await expect(page.locator('[role="status"]').filter({ hasText: /\S/ })).toHaveCount(0);
    expect(await leadPushes(page)).toHaveLength(0);
  });

  test('a name of only spaces counts as empty', async ({ page }) => {
    await nameField(page).fill('    ');
    await emailField(page).fill('ada@example.com');
    await submitButton(page).click();
    await expectErrorNextTo(nameField(page));
    await expectNoVisibleErrorOn(emailField(page));
    expect(await leadPushes(page)).toHaveLength(0);
  });

  for (const bad of ['plainaddress', 'ada@', 'ada@example', '@example.com', 'ada lovelace@example.com']) {
    test(`invalid email "${bad}" shows an email error only`, async ({ page }) => {
      await nameField(page).fill('Ada');
      await emailField(page).fill(bad);
      await submitButton(page).click();
      await expectErrorNextTo(emailField(page));
      await expectNoVisibleErrorOn(nameField(page));
      await expect(page.locator('[role="status"]').filter({ hasText: /\S/ })).toHaveCount(0);
      expect(await leadPushes(page)).toHaveLength(0);
    });
  }

  test('valid signup shows success without reloading and pushes generate_lead exactly once', async ({ page }) => {
    let navigations = 0;
    page.on('framenavigated', (frame) => {
      if (frame === page.mainFrame()) navigations++;
    });
    await page.evaluate(() => ((window as any).__sameDocument = true));

    await nameField(page).fill('Ada Lovelace');
    await emailField(page).fill('ada@example.com');
    await submitButton(page).click();

    await expect(await successMessage(page)).toBeVisible();
    expect(navigations, 'page must not navigate').toBe(0);
    expect(await page.evaluate(() => (window as any).__sameDocument)).toBe(true);

    // Exactly one call, with exactly this one argument and no extra keys.
    expect(await leadPushes(page)).toEqual([[LEAD_EVENT]]);
    expect(await leadEntriesInDataLayer(page)).toEqual([LEAD_EVENT]);
  });

  test('errors clear once the form is corrected', async ({ page }) => {
    await submitButton(page).click();
    await expectErrorNextTo(nameField(page));

    await nameField(page).fill('Ada');
    await emailField(page).fill('ada@example.com');
    await submitButton(page).click();

    await expect(await successMessage(page)).toBeVisible();
    await expectNoVisibleErrorOn(nameField(page));
    await expectNoVisibleErrorOn(emailField(page));
    expect(await leadPushes(page)).toEqual([[LEAD_EVENT]]);
  });

  test('a second click after success does not send a second lead', async ({ page }) => {
    await nameField(page).fill('Ada');
    await emailField(page).fill('ada@example.com');
    await submitButton(page).click();
    await expect(await successMessage(page)).toBeVisible();

    const button = submitButton(page);
    if ((await button.count()) && (await button.isVisible()) && (await button.isEnabled())) {
      await button.click();
    }
    expect(await leadPushes(page)).toHaveLength(1);
  });

  test('the exact dataLayer.push call from the brief is in the page source', async ({ page }) => {
    const res = await page.request.get(page.url());
    expect(res.ok()).toBe(true);
    expect(await res.text()).toContain(EXACT_PUSH_SOURCE);
  });
});

// ---------- SEO / sharing ----------

test.describe('meta tags', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('./');
  });

  test('title, description, Open Graph tags and canonical are present', async ({ page }) => {
    const title = await page.title();
    expect(title.length).toBeGreaterThanOrEqual(10);
    expect(title.length).toBeLessThanOrEqual(70);

    const meta = (sel: string) => page.locator(sel).getAttribute('content');
    const description = await meta('meta[name="description"]');
    expect(description?.length ?? 0).toBeGreaterThanOrEqual(50);
    expect(description?.length ?? 0).toBeLessThanOrEqual(170);

    expect((await meta('meta[property="og:title"]'))?.trim()).toBeTruthy();
    expect((await meta('meta[property="og:description"]'))?.trim()).toBeTruthy();
    expect(await meta('meta[property="og:image"]')).toMatch(/^https:\/\/\S+$/);

    await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
    expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toMatch(/^https:\/\/\S+$/);

    expect(await page.locator('html').getAttribute('lang')).toBeTruthy();
    expect(await meta('meta[name="viewport"]')).toContain('width=device-width');
  });

  test('og:image is a real image of at least 1200x600', async ({ page, baseURL }) => {
    const ogImage = (await page.locator('meta[property="og:image"]').getAttribute('content'))!;
    // When testing locally, fetch the same path from the local server.
    const url = process.env.TARGET_URL ? ogImage : new URL(new URL(ogImage).pathname, baseURL!).href;
    const res = await page.request.get(url);
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toMatch(/^image\/(png|jpeg|webp)/);

    const size = await page.evaluate(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      return { w: img.naturalWidth, h: img.naturalHeight };
    }, url);
    expect(size.w).toBeGreaterThanOrEqual(1200);
    expect(size.h).toBeGreaterThanOrEqual(600);
  });

  test('canonical points at the live address', async ({ page }) => {
    test.skip(!process.env.TARGET_URL, 'only meaningful against the live site');
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toBe(process.env.TARGET_URL);
  });
});

// ---------- mobile layout ----------

test.describe('390 px phone width', () => {
  for (const width of [390, 360]) {
    test(`no sideways scrolling at ${width}px, including error and success states`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('./');
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);

      await submitButton(page).click(); // error state
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);

      await nameField(page).fill('Maximiliana Wolfeschlegelsteinhausen');
      await emailField(page).fill('a.very.long.email.address.for.testing@example-store.com');
      await submitButton(page).click(); // success state
      await expect(await successMessage(page)).toBeVisible();
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    });
  }
});

// ---------- performance guard rails ----------

test.describe('performance guard rails', () => {
  test('no console errors, no third-party requests, small page weight', async ({ page, baseURL }) => {
    const errors: string[] = [];
    const foreign: string[] = [];
    let bytes = 0;
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    const origin = new URL(baseURL!).origin;
    page.on('response', async (res) => {
      if (new URL(res.url()).origin !== origin && !res.url().startsWith('data:')) foreign.push(res.url());
      try {
        bytes += (await res.body()).length;
      } catch {
        /* redirects have no body */
      }
    });

    await page.goto('./', { waitUntil: 'networkidle' });

    expect(errors).toEqual([]);
    expect(foreign).toEqual([]);
    expect(bytes, 'uncompressed page weight').toBeLessThan(150 * 1024);
  });

  test('every image has alt text and explicit dimensions', async ({ page }) => {
    await page.goto('./');
    const imgs = page.locator('img');
    for (let i = 0; i < (await imgs.count()); i++) {
      const img = imgs.nth(i);
      expect(await img.getAttribute('alt')).not.toBeNull();
      expect(await img.getAttribute('width')).toBeTruthy();
      expect(await img.getAttribute('height')).toBeTruthy();
    }
  });
});
