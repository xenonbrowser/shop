import { gzipSync } from 'node:zlib';
import { get } from '@vercel/blob';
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

vi.mock('@vercel/blob', () => ({ get: vi.fn() }));

it.each(['preview', 'production', 'development', undefined])('isolates the review endpoint in %s', async (env) => {
  vi.stubEnv('VERCEL_ENV', env);
  let name = 'Review Zip';
  const photo = 'photos/01234567890123456789.webp';
  vi.mocked(get)
    .mockReset()
    .mockImplementation(async (path, options) => {
      if (options.access !== 'private') throw Error();
      if (!name) return null;
      const media = path === photo;
      if (!media && (path !== 'review/v1/catalog.json.gz' || options.useCache !== false)) throw Error();
      const bytes = media
        ? Buffer.from('webp')
        : gzipSync(JSON.stringify({ items: [], products: [{ ...samples[2], name }] }));
      const stream = new Response(new Uint8Array(bytes)).body!;
      return {
        statusCode: 200,
        stream,
        headers: new Headers(),
        blob: {
          etag: name,
          contentType: media ? 'image/webp' : 'application/gzip',
          size: bytes.length,
          pathname: path,
          url: '',
          downloadUrl: '',
          uploadedAt: new Date(),
          contentDisposition: 'inline',
          cacheControl: 'private',
        },
      };
    });
  const server = createServer(preview);
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const address = server.address();
    if (!address || typeof address === 'string') throw Error('Missing local preview endpoint');
    const request = (query: string) =>
      fetch('http://127.0.0.1:' + address.port + '/api/preview?' + query, { headers: { Connection: 'close' } });
    const route = 'view=sample-ink-zip&photo=2&demo=true';
    const response = await request(route);
    const image = await request('asset=' + photo);
    const html = await response.text();
    if (env === 'preview') {
      expect(response.status).toBe(200);
      expect(html).toContain('<title>Review Zip · Xenon Shop</title>');
      expect(html).not.toContain('Sample Ink Zip');
      expect(response.headers.get('cache-control')).toContain('no-store');
      expect(await image.text()).toBe('webp');
      expect(image.headers.get('cache-control')).toContain('private');
      expect((await request('asset=review/v1/catalog.json.gz')).status).toBe(404);
      name = 'Changed Zip';
      expect(await (await request(route)).text()).toContain('<title>Changed Zip · Xenon Shop</title>');
      name = '';
      expect((await request(route)).status).toBe(503);
    } else {
      expect(response.status).toBe(404);
      expect(html).toBe('');
      expect(image.status).toBe(404);
      expect(get).not.toHaveBeenCalled();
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
    collection: 'new-line',
    collectionName: 'Ink & Paper',
    section: 'Desk <gear>',
    type: 'pen-cases',
    concept: true,
    href: '/?view=orbit-sample',
  };
  const query = new URLSearchParams('collection=new-line&type=pen-cases');
  const html = previewPage([...samples, sample], query).split('</main>')[0];
  expect(html).toContain('<h2>Ink &amp; Paper</h2>');
  expect(html).toContain('<legend>Desk &lt;gear&gt;</legend>');
  expect(html).toContain('href="/?collection=new-line&amp;type=pen-cases&amp;view=orbit-sample"');
  expect(html).toContain('Remove Pen Cases');
  expect(html).toContain('1 item');
  expect(html).not.toContain('Sample Ink Pullover');
});
