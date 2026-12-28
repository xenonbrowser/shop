import { expect, it, vi } from 'vitest';
import { catalog, merchant } from '../src/catalog.ts';
import { page } from '../src/page.ts';

const product = {
  title: 'Essentials · A & B',
  url: '/products/test-tee',
  available: true,
  image: 'https://cdn.fourthwall.com/demo.webp',
  variants: [{ price: { cents: 2400, currency_iso: 'USD' } }, { price: { cents: 2100, currency_iso: 'USD' } }],
};
function feed(rows: unknown[], all: unknown[] = []) {
  return vi.fn<typeof fetch>(async (input, options) => {
    if (options?.redirect !== 'manual') throw Error('Unexpected redirect mode');
    return String(input) === merchant + '/collections/essentials.json'
      ? Response.json({ handle: 'essentials', current_page: 1, products: rows })
      : String(input) === merchant + '/collections/all.json'
        ? Response.json({ handle: 'all', current_page: 1, products: all })
        : new Response(null, { status: 404 });
  });
}
it('hands off a listing and the cart to the hosted shop using the minimum variant price', async () => {
  const html = page(await catalog(feed([product])));
  expect(html).toContain('href="' + merchant + '/products/test-tee"');
  expect(html).toContain('href="' + merchant + '/cart"');
  expect(html).toContain('From $21.00');
  expect(html).toContain('A &amp; B');
  expect(html).not.toContain('<script');
});
it('keeps a protected merchant closed without following the password redirect', async () => {
  const html = page(await catalog(async () => Response.redirect(merchant + '/password')));
  expect(html).toContain('Coming soon');
  expect(html).not.toContain('/cart');
});
it('drops unavailable and off-site destinations', async () => {
  const good = { ...product, url: '/products/available' };
  expect(
    (
      await catalog(
        feed([
          good,
          { ...product, available: false },
          { ...product, image: 'invalid' },
          { ...product, url: '//other.example/products/demo' },
          { ...product, image: 'https://cdn.fourthwall.com.example.org/demo.webp' },
        ]),
      )
    ).map((p) => p.href),
  ).toEqual([merchant + good.url]);
});
it('preserves a removable escaped search without showing unrelated merchandise', async () => {
  const html = page(await catalog(feed([product])), new URLSearchParams({ q: '"><svg>' }));
  expect(html).toContain('&quot;&gt;&lt;svg&gt;');
  expect(html).toContain('No matching products');
  expect(html).not.toContain('/products/test-tee');
});

it('retains valid USD options when a feed mixes currencies and malformed prices', async () => {
  const variants = [
    null,
    { price: { cents: -1, currency_iso: 'USD' } },
    { price: { cents: 55, currency_iso: 'EUR' } },
    { price: { cents: 1599, currency_iso: 'USD' } },
  ];
  const [listing] = await catalog(feed([{ ...product, variants }]));
  expect(listing.price).toBe('$15.99');
});

it('discovers new public products without duplicating curated rows', async () => {
  const items = await catalog(
    feed(
      [product],
      [
        product,
        { ...product, title: 'Ice Field · Case', url: '/products/case' },
        { ...product, title: 'Bag', url: '/products/bag' },
      ],
    ),
  );
  expect(items.map((item) => item.collection)).toEqual(['essentials', 'ice-field', 'all']);
  const html = page(items, new URLSearchParams('collection=ice-field'));
  expect(html).toContain('<h2>Ice Field</h2>');
  expect(html).toContain('/products/case');
  expect(html).not.toContain('/products/bag');
});
