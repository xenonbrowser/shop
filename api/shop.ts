import type { IncomingMessage, ServerResponse } from 'node:http';
import { catalog } from '../src/catalog.ts';
import { page } from '../src/page.ts';

export default async function shop(req: IncomingMessage, res: ServerResponse) {
  const items = process.env.SHOP_OPEN === 'true' ? await catalog().catch(() => null) : [];
  res.writeHead(items === null ? 503 : 200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(page(items, new URLSearchParams(req.url?.split('?')[1])));
}
