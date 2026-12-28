import { createShopServer } from './server.ts';

const demo = process.argv.includes('--demo');
if (demo) {
  const { buildClient } = await import('./client.ts');
  await buildClient(true);
}
const port = Number(process.env.PORT ?? 4173);
createShopServer(demo).listen(port, '127.0.0.1', () =>
  console.log(`Shop ${demo ? 'demo' : 'server'} at http://127.0.0.1:${port}`),
);
