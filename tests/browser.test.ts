import { describe, expect, it } from 'vitest';
import { storefront, swipe } from './browser.test-support.ts';

describe.each(['chromium', 'webkit'] as const)('%s storefront', (engine) => {
  const visit = storefront(engine);

  it('keeps the hosted entry closed even with demo and product parameters', async () => {
    await visit(
      '/?demo=true&view=sample-ink-zip',
      async (page) => {
        expect(await page.getByRole('heading', { level: 1 }).innerText()).toBe('Coming soon');
        const api = page.context().request;
        for (const path of ['/client/browse.js', '/samples/sample-ink-zip-front.svg']) {
          const response = await api.get(path);
          expect(response.status()).toBe(404);
        }
      },
      { closed: true, width: 951, height: 585 },
    );
  });

  it('respects reduced motion and cycles the featured collection together with its links', async () => {
    await visit('/', async (page) => {
      await page.clock.install();
      const heading = page.getByRole('heading', { level: 1 });
      await page.clock.fastForward(8000);
      expect(await heading.textContent()).toBe('Racing 54');
      await page.getByRole('button', { name: 'Play collection rotation' }).click();
      await page.clock.fastForward(8000);
      expect(await heading.textContent()).toBe('Workspace');
      await page.getByRole('button', { name: 'Next collection' }).click();
      await page.clock.fastForward(8000);
      expect(await heading.textContent()).toBe('Racing 54');
      await page.getByRole('button', { name: 'Previous collection' }).click();
      await page.getByRole('link', { name: 'Explore Workspace' }).click();
      await page.locator('.count').filter({ hasText: '1 item' }).waitFor();
      expect(new URL(page.url()).searchParams.get('collection')).toBe('workspace');
    });
  });

  if (engine === 'chromium') {
    it('swipes in both directions and lets vertical drags scroll the page', async () => {
      await visit('/?view=sample-ink-pullover', async (page) => {
        const angle = page.locator('.angle');
        await swipe(page, -135, 0);
        await angle.filter({ hasText: 'Back' }).waitFor();
        await swipe(page, 135, 0);
        await angle.filter({ hasText: 'Front' }).waitFor();
        await swipe(page, 135, 0);
        await angle.filter({ hasText: 'Detail' }).waitFor();
        expect(await page.evaluate(() => scrollY)).toBe(0);
        await swipe(page, 0, -130);
        await page.waitForFunction(() => window.scrollY > 0);
        expect(await angle.innerText()).toBe('Detail');
      });
    });
  }

  it('keeps filters, sort order and scroll position through a product visit', async () => {
    await visit(
      '/',
      async (page) => {
        const form = page.locator('#filters');
        await page.getByRole('button', { name: 'Filter products' }).tap();
        await form.getByLabel('Pullover hoodies').check();
        await form.getByLabel('Zip hoodies').check();
        await form.locator('summary').filter({ hasText: 'Sort by' }).tap();
        await form.getByLabel('Price, high to low').check();
        await form.getByRole('button', { name: 'Show 4 items' }).tap();
        const rows = page.locator('.collection h3');
        await page.locator('.count').filter({ hasText: '4 items' }).waitFor();
        expect(await rows.allTextContents()).toEqual([
          'Sample Ink Zip',
          'Sample Mist Zip',
          'Sample Mist Pullover',
          'Sample Ink Pullover',
        ]);
        const last = rows.last();
        const top = await last.evaluate((el) => {
          el.scrollIntoView({ block: 'center' });
          return window.scrollY;
        });
        expect(top).toBeGreaterThan(0);
        const url = page.url();
        await last.tap();
        await page.locator('.detail').waitFor();
        await page.locator('.detail nav a').nth(1).tap();
        await page.goBack();
        await page.waitForURL(url);
        await last.waitFor();
        expect(page.url()).toBe(url);
        expect(await page.evaluate(() => window.scrollY)).toBeCloseTo(top, 0);
        await page.getByRole('link', { name: 'Remove Zip hoodies' }).tap();
        await page.locator('.count').filter({ hasText: '2 items' }).waitFor();
        expect(new URL(page.url()).searchParams.getAll('type')).toEqual(['hoodies']);
      },
      { width: 594, height: 368 },
    );
  });

  it('reuses a search count for submission and clears empty results', async () => {
    await visit('/', async (page) => {
      const requests: string[] = [];
      page.on('request', (request) => {
        const params = new URL(request.url()).searchParams;
        if (params.get('fragment') === 'catalog') requests.push(params.get('q') ?? '');
      });
      await page.getByRole('button', { name: 'Filter products' }).tap();
      const form = page.locator('#filters');
      await form.getByRole('searchbox').fill('nonexistent');
      await form.getByRole('button', { name: 'Show 0 items' }).tap();
      await page.locator('#catalog .empty a').tap();
      await page.locator('.count').filter({ hasText: '5 items' }).waitFor();
      expect(requests).toEqual(['nonexistent']);
      expect(await page.locator('.collection li').count()).toBe(5);
    });
  });

  it('matches the photo and size when switching cuts without a document reload', async () => {
    await visit(
      '/',
      async (page) => {
        const root = await page.locator('html').elementHandle();
        await page.locator('.stage a').first().tap();
        await page.locator('.options input[value=M]').check();
        await page.getByRole('link', { name: 'Photo 2' }).tap();
        await page.locator('.switcher input[name=cut][value=sample-ink-zip]').tap();
        await page.getByRole('heading', { name: 'Sample Ink Zip' }).waitFor();
        expect(await page.locator('.detail nav [aria-current]').getAttribute('aria-label')).toBe('Photo 3');
        expect(await page.locator('.size-note').innerText()).toBe('M unavailable');
        await page.locator('.options input[value=L]').check();
        expect(await page.locator('.amount').innerText()).toBe('$43.00');
        expect(await root.evaluate((el) => el === document.documentElement)).toBe(true);
      },
      { width: 669, height: 867 },
    );
  });

  it('changes fabric without losing the angle, then restores that color from saved items', async () => {
    await visit('/?view=sample-ink-pullover&photo=1&pick=M', async (page) => {
      const garment = page.getByRole('group', { name: 'Garment color' });
      const sizes = page.getByRole('group', { name: 'Size', exact: true });
      const colorBox = await garment.boundingBox();
      const sizeBox = await sizes.boundingBox();
      if (!colorBox || !sizeBox) throw Error('Color and size choices must be visible');
      const gap = sizeBox.y - (colorBox.y + colorBox.height);
      expect(gap).toBeGreaterThanOrEqual(-1);
      expect(gap).toBeLessThan(32);
      expect(await page.locator('.amount').innerText()).toBe('$32.00');
      const root = await page.locator('html').elementHandle();
      await garment.getByRole('radio', { name: 'Mist' }).tap();
      await page.locator('.size-note').filter({ hasText: 'M unavailable' }).waitFor();
      expect(await page.locator('.options input[value=M]').isDisabled()).toBe(true);
      expect(await page.locator('nav [aria-current] img').getAttribute('data-full')).toContain(
        'sample-mist-pullover-back.svg',
      );
      const closeup = page.getByRole('button', { name: 'Enlarge selected color' });
      expect(await closeup.locator('img').getAttribute('src')).toContain('sample-mist-pullover-back.svg');
      await closeup.tap();
      const viewer = page.getByRole('dialog', { name: 'Product photo' });
      await viewer.waitFor();
      expect(await viewer.locator('img').getAttribute('src')).toContain('sample-mist-pullover-back.svg');
      await viewer.getByRole('button', { name: 'Close photo' }).tap();
      await page.locator('.options input[value=L]').check();
      expect(await page.locator('.amount').innerText()).toBe('$37.00');
      expect(await root.evaluate((el) => el === document.documentElement)).toBe(true);
      await page.locator('main [data-save]').tap();
      await page.reload();
      expect(await garment.getByRole('radio', { name: 'Mist' }).isChecked()).toBe(true);
      await page.locator('#open-saved').tap();
      await page.locator('#saved article a').filter({ hasText: 'Sample Ink Pullover · Mist' }).tap();
      await page.locator('.return').tap();
      await page.locator('.count').filter({ hasText: '5 items' }).waitFor();
      expect(await page.locator('li h3').filter({ hasText: 'Sample Ink Pullover' }).count()).toBe(1);
    });
  });

  it('compares saved back views by size after reload and reopens that view', async () => {
    await visit(
      '/',
      async (page) => {
        await page.getByRole('button', { name: 'Save Sample Ink Pullover', exact: true }).tap();
        await page.getByRole('button', { name: 'Save Sample Ink Zip', exact: true }).tap();
        await page.reload();
        await page.locator('#open-saved').tap();
        const saved = page.getByRole('dialog', { name: 'Saved items' });
        await saved.getByLabel('Back', { exact: true }).check();
        await saved.locator('summary').tap();
        await saved.locator('input[value=M]').check();
        expect(await saved.locator('.amount').allTextContents()).toEqual(['$32.00 · M', 'M unavailable']);
        await saved.getByRole('button', { name: 'Unsave Sample Ink Zip' }).tap();
        await saved.getByRole('link').tap();
        await page.locator('.angle').filter({ hasText: 'Back' }).waitFor();
        expect(await page.locator('.options input:checked').inputValue()).toBe('M');
      },
      { width: 385, height: 571 },
    );
  });

  it('enlarges a single product photo without cycling back to itself', async () => {
    await visit('/?view=sample-mat', async (page) => {
      await page.getByRole('link', { name: 'Enlarge Sample Mat' }).tap();
      const viewer = page.getByRole('dialog', { name: 'Product photo' });
      await viewer.waitFor();
      expect(await viewer.locator('[data-step]:visible').count()).toBe(0);
      await viewer.getByRole('button', { name: 'Zoom photo' }).tap();
      expect(await viewer.locator('.viewport').evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
      await page.keyboard.press('Escape');
      await viewer.waitFor({ state: 'hidden' });
      expect(new URL(page.url()).search).toBe('?view=sample-mat');
    });
  });

  it('moves the enlarged viewer with keys and retains the photo on Escape', async () => {
    await visit(
      '/?view=sample-mist-pullover',
      async (page) => {
        await page.getByRole('button', { name: 'Enlarge photo' }).click();
        const viewer = page.getByRole('dialog', { name: 'Product photo' });
        await viewer.getByRole('button', { name: 'Zoom photo' }).click();
        expect(await viewer.locator('.viewport').evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
        await viewer.getByRole('button', { name: 'Zoom photo' }).click();
        await page.keyboard.press('ArrowRight');
        await viewer.locator('img').evaluate(async (image) => {
          await (image as HTMLImageElement).decode();
        });
        expect(await viewer.locator('img').getAttribute('src')).toContain('sample-mist-pullover-back.svg');
        await page.keyboard.press('Escape');
        await viewer.waitFor({ state: 'hidden' });
        expect(await page.locator('.detail .angle').innerText()).toBe('Back');
      },
      { width: 1280, height: 820 },
    );
  });
});
