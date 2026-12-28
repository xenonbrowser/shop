import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import { createServer } from 'node:http';
import preview from '../api/preview.ts';
import { it, expect, vi } from 'vitest';
import { samples } from '../scripts/demo.ts';
import { results } from '../src/filters.ts';
import { previewPage } from '../src/preview.ts';

it('sorts only available options by the requested size price across product types', () => {
  const query = new URLSearchParams('type=hoodies&type=zip-hoodies&size=M&sort=high');
  const result = results(samples, query, true);
  expect(result.rows.map((p) => [p.name, p.price])).toEqual([
    ['Sample Mist Zip', '$41.00'],
    ['Sample Mist Pullover', '$33.00'],
    ['Sample Ink Pullover', '$32.00'],
  ]);
  const fragment = previewPage(samples, new URLSearchParams(query.toString() + '&fragment=catalog'));
  expect(fragment).toContain('type=hoodies&amp;type=zip-hoodies&amp;sort=high&amp;size=M&amp;view=sample-mist-zip');
  expect(fragment).not.toContain('<template');
});
it('opens a photo link with the matching angle and a return path to the filtered catalog', () => {
  const html = previewPage(samples, new URLSearchParams('view=sample-ink-zip&photo=2&collection=racing-54'));
  const main = html.split('</main>')[0];
  expect(main).toContain('<title>Sample Ink Zip · Xenon Shop</title>');
  expect(main).toContain('href="/?collection=racing-54#catalog"');
  expect(main).toContain('class="angle" aria-live="polite">Back');
  expect(main).toContain('aria-label="M unavailable" disabled');
  expect(html).toContain('data-product="sample-mist-zip"');
  expect(html).not.toContain('/cart');
});

vi.mock('node:fs/promises', () => ({ readFile: vi.fn() }));

it.each(['preview', 'production', 'development', undefined])('isolates the review endpoint in %s', async (env) => {
  vi.stubEnv('VERCEL_ENV', env);
  vi.mocked(readFile).mockImplementation(async (path) => {
    if (path !== 'dist/review.json') throw Error('Unexpected catalog path');
    return JSON.stringify([{ ...samples[2], name: 'Review Zip' }]);
  });
  const server = createServer(preview);
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const address = server.address();
    if (!address || typeof address === 'string') throw Error('Missing local preview endpoint');
    const response = await fetch(
      'http://127.0.0.1:' + address.port + '/api/preview?view=sample-ink-zip&photo=2&demo=true',
      { headers: { Connection: 'close' } },
    );
    const html = await response.text();
    if (env === 'preview') {
      expect(response.status).toBe(200);
      expect(html).toContain('<title>Review Zip · Xenon Shop</title>');
      expect(html).not.toContain('Sample Ink Zip');
      expect(response.headers.get('cache-control')).toContain('no-store');
    } else {
      expect(response.status).toBe(404);
      expect(html).toBe('');
    }
  } finally {
    vi.unstubAllEnvs();
    await server[Symbol.asyncDispose]();
  }
});

it('shows a preview-only collection and opens its matching accessory filter', () => {
  const sample = {
    ...samples[0],
    slug: 'orbit-sample',
    name: 'Sample Carry',
    collection: 'parallax',
    type: 'totes' as const,
    concept: true,
    href: '/?view=orbit-sample',
  };
  const query = new URLSearchParams('collection=parallax&type=totes');
  const html = previewPage([...samples, sample], query).split('</main>')[0];
  expect(html).toContain('<h2>Parallax</h2>');
  expect(html).toContain('href="/?collection=parallax&amp;type=totes&amp;view=orbit-sample"');
  expect(html).toContain('Remove Totes');
  expect(html).toContain('1 item');
  expect(html).not.toContain('Sample Ink Pullover');
});
