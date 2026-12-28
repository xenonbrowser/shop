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

it('builds local cover and gallery assets and embeds a thumbnail for the first render', async () => {
  await using output = await mkdtempDisposable(join(tmpdir(), 'review-'));
  const dir = output.path;
  try {
    const source = await sharp({ create: { width: 900, height: 1200, channels: 3, background: 'black' } })
      .webp()
      .toBuffer();
    vi.stubGlobal('fetch', async (url: string) =>
      url === original ? new Response(new Uint8Array(source)) : new Response(null, { status: 404 }),
    );
    const [product] = await buildReview(JSON.stringify([listing]), dir);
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
