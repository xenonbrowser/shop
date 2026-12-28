import { displayName, type Product } from './catalog.ts';

const categories = {
  hoodies: ['Apparel', 'Pullover hoodies'],
  'zip-hoodies': ['Apparel', 'Zip hoodies'],
  'quarter-zips': ['Apparel', 'Quarter-zips'],
  tees: ['Apparel', 'T-shirts'],
  'long-sleeves': ['Apparel', 'Long sleeves'],
  crewnecks: ['Apparel', 'Crew necks'],
  polos: ['Apparel', 'Polos'],
  jerseys: ['Apparel', 'Jerseys'],
  joggers: ['Apparel', 'Joggers'],
  shorts: ['Apparel', 'Shorts'],
  caps: ['Apparel', 'Caps'],
  crossbody: ['Carry', 'Crossbody bags'],
  totes: ['Carry', 'Totes'],
  mugs: ['Workspace', 'Mugs'],
  tumblers: ['Workspace', 'Tumblers'],
  notebooks: ['Workspace', 'Notebooks'],
  'desk-mats': ['Workspace', 'Desk mats'],
  'mouse-pads': ['Workspace', 'Mouse pads'],
  'laptop-sleeves': ['Workspace', 'Laptop sleeves'],
} as const;
export const clothingSizes = ['2XS', 'XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'];

export type Photo = { angle: string; thumbnail: string; full: string; original: string };
export type Option = { key: string; size: string; cents: number; stock: boolean };
export type DetailProduct = Product & {
  slug: string;
  type: string;
  typeName?: string;
  section?: string;
  small: string;
  cents: number;
  photos: [Photo, ...Photo[]];
  options: [Option, ...Option[]];
  fit: string;
  fabric: string;
  // Alternate garment views share a catalog row but have their own links and saved state.
  listingSlug?: string;
  garment?: string;
  swatch?: string;
  concept?: boolean;
  family?: string;
  color?: string;
  cut?: string;
};
export type Listing = Product | DetailProduct;
export function hasDetails(item: Listing): item is DetailProduct {
  return 'slug' in item;
}

export function categoryFor(item: DetailProduct) {
  const defaults = Object.hasOwn(categories, item.type) ? categories[item.type as keyof typeof categories] : undefined;
  return [item.section ?? defaults?.[0] ?? 'Other', item.typeName ?? defaults?.[1] ?? displayName(item.type)] as const;
}
