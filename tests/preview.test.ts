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

it.each(['preview', 'production', 'development', undefined])('isolates the demo endpoint in %s', async (env) => {
  vi.stubEnv('VERCEL_ENV', env);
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
      expect(html).toContain('<title>Sample Ink Zip · Xenon Shop</title>');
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
