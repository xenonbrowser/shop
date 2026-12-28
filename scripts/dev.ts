import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import shop from '../api/shop.ts';
import { previewPage } from '../src/preview.ts';
import { illustrations } from './sample-art.ts';
import { samples } from './demo.ts';

const demo = process.argv.includes('--demo');
const port = Number(process.env.PORT ?? 4173);
const media: Record<string, string> = {
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.css': 'text/css',
  '.js': 'text/javascript',
};
createServer(async (req, res) => {
  const { pathname: path, searchParams } = new URL(req.url ?? '/', 'http://localhost');
  if (path === '/') {
    if (!demo) return shop(req, res);
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(previewPage(samples, searchParams));
    return;
  }
  const illustration = demo && illustrations.get(path);
  if (illustration) {
    res.writeHead(200, { 'Content-Type': 'image/svg+xml' });
    res.end(illustration);
    return;
  }
  const client = demo && /^\/client\/[a-z-]+\.(?:js|css)$/.test(path);
  const type = media[extname(path)];
  if (type && (client || path === '/shop.css' || path.startsWith('/vendor/xenon-design/'))) {
    const file = await readFile((client ? 'src' : 'public') + path).catch(() => null);
    if (file) {
      res.writeHead(200, { 'Content-Type': type });
      res.end(file);
      return;
    }
  }
  res.writeHead(404);
  res.end();
}).listen(port, '127.0.0.1', () => console.log(`Shop ${demo ? 'demo' : 'server'} at http://127.0.0.1:${port}`));
