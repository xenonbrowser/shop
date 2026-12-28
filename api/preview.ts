import type { IncomingMessage, ServerResponse } from 'node:http';
import { get } from '@vercel/blob';
import { servePreview } from '../src/preview.ts';
import { readCatalog } from '../src/store.ts';

let cached: Awaited<ReturnType<typeof readCatalog>>;

export default async function preview(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  if (process.env.VERCEL_ENV !== 'preview') {
    res.writeHead(404).end();
    return;
  }
  const query = new URL(req.url ?? '/', 'http://localhost').searchParams;
  try {
    const asset = query.get('asset');
    if (asset !== null) {
      const image = /^(photos|small)\/[a-f0-9]{20}\.webp$/.test(asset)
        ? await get(asset, { access: 'private', abortSignal: AbortSignal.timeout(8000) })
        : null;
      if (image?.statusCode !== 200) {
        res.writeHead(404).end();
        return;
      }
      const data = Buffer.from(await new Response(image.stream).arrayBuffer());
      res
        .writeHead(200, { 'Content-Type': 'image/webp', 'Cache-Control': 'private, max-age=31536000, immutable' })
        .end(data);
      return;
    }
    const catalog = await readCatalog(cached);
    if (!catalog) throw Error();
    cached = catalog;
    servePreview(catalog.products, query, res, catalog.etag);
  } catch {
    res.writeHead(503).end('Review catalog unavailable');
  }
}
