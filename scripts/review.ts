import { createHash } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { z } from 'zod';
import { priceLabel } from '../src/catalog.ts';
import { type DetailProduct, type Photo } from '../src/products.ts';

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
const slug = text.regex(/^[a-z0-9-]+$/);
const item = variant.partial({ garment: true }).extend({
  alternatives: z.array(variant).default([]),
  coverGarment: text.optional(),
  slug,
  collection: slug,
  name: text,
  type: slug,
  collectionName: text.optional(),
  collectionIntro: text.optional(),
  typeName: text.optional(),
  section: text.optional(),
  fit: text,
  fabric: text,
  concept: z.boolean().optional(),
  family: text.optional(),
  color: text.optional(),
  cut: text.optional(),
});

export function parseItems(input: unknown) {
  const result = z.array(item).min(1).safeParse(input);
  if (!result.success) throw Error('Invalid review catalog. Check the private listing schema.');
  return result.data;
}
function expand(items: ReturnType<typeof parseItems>) {
  try {
    const rows = items.flatMap(({ alternatives, coverGarment, ...base }) => {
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
  throw Error('Invalid review catalog. Check garment choices and unique slugs.');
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

export async function buildReview(items: ReturnType<typeof parseItems>, dir: string, previous: DetailProduct[] = []) {
  const rows = expand(items);
  const prepared = new Map(
    previous.flatMap((p) =>
      p.photos.map(
        (photo, i) => [photo.original, { photo, cover: i === 0, swatch: i === 0 ? p.swatch : undefined }] as const,
      ),
    ),
  );
  function prepare(input: z.infer<typeof photo>, cover: boolean) {
    const prior = prepared.get(input.original);
    return prior && (!cover || (prior.cover && prior.swatch))
      ? { ...prior.photo, angle: input.angle }
      : preparePhoto(input, cover, dir);
  }
  await Promise.all(['photos', 'small'].map((name) => mkdir(dir + '/' + name, { recursive: true })));
  const catalog: DetailProduct[] = [];
  for (const [index, row] of rows.entries()) {
    const [first, ...rest] = row.photos;
    try {
      const photos: [Photo, ...Photo[]] = await Promise.all([
        prepare(first, true),
        ...rest.map((p) => prepare(p, false)),
      ]);
      const prices = new Set(row.options.filter((o) => o.stock).map((o) => o.cents));
      const cents = Math.min(...prices);
      const image = photos[0].full;
      catalog.push({
        ...row,
        swatch: prepared.get(first.original)?.swatch ?? (await fabricSample(dir + image)),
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
