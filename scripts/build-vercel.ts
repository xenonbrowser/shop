import { cp, rm } from 'node:fs/promises';

// Vercel's Git integration requires a static output directory for all environments.
const out = 'dist/site';
await rm(out, { recursive: true, force: true });
await cp('public', out, { recursive: true });
if (process.env.VERCEL_ENV === 'preview') {
  const { buildClient } = await import('./client.ts');
  await buildClient();
  await cp('dist/client', out + '/client', { recursive: true });
} else {
  await cp('src/client/hero.js', out + '/hero.js');
}
