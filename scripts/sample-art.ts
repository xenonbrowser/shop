// Local drawing fixtures keep all views distinct without downloading a catalog.
import { readFileSync } from 'node:fs';
import type { Photo } from '../src/products.ts';

const tokens = readFileSync('public/vendor/xenon-design/styles/tokens.css', 'utf8');
function brand(name: string) {
  const color = tokens.match(new RegExp('--xn-brand-' + name + ':\\s*([^;]+);'))?.[1];
  if (!color) throw Error('Unknown design token ' + name);
  return color;
}
const ink = brand('indigo-900'),
  mist = brand('haze'),
  trim = brand('glint'),
  light = brand('ice');
export const illustrations = new Map<string, string>();
export function samplePhoto(slug: string, angle: string): Photo {
  const path = '/samples/' + slug + '-' + angle.toLowerCase() + '.svg';
  const back = angle === 'Back';
  const fill = slug.includes('mist') ? mist : ink;
  const line = fill === ink ? trim : ink;
  const shape =
    slug === 'sample-mat'
      ? `<rect x="8" y="48" width="144" height="84" rx="7" fill="${ink}"/><path d="M10 114L150 64" stroke="${trim}" stroke-width="6"/>`
      : `<path d="M51 38Q46 10 80 10T109 38L132 51 155 148 131 154 113 92 115 168H45L47 92 29 154 5 148 28 51Z" fill="${fill}" stroke="${ink}" stroke-width="2"/>
    <path d="M51 38Q80 ${back ? 96 : 60} 109 38M45 154H115M29 55L47 92M131 55L113 92" fill="none" stroke="${line}" stroke-width="2"/>
    <path d="${back ? 'M46 110L114 84' : 'M46 84L114 110'}" stroke="${line}" stroke-width="9"/>
    ${!back && slug.endsWith('zip') ? `<path d="M80 48V167" stroke="${light}" stroke-width="3"/>` : ''}`;
  const view = angle === 'Detail' ? '34 62 88 99' : '0 0 160 180';
  illustrations.set(
    path,
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="900" viewBox="${view}">${shape}</svg>`,
  );
  return { angle, thumbnail: path, full: path, original: path };
}
