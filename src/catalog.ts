import { z } from 'zod';

// Fourthwall's public JSON feeds are the only production source. The shop owns all purchase decisions.
export const merchant = 'https://checkout.xenonbrowser.com';
export const collections = [
  { slug: 'racing-54', name: 'Racing 54', intro: 'Xenon’s atomic number, worn on the sleeve.' },
  { slug: 'essentials', name: 'Essentials' },
  { slug: 'signature', name: 'Signature' },
  { slug: 'workspace', name: 'Workspace' },
];

// Review-only collections must never cause another public feed request.
export const previewCollections = [
  { slug: 'parallax', name: 'Parallax', intro: 'The Xenon mark in orbit.' },
  ...collections,
];

export type Product = {
  name: string;
  href: string;
  image: string;
  price: string;
  collection: string;
};

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const priceLabel = (cents: number) => usd.format(cents / 100);

const feed = z.object({
  handle: z.string(),
  current_page: z.union([z.int().positive(), z.string().regex(/^\d+$/).transform(Number)]),
  products: z.array(z.unknown()),
});
const variant = z.object({ price: z.object({ cents: z.int().nonnegative(), currency_iso: z.literal('USD') }) });
const listing = z.object({
  title: z.string().trim().min(1),
  available: z.literal(true),
  url: z.string().regex(/^\/products\/[a-z0-9_-]+$/i),
  image: z
    .url({ protocol: /^https$/, hostname: /^(imgproxy\.fourthwall\.dev|cdn\.fourthwall\.com)$/ })
    .refine((value) => {
      const url = URL.parse(value);
      return url !== null && !url.username && !url.password && !url.port;
    }),
  variants: z.array(variant.optional().catch(undefined)).catch([]),
});
function product(input: unknown, group: (typeof collections)[number]): Product | undefined {
  const parsed = listing.safeParse(input);
  if (!parsed.success) return;
  const row = parsed.data;
  const prices = new Set(row.variants.flatMap((v) => (v ? [v.price.cents] : [])));
  const price = prices.size ? (prices.size > 1 ? 'From ' : '') + priceLabel(Math.min(...prices)) : '';
  const title = row.title;
  const prefix = group.name + ' · ';
  return {
    name: title.startsWith(prefix) ? title.slice(prefix.length) : title,
    collection: group.slug,
    href: merchant + row.url,
    image: row.image,
    price,
  };
}

export async function catalog(request: typeof fetch = fetch): Promise<Product[]> {
  const groups = await Promise.all(
    collections.map(async (group) => {
      const products = new Map<string, Product>();
      const signal = AbortSignal.timeout(6500);
      for (let page = 1; page <= 20; page++) {
        const path = '/collections/' + group.slug + (page === 1 ? '' : '/' + page) + '.json';
        const response = await request(merchant + path, { signal, redirect: 'manual' });
        if (response.status === 404 || (response.status >= 300 && response.status < 400)) break;
        if (!response.ok) throw new Error('Collection unavailable');
        const result = feed.safeParse(await response.json());
        if (!result.success || result.data.handle !== group.slug || result.data.current_page !== page)
          throw new Error('Unexpected collection feed');
        const data = result.data;
        for (const row of data.products) {
          const item = product(row, group);
          if (item) products.set(item.href, item);
        }
        if (data.products.length < 20) break;
      }
      return [...products.values()];
    }),
  );
  return groups.flat();
}
