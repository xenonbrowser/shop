import type { IncomingMessage, ServerResponse } from 'node:http';

import { readFile } from 'node:fs/promises';
import { servePreview } from '../src/preview.ts';
import type { DetailProduct } from '../src/products.ts';

let catalog: DetailProduct[] | undefined;

// Direct requests to this function must also respect the deployment target.
export default async function preview(req: IncomingMessage, res: ServerResponse) {
  if (process.env.VERCEL_ENV !== 'preview') {
    res.writeHead(404);
    res.end();
    return;
  }
  try {
    catalog ??= JSON.parse(await readFile('dist/review.json', 'utf8')) as DetailProduct[];
  } catch {
    res.writeHead(503, { 'Cache-Control': 'no-store' });
    res.end('Review catalog unavailable');
    return;
  }
  servePreview(catalog, new URL(req.url ?? '/', 'http://localhost').searchParams, res);
}
