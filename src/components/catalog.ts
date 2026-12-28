import type { Results } from '../filters.ts';
import { hasDetails, type Listing } from '../products.ts';
import { escape, icon, save, url } from './ui.ts';
import { filterPanel } from './filters.ts';

function photo(p: Listing, featured: boolean) {
  const sizes = featured ? '(max-width:760px) 40vw, 350px' : '(max-width:760px) 34vw, (max-width:1200px) 23vw, 285px';
  const sources =
    hasDetails(p) && p.small !== p.image
      ? `sizes="${sizes}" srcset="${escape(p.small)} 432w, ${escape(p.image)} 864w"`
      : '';
  return `<img ${featured ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'} ${sources} src="${escape(p.image)}" alt="${featured ? escape(p.name) : ''}">`;
}

function productRow(item: Listing, { params, garmentCounts }: Results) {
  const count = hasDetails(item) && item.listingSlug ? garmentCounts.get(item.listingSlug) : undefined;
  const target = new URLSearchParams(params);
  if (hasDetails(item)) target.set('view', item.slug);
  const href = hasDetails(item) ? '/?' + target.toString() : item.href;
  return `<li><a href="${escape(href)}"><div class="photo">${photo(item, false)}</div><div class="line"><h3>${escape(item.name)}</h3>${icon('arrow')}</div><span>${escape(item.price)}</span>${count && count > 1 ? `<span class="fabric-count">${count} colors</span>` : ''}</a>${hasDetails(item) ? save(item) : ''}</li>`;
}

function hero({ active, rows }: Results) {
  const featured = active[0];
  const spotlight = rows.filter((p) => p.collection === featured.slug).slice(0, 2);
  return `<section class="hero"><div class="intro"><h1 data-xn-heading="hero">${escape(featured.name)}</h1>
 ${featured.slug === 'racing-54' ? '<p>Xenon’s atomic number, worn on the sleeve.</p>' : ''}
 <a class="jump" href="${url(featured.slug, '')}">Explore ${escape(featured.name)} ${icon('arrow')}</a></div>
 <div class="stage" data-xn-warp-stage><div data-xn-warp-ring></div><div data-xn-warp-glow></div>
 ${spotlight.map((p) => `<a href="${escape(p.href)}">${photo(p, true)}</a>`).join('')}</div></section>`;
}

export function gallery(result: Results) {
  const { rows, params, active, sort } = result;
  const section = (items: Listing[], name?: string) =>
    items.length
      ? `<section class="collection">${name ? `<h2>${escape(name)}</h2>` : ''}<ul>${items.map((p) => productRow(p, result)).join('')}</ul></section>`
      : '';
  const sections = sort
    ? section(rows)
    : active
        .map((c) =>
          section(
            rows.filter((p) => p.collection === c.slug),
            c.name,
          ),
        )
        .join('');
  return `${params.size ? '<h1 data-xn-sr-only>Shop results</h1>' : hero(result)}
 <div id="catalog">${filterPanel(result)}
 ${sections || '<p class="empty">No matching products. <a href="/#catalog">Clear filters</a></p>'}</div>`;
}
