import { gzipSync } from 'node:zlib';
import { mkdtempDisposable } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { expect, it, vi } from 'vitest';
import { buildReview } from '../scripts/review.ts';

const original = 'https://cdn.fourthwall.com/customizations/test/fixture.webp';
const listing = {
  name: 'Review tee',
  collection: 'essentials',
  slug: 'review-tee',
  type: 'tees',
  fit: 'Relaxed',
  fabric: 'Cotton',
  options: [
    { size: 'S', key: 'S', stock: false, cents: 100 },
    { size: 'M', key: 'M', stock: true, cents: 2300 },
  ],
  photos: [{ angle: 'Front', original }],
};

it.each(['json', 'gzip'])('prepares a garment cover and gallery from a %s review catalog', async (format) => {
  await using output = await mkdtempDisposable(join(tmpdir(), 'review-'));
  const dir = output.path;
  try {
    const source = await sharp({ create: { width: 900, height: 1200, channels: 3, background: 'black' } })
      .webp()
      .toBuffer();
    const render = original.replace('/customizations/', '/offer-renders/renders/');
    const alternate = await sharp({ create: { width: 900, height: 1200, channels: 3, background: 'white' } })
      .webp()
      .toBuffer();
    const responses: Record<string, Buffer> = { [original]: source, [render]: alternate };
    vi.stubGlobal('fetch', async (url: string) =>
      responses[url] ? new Response(new Uint8Array(responses[url])) : new Response(null, { status: 404 }),
    );
    const json = JSON.stringify([
      {
        ...listing,
        garment: 'Ink',
        coverGarment: 'Pearl',
        alternatives: [
          {
            garment: 'Pearl',
            photos: [{ angle: 'Front', original: render }],
            options: [{ key: 'M', size: 'M', stock: true, cents: 2600 }],
          },
        ],
      },
    ]);
    const raw = format === 'json' ? json : 'gzip:' + gzipSync(json).toString('base64');
    const [cover, product] = await buildReview(raw, dir);
    expect(cover.slug).toBe('review-tee--pearl');
    expect(product.slug).toBe('review-tee');
    expect(cover.listingSlug).toBe(product.slug);
    expect(cover.swatch).not.toBe(product.swatch);
    expect(cover.price).toBe('$26.00');
    expect(cover.photos[0].original).toBe(render);
    expect(product.price).toBe('$23.00');
    const photo = product.photos[0];
    expect(photo.original).toBe(original);
    expect(product.image).toBe(photo.full);
    const sizes = await Promise.all(
      [dir + product.small, dir + photo.full, Buffer.from(photo.thumbnail.split(',')[1], 'base64')].map(
        async (path) => (await sharp(path).metadata()).height,
      ),
    );
    expect(sizes).toEqual([576, 1152, 144]);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('fails closed without a snapshot or when a photo points outside Fourthwall', async () => {
  const invalid = { ...listing, photos: [{ angle: 'Front', original: 'https://example.org/fixture.webp' }] };
  await using output = await mkdtempDisposable(join(tmpdir(), 'review-'));
  try {
    vi.stubGlobal('fetch', async () => new Response(null, { status: 404 }));
    await expect(buildReview(undefined, output.path)).rejects.toThrow('Missing SHOP_PREVIEW_CATALOG');
    await expect(buildReview(JSON.stringify([invalid]), output.path)).rejects.toThrow('Invalid SHOP_PREVIEW_CATALOG');
  } finally {
    vi.unstubAllGlobals();
  }
});
