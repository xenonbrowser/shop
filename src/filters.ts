import { collectionFor, collections, previewCollections, priceLabel } from './catalog.ts';
import { categoryFor, clothingSizes, hasDetails, type Listing } from './products.ts';

export const sortLabels: Record<string, string> = {
  low: 'Price, low to high',
  high: 'Price, high to low',
  name: 'Name, A to Z',
};
const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');

export function results(items: Listing[], query: URLSearchParams, interactive: boolean) {
  const groups = new Map(items.map((item) => [item.collection, collectionFor(item)]));
  const order = (interactive ? previewCollections : collections).map((c) => c.slug);
  const active = [...new Set([...order, ...groups.keys()])].flatMap((key) => groups.get(key) ?? []);
  const categories = Object.fromEntries(items.filter(hasDetails).map((item) => [item.type, categoryFor(item)]));
  const chosen = active.find((c) => c.slug === query.get('collection'));
  const search = query.get('q')?.trim().slice(0, 100) ?? '';
  const types = Object.keys(categories).filter((k) => interactive && query.getAll('type').includes(k));
  const size = clothingSizes.find((k) => interactive && k === query.get('size')) ?? '';
  const sort = Object.keys(sortLabels).find((k) => interactive && k === query.get('sort')) ?? '';
  const params = new URLSearchParams();
  if (chosen) params.set('collection', chosen.slug);
  if (search) params.set('q', search);
  for (const key of types) params.append('type', key);
  if (sort) params.set('sort', sort);
  if (size) params.set('size', size);

  const terms = search.split(/\s+/).map(clean);
  const matches = items.flatMap<Listing>((item) => {
    if (chosen && item.collection !== chosen.slug) return [];
    if (!hasDetails(item)) return item.name.toLowerCase().includes(search.toLowerCase()) ? [item] : [];
    if (types.length && !types.includes(item.type)) return [];
    const group = active.find((c) => c.slug === item.collection);
    const text = clean(
      [item.name, item.garment, item.fit, item.fabric, categories[item.type][1], group?.name, item.type].join(' '),
    );
    if (search && (!terms.some(Boolean) || !terms.every((t) => text.includes(t)))) return [];
    if (!size) return [item];
    const option = item.options.find((o) => o.key === size && o.stock);
    return option ? [{ ...item, cents: option.cents, price: priceLabel(option.cents) }] : [];
  });
  // Pick the first matching garment after size and search constraints have been applied.
  const garmentCounts = new Map<string, number>();
  const rows = matches.filter((item) => {
    if (!hasDetails(item) || !item.listingSlug) return true;
    const count = (garmentCounts.get(item.listingSlug) ?? 0) + 1;
    garmentCounts.set(item.listingSlug, count);
    return count === 1;
  });
  if (sort)
    rows.sort((a, b) =>
      sort === 'name'
        ? a.name.localeCompare(b.name)
        : hasDetails(a) && hasDetails(b)
          ? (a.cents - b.cents) * (sort === 'low' ? 1 : -1)
          : 0,
    );
  return { categories, active, chosen, search, types, size, sort, params, rows, garmentCounts, interactive };
}
export type Results = ReturnType<typeof results>;
