import { collections, priceLabel } from '../src/catalog.ts';
import type { DetailProduct } from '../src/products.ts';

import { samplePhoto } from './sample-art.ts';
function sample(color: string, cut: string, cents: number, unavailable = false): DetailProduct {
  const slug = 'sample-' + color.toLowerCase() + '-' + cut.toLowerCase();
  const [front, back, side] = ['Front', 'Back', 'Detail'].map((angle) => samplePhoto(slug, angle));
  return {
    name: `Sample ${color} ${cut}`,
    slug,
    collection: collections[0].slug,
    href: '/?view=' + slug,
    type: cut === 'Zip' ? 'zip-hoodies' : 'hoodies',
    family: 'sample',
    color,
    cut,
    image: front.full,
    small: front.full,
    photos: cut === 'Zip' ? [front, side, back] : [front, back, side],
    fit: 'Sample regular fit',
    fabric: 'Sample cotton blend',
    cents,
    price: 'From ' + priceLabel(cents),
    options: [
      { size: 'M', key: 'M', stock: !unavailable, cents },
      { size: 'L', key: 'L', stock: true, cents: cents + 200 },
    ],
  };
}
const mat = samplePhoto('sample-mat', 'Front');
const pullover = sample('Ink', 'Pullover', 3200);
pullover.listingSlug = pullover.slug;
pullover.garment = 'Ink';
export const samples: DetailProduct[] = [
  pullover,
  sample('Mist', 'Pullover', 3300),
  sample('Ink', 'Zip', 4100, true),
  sample('Mist', 'Zip', 4100),
  {
    slug: 'sample-mat',
    collection: 'workspace',
    name: 'Sample Mat',
    type: 'desk-mats',
    href: '/?view=sample-mat',
    image: mat.full,
    small: mat.full,
    photos: [mat, samplePhoto('sample-mat', 'Detail')],
    options: [{ key: 'standard', size: 'Standard', cents: 1600, stock: true }],
    cents: 1600,
    price: priceLabel(1600),
    fit: 'Standard',
    fabric: 'Sample fabric surface',
  },
  {
    ...sample('Mist', 'Pullover', 3500, true),
    name: pullover.name,
    slug: 'sample-ink-pullover--mist',
    href: '/?view=sample-ink-pullover--mist',
    listingSlug: pullover.slug,
    color: pullover.color,
    garment: 'Mist',
  },
];
