import { cp, rm, writeFile } from 'node:fs/promises';

// Vercel's Git integration requires a static output directory for all environments.
const out = 'dist/site';
await rm('dist/review.json', { force: true });
await rm(out, { recursive: true, force: true });
await cp('public', out, { recursive: true });
if (process.env.VERCEL_ENV === 'preview') {
  const { buildClient } = await import('./client.ts');
  const { buildReview } = await import('./review.ts');
  const catalog = await buildReview(process.env.SHOP_PREVIEW_CATALOG, out);
  await writeFile('dist/review.json', JSON.stringify(catalog));
  await buildClient();
  await cp('dist/client', out + '/client', { recursive: true });
}
