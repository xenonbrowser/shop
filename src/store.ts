import { get } from '@vercel/blob';
import { gunzipSync } from 'node:zlib';
import type { DetailProduct } from './products.ts';

export const maxCatalogBytes = 16 * 1024 * 1024;
export const manifest = 'review/v1/catalog.json.gz';

export async function readCatalog(previous?: { etag: string; products: DetailProduct[]; items: unknown[] }) {
  const result = await get(manifest, {
    access: 'private',
    useCache: false,
    ifNoneMatch: previous?.etag,
    abortSignal: AbortSignal.timeout(8000),
  });
  if (!result) return;
  if (result.statusCode === 304) return previous;
  const data = gunzipSync(await new Response(result.stream).arrayBuffer(), { maxOutputLength: maxCatalogBytes });
  const { products, items } = JSON.parse(data.toString('utf8'));
  if (!Array.isArray(products) || !products.length || !Array.isArray(items)) throw Error('Invalid review catalog');
  return { etag: result.blob.etag, products: products as DetailProduct[], items: items as unknown[] };
}
