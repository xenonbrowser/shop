import type { IncomingMessage, ServerResponse } from 'node:http';

// Direct requests to this function must also respect the deployment target.
export default async function preview(req: IncomingMessage, res: ServerResponse) {
  if (process.env.VERCEL_ENV !== 'preview') {
    res.writeHead(404);
    res.end();
    return;
  }
  const { serveDemo } = await import('../scripts/demo.ts');
  serveDemo(new URL(req.url ?? '/', 'http://localhost').searchParams, res);
}
