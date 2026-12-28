import { put } from '@vercel/blob';
import { mkdir, mkdtempDisposable, readFile, readdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { manifest, maxCatalogBytes, readCatalog } from '../src/store.ts';
import { buildReview, parseItems } from './review.ts';

const file = '.preview/catalog.json';
async function run() {
  const mode = process.argv[2];
  if (mode !== 'pull' && mode !== 'push') throw Error('Use catalog pull or catalog push');
  const current = await readCatalog();
  if (mode === 'pull') {
    if (!current) throw Error('No catalog');
    await mkdir('.preview', { recursive: true, mode: 0o700 });
    await writeFile(file, JSON.stringify({ etag: current.etag, items: current.items }, null, 2), {
      mode: 0o600,
      flag: 'wx',
    });
    return;
  }
  const input = JSON.parse(await readFile(file, 'utf8'));
  if (input.etag !== current?.etag) throw Error('Stale catalog');
  const items = parseItems(input.items);
  await using dir = await mkdtempDisposable(join(tmpdir(), 'shop-'));
  const products = await buildReview(items, dir.path, current?.products);
  const json = JSON.stringify({ items, products });
  if (Buffer.byteLength(json) > maxCatalogBytes) throw Error('Invalid review catalog size');
  const payload = gzipSync(json);
  for (const folder of ['photos', 'small']) {
    const paths = (await readdir(join(dir.path, folder))).map((name) => folder + '/' + name);
    for (let i = 0; i < paths.length; i += 8) {
      await Promise.all(
        paths.slice(i, i + 8).map(async (path) =>
          put(path, await readFile(join(dir.path, path)), {
            access: 'private',
            contentType: 'image/webp',
            allowOverwrite: true,
            addRandomSuffix: false,
          }),
        ),
      );
    }
  }
  // Switch readers only after every referenced photo is available.
  const result = await put(manifest, payload, {
    access: 'private',
    contentType: 'application/gzip',
    addRandomSuffix: false,
    allowOverwrite: !!current,
    ifMatch: current?.etag,
  });
  await writeFile(file, JSON.stringify({ etag: result.etag, items }, null, 2), { mode: 0o600 });
  console.log('Published %d listings and %d variants.', items.length, products.length);
}
run().catch((error) => {
  console.error(
    'Catalog operation failed.',
    error.name,
    error.code ?? '',
    error.message?.startsWith('Invalid review') || error.message === 'Stale catalog'
      ? error.message
      : 'Check the private input, store access and current revision.',
  );
  process.exitCode = 1;
});
