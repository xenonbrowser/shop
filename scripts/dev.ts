import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import shop from '../api/shop.ts';
const media: Record<string, string> = { '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.css': 'text/css' };
createServer(async (req, res) => {
  const path = new URL(req.url ?? '/', 'http://localhost').pathname;
  if (path === '/') return shop(req, res);
  const type = media[extname(path)];
  if (type && (path === '/shop.css' || path.startsWith('/vendor/xenon-design/'))) {
    const file = await readFile('public' + path).catch(() => null);
    if (file) {
      res.writeHead(200, { 'Content-Type': type });
      res.end(file);
      return;
    }
  }
  res.writeHead(404);
  res.end();
}).listen(4173, '127.0.0.1');
