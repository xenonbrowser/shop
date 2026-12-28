import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { buildClient } from './client.ts';
import { illustrations } from './sample-art.ts';
import './demo.ts';

const out = 'dist/preview';
await buildClient();
await rm(out, { recursive: true, force: true });
await cp('public', out, { recursive: true });
await cp('dist/client', out + '/client', { recursive: true });
await mkdir(out + '/samples', { recursive: true });
await Promise.all([...illustrations].map(([path, svg]) => writeFile(out + path, svg)));
