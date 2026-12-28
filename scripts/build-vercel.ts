import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

// Vercel's Git integration requires a static output directory for all environments.
const out = 'dist/site';
await rm(out, { recursive: true, force: true });
await cp('public', out, { recursive: true });
if (process.env.VERCEL_ENV === 'preview') {
  const { buildClient } = await import('./client.ts');
  const { illustrations } = await import('./sample-art.ts');
  await import('./demo.ts');
  await buildClient();
  await cp('dist/client', out + '/client', { recursive: true });
  await mkdir(out + '/samples', { recursive: true });
  await Promise.all([...illustrations].map(([path, svg]) => writeFile(out + path, svg)));
}
