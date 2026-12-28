import { once } from 'node:events';
import { afterAll, beforeAll, expect, vi } from 'vitest';
import { chromium, webkit, type Browser, type Page } from 'playwright-core';
import { buildClient } from '../scripts/client.ts';
import { createShopServer } from '../scripts/server.ts';

beforeAll(() => buildClient());

const engines = { chromium, webkit };
type Engine = keyof typeof engines;
export function storefront(engine: Engine) {
  const demo = createShopServer(true);
  const closed = createShopServer(false);
  let browser: Browser | undefined;
  beforeAll(async () => {
    vi.stubEnv('SHOP_OPEN', undefined);
    await Promise.all(
      [demo, closed].map(async (server) => {
        server.listen(0, '127.0.0.1');
        await once(server, 'listening');
      }),
    );
    browser = await engines[engine].launch();
  });
  afterAll(async () => {
    vi.unstubAllEnvs();
    await Promise.all([browser?.close(), demo[Symbol.asyncDispose](), closed[Symbol.asyncDispose]()]);
  });

  return async function visit(
    path: string,
    run: (page: Page) => Promise<void>,
    options: { closed?: boolean; width?: number; height?: number } = {},
  ) {
    const address = (options.closed ? closed : demo).address();
    if (!browser || !address || typeof address === 'string') throw Error('Storefront fixture is offline');
    const baseURL = 'http://127.0.0.1:' + address.port;
    const viewport = { width: options.width ?? 382, height: options.height ?? 580 };
    const context = await browser.newContext({
      baseURL,
      viewport,
      hasTouch: viewport.width < 1000,
      isMobile: viewport.width < 1000,
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    });
    try {
      context.setDefaultTimeout(8000);
      const errors: string[] = [];
      await context.route('**/*', (route) => {
        const u = new URL(route.request().url());
        if (u.origin === baseURL) return route.continue();
        errors.push('Unexpected network origin ' + u.origin);
        return route.abort();
      });
      const page = await context.newPage();
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('response', (response) => {
        if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
      });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      await run(page);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
      ).toBe(true);
      expect(errors).toEqual([]);
    } finally {
      await context.close();
    }
  };
}

// Chromium's input protocol produces the native pointer capture and scroll cancellation sequence.
export async function swipe(page: Page, dx: number, dy: number) {
  const hero = page.locator('.hero-photo');
  await hero.scrollIntoViewIfNeeded();
  const bounds = await hero.boundingBox();
  if (!bounds) throw Error('Product image is not visible');
  const x = bounds.x + bounds.width / 2,
    y = bounds.y + bounds.height / 2;
  const session = await page.context().newCDPSession(page);
  try {
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= 6; i++) {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: x + (dx * i) / 6, y: y + (dy * i) / 6 }],
      });
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } finally {
    await session.detach();
  }
}
