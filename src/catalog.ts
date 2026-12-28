// Fourthwall's public JSON feeds are the only production source. The shop owns all purchase decisions.
export const merchant = 'https://checkout.xenonbrowser.com';
export const collections = [
  { slug: 'racing-54', name: 'Racing 54' },
  { slug: 'essentials', name: 'Essentials' },
  { slug: 'signature', name: 'Signature' },
  { slug: 'workspace', name: 'Workspace' },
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

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function product(row: unknown, group: (typeof collections)[number]): Product | undefined {
  if (!record(row) || row.available !== true || typeof row.title !== 'string' || !row.title.trim()) return;
  if (typeof row.url !== 'string' || !/^\/products\/[a-z0-9_-]+$/i.test(row.url)) return;
  if (typeof row.image !== 'string' || !/^https:\/\/(imgproxy\.fourthwall\.dev|cdn\.fourthwall\.com)\//.test(row.image))
    return;
  const prices = new Set<number>();
  if (Array.isArray(row.variants)) {
    for (const variant of row.variants) {
      if (!record(variant) || !record(variant.price)) continue;
      const { cents, currency_iso } = variant.price;
      if (currency_iso === 'USD' && typeof cents === 'number' && Number.isSafeInteger(cents) && cents >= 0)
        prices.add(cents);
    }
  }
  let price = '';
  if (prices.size) {
    price = (prices.size > 1 ? 'From ' : '') + priceLabel(Math.min(...prices));
  }
  const title = row.title.trim();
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
        const data: unknown = await response.json();
        if (
          !record(data) ||
          data.handle !== group.slug ||
          !Array.isArray(data.products) ||
          Number(data.current_page) !== page
        )
          throw new Error('Unexpected collection feed');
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
