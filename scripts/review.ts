import { createHash } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import sharp from 'sharp';
import { z } from 'zod';
import { previewCollections, priceLabel } from '../src/catalog.ts';
import { categories, type DetailProduct, type Photo } from '../src/products.ts';

const text = z.string().trim().min(1);
const option = z.object({ key: text, size: text, cents: z.int().nonnegative(), stock: z.boolean() });
const photo = z.object({
  angle: text,
  original: z
    .string()
    .regex(
      /^https:\/\/cdn\.fourthwall\.com\/(?:customizations|offer-renders\/renders)\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+\.webp$/,
    ),
});
const variant = z.object({
  garment: text,
  photos: z.tuple([photo], photo),
  options: z.tuple([option], option).refine((options) => options.some((o) => o.stock)),
});
const categoryKeys = Object.keys(categories) as (keyof typeof categories)[];
const item = variant.partial({ garment: true }).extend({
  alternatives: z.array(variant).default([]),
  coverGarment: text.optional(),
  slug: text.regex(/^[a-z0-9-]+$/),
  collection: text.refine((value) => previewCollections.some((group) => group.slug === value)),
  name: text,
  type: z.enum(categoryKeys),
  fit: text,
  fabric: text,
  concept: z.boolean().optional(),
  family: text.optional(),
  color: text.optional(),
  cut: text.optional(),
});

function decode(raw: string | undefined) {
  if (!raw) throw Error('Missing SHOP_PREVIEW_CATALOG. Configure the protected Preview environment.');
  try {
    const json = raw.startsWith('gzip:')
      ? gunzipSync(Buffer.from(raw.slice(5), 'base64'), { maxOutputLength: 1024 * 1024 }).toString('utf8')
      : raw;
    const rows = z
      .array(item)
      .min(1)
      .parse(JSON.parse(json))
      .flatMap(({ alternatives, coverGarment, ...base }) => {
        if (alternatives.length && !base.garment) throw Error();
        const colors = new Set([base.garment, ...alternatives.map((v) => v.garment)]);
        if (colors.size !== alternatives.length + 1) throw Error();
        const choices = [
          { ...base, listingSlug: base.slug },
          ...alternatives.map((v) => {
            const suffix = v.garment.toLowerCase().replace(/[^a-z0-9]+/g, '-');
            return { ...base, ...v, listingSlug: base.slug, slug: base.slug + '--' + suffix };
          }),
        ];
        // The first matching garment supplies the catalog photo. Keep every original slug stable.
        if (coverGarment) {
          const index = choices.findIndex((choice) => choice.garment === coverGarment);
          if (index < 0) throw Error();
          choices.unshift(...choices.splice(index, 1));
        }
        return choices;
      });
    if (new Set(rows.map((row) => row.slug)).size === rows.length) return rows;
  } catch {
    // Validation errors and fetch exceptions can contain unpublished product data.
  }
  throw Error('Invalid SHOP_PREVIEW_CATALOG. Check the private snapshot schema and unique slugs.');
}

async function preparePhoto(input: z.infer<typeof photo>, cover: boolean, dir: string): Promise<Photo> {
  const response = await fetch(input.original, { redirect: 'error', signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw Error('Photo unavailable');
  const source = Buffer.from(await response.arrayBuffer());
  const key = createHash('sha256').update(source).digest('hex').slice(0, 20);
  const full = '/photos/' + key + '.webp';
  const image = sharp(source, { limitInputPixels: 32_000_000 });
  const resize = (height: number, quality: number) =>
    image.clone().resize({ height, withoutEnlargement: true }).webp({ quality });
  const [thumb] = await Promise.all([
    resize(144, 80).toBuffer(),
    resize(1152, 86).toFile(dir + full),
    cover ? resize(576, 84).toFile(dir + '/small/' + key + '.webp') : undefined,
  ]);
  return { ...input, full, thumbnail: 'data:image/webp;base64,' + thumb.toString('base64') };
}

// Sample the torso away from the zipper and print. The swatch follows the actual blank.
async function fabricSample(cover: string) {
  const image = sharp(cover);
  const { width, height } = await image.metadata();
  const pixels = await image
    .extract({
      left: Math.floor(width * 0.36),
      top: Math.floor(height * 0.58),
      width: Math.max(1, Math.floor(width * 0.08)),
      height: Math.max(1, Math.floor(height * 0.06)),
    })
    .resize(8, 8)
    .webp()
    .toBuffer();
  return 'data:image/webp;base64,' + pixels.toString('base64');
}

export async function buildReview(raw: string | undefined, dir: string) {
  const rows = decode(raw);
  await Promise.all(['photos', 'small'].map((name) => mkdir(dir + '/' + name, { recursive: true })));
  const catalog: DetailProduct[] = [];
  for (const [index, row] of rows.entries()) {
    const [first, ...rest] = row.photos;
    try {
      const photos: [Photo, ...Photo[]] = await Promise.all([
        preparePhoto(first, true, dir),
        ...rest.map((p) => preparePhoto(p, false, dir)),
      ]);
      const prices = new Set(row.options.filter((o) => o.stock).map((o) => o.cents));
      const cents = Math.min(...prices);
      const image = photos[0].full;
      catalog.push({
        ...row,
        swatch: row.garment ? await fabricSample(dir + image) : undefined,
        photos,
        cents,
        price: (prices.size > 1 ? 'From ' : '') + priceLabel(cents),
        image,
        small: image.replace('/photos/', '/small/'),
        href: '/?view=' + row.slug,
      });
    } catch {
      throw Error('Could not prepare Fourthwall images for preview item ' + (index + 1));
    }
  }
  return catalog;
}
