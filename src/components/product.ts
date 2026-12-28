import { previewCollections, priceLabel } from '../catalog.ts';
import { categories, type DetailProduct } from '../products.ts';
import { action, dropdown, escape, save, sizeChoices, url } from './ui.ts';
function switcher(item: DetailProduct, products: DetailProduct[]) {
  const base = item.listingSlug ?? item.slug;
  const group = (key: 'color' | 'cut' | 'garment', title: string) => {
    const fabric = key === 'garment';
    const peers = products.filter((p) => {
      if (!p[key]) return false;
      if (fabric) return (p.listingSlug ?? p.slug) === base;
      if (!item.family || p.family !== item.family || (p.listingSlug && p.listingSlug !== p.slug)) return false;
      const other = key === 'color' ? 'cut' : 'color';
      return p[other] === item[other];
    });
    if (peers.length < 2) return '';
    return `<fieldset class="${fabric ? 'garments' : 'pair'}"><legend data-xn-sr-only>${title}</legend>${fabric ? `<span class="fabric-label">${title}<strong>${escape(item.garment ?? '')}</strong></span>` : ''}${peers
      .map((p) => {
        const label = escape(p[key] ?? '');
        const current = fabric ? p.slug === item.slug : p.slug === base;
        return `<label title="${label}"><input type="radio" data-related name="${key}" aria-label="${label}" value="${escape(p.slug)}" ${current ? 'checked' : ''}><span>${fabric ? `<img src="${escape(p.swatch ?? p.photos[0].thumbnail)}" alt="">` : label}</span></label>`;
      })
      .join('')}</fieldset>`;
  };
  const controls = group('color', 'Design') + group('cut', 'Style');
  return {
    styles: controls ? `<div class="switcher">${controls}</div>` : '',
    garments: group('garment', categories[item.type][0] === 'Apparel' ? 'Garment color' : 'Color'),
  };
}
function compareTools() {
  return `<div class="compare-tools" hidden><fieldset class="pair" hidden><legend data-xn-sr-only>Compare photos</legend>${['Front', 'Back'].map((angle, i) => `<label><input type="radio" name="side" value="${angle}" ${i ? '' : 'checked'}><span>${angle}</span></label>`).join('')}</fieldset>
 ${dropdown('Size', 'compareSize', sizeChoices, '')}</div>`;
}

function options(item: DetailProduct, garments: string) {
  const many = item.options.length > 1;
  return `<div class="specs"><div class="price-line"><strong class="amount" aria-live="polite">${escape(item.price)}</strong><span>${escape(item.fit)}</span></div>
 ${garments ? `<div class="palette">${garments}${action('expand', 'Enlarge selected color', 'data-expand', true)}</div>` : ''}
 ${many ? `<fieldset class="options types" data-group="${categories[item.type][0]}"><legend>Size <span class="size-note" role="status"></span></legend>${item.options.map(({ size, key, cents, stock }) => `<label title="${escape(size)} · ${stock ? priceLabel(cents) : 'Unavailable'}"><input type="radio" name="option" value="${escape(key)}" data-price="${priceLabel(cents)}" aria-label="${escape(size)}${stock ? '' : ' unavailable'}" ${stock ? '' : 'disabled'}><span>${escape(size)}</span></label>`).join('')}</fieldset>` : `<p class="measure">${escape(item.options[0].size)}</p>`}
 <p class="material">${escape(item.fabric)}</p>
 <small>${item.concept ? 'Design preview · Price and sizes are provisional' : item.listingSlug && item.listingSlug !== item.slug ? 'Draft color · Price and sizes are provisional' : 'Preview only · Ordering is off'}</small></div>`;
}
export function dialogs() {
  return `<dialog id="saved" aria-labelledby="saved-title"><div class="line"><h2 id="saved-title">Saved items</h2>${action('close', 'Close saved items', 'data-dismiss')}</div>${compareTools()}<div class="saved-list"></div><p class="empty">Use the heart on a product to save it in this browser.</p></dialog>
 <dialog id="viewer" aria-label="Product photo"><div class="line"><strong></strong>${action('close', 'Close photo', 'data-dismiss')}</div>
 <div class="viewport"><img alt=""></div>
 <div class="viewer-bar">${action('left', 'Previous photo', 'data-step=-1')}<span aria-live="polite"></span>${action('arrow', 'Next photo', 'data-step=1')}${action('zoom', 'Zoom photo', 'data-magnify aria-pressed="false"')}</div></dialog>`;
}

export function productDetail(
  item: DetailProduct,
  products: DetailProduct[],
  filters = new URLSearchParams(),
  photo?: string | null,
) {
  const { styles, garments } = switcher(item, products);
  const n = Number(photo);
  const addr = filters.size ? '/?' + escape(filters.toString()) + '#catalog' : '/#catalog';
  const current = Number.isInteger(n) && n >= 0 && n < item.photos.length ? n : 0;
  const label = escape(previewCollections.find((c) => c.slug === item.collection)?.name ?? item.collection);
  const urlFor = (i: number) => {
    const target = new URLSearchParams(filters);
    target.set('view', item.slug);
    target.set('photo', String(i));
    return '/?' + escape(target.toString());
  };
  return `<div class="way"><a href="${addr}" class="return"><span aria-hidden="true">←</span> <span class="back-label">All products</span></a><div class="sequence" hidden>${action('left', 'Previous product', 'data-offset=-1')}<span></span>${action('arrow', 'Next product', 'data-offset=1')}</div></div>
 <section class="detail" data-listing="${escape(item.listingSlug ?? item.slug)}"><div class="hero-photo"><span class="angle" aria-live="polite">${escape(item.photos[current].angle)}</span>${save(item)}${action('expand', 'Enlarge photo', 'data-expand')}<a href="${urlFor((current + 1) % item.photos.length)}" aria-label="Next photo">${photo === undefined ? '' : '<img draggable="false" fetchpriority="high" src="' + escape(item.photos[current].full) + '" alt="' + escape(item.name) + '">'}</a></div>
 <div><a href="${url(item.collection, '')}">${label}</a><h1 data-xn-heading="hero">${escape(item.name)}</h1>
 <nav aria-label="Product photos">${item.photos.map(({ angle, thumbnail, full, original }, i) => `<a data-angle="${escape(angle)}" title="${escape(angle)}" aria-label="Photo ${i + 1}" href="${urlFor(i)}"${i === current ? ' aria-current="true"' : ''}><img width="108" height="144" src="${escape(thumbnail)}" data-small="${escape(item.small)}" data-full="${escape(full)}" data-original="${escape(original)}" alt=""></a>`).join('')}</nav>
 ${styles}${options(item, garments)}</div></section>`;
}
