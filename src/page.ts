import { collections, merchant, type Product } from './catalog.ts';

const escape = (value: string) =>
  value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const paths = {
  bag: 'M4 7h16l1 14H3L4 7Zm5 2V6a3 3 0 116 0v3',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  filter: 'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 11-4 0 2 2 0 014 0Zm6 10a2 2 0 11-4 0 2 2 0 014 0Z',
  close: 'M6 6l12 12M6 18 18 6',
  search: 'M16 16l5 5m-3-11a8 8 0 11-16 0 8 8 0 0116 0Z',
  external: 'M5 19 19 5M7 5h12v12',
};
const icon = (key: keyof typeof paths) =>
  `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
const symbol = '/vendor/xenon-design/assets/symbol.svg';
function url(slug: string, query: string) {
  const params = new URLSearchParams();
  if (slug) params.set('collection', slug);
  if (query) params.set('q', query);
  return '/' + (params.size ? '?' + escape(params.toString()) : '') + '#catalog';
}

function gallery(items: Product[], params: URLSearchParams) {
  const active = collections.filter((group) => items.some((p) => p.collection === group.slug));
  const query = params.get('q')?.trim().slice(0, 100) ?? '';
  const chosen = active.find((g) => g.slug === params.get('collection'));
  const slug = chosen?.slug ?? '';
  const featured = active[0];
  const spotlight = items.filter((p) => p.collection === featured.slug).slice(0, 2);
  const groups = chosen ? [chosen] : active;
  const sections = groups
    .map((group) => {
      const rows = items.filter(
        (p) => p.collection === group.slug && p.name.toLowerCase().includes(query.toLowerCase()),
      );
      if (!rows.length) return '';
      return `<section class="collection"><h2>${group.name}</h2><ul>${rows.map((p) => `<li><a href="${escape(p.href)}"><div class="photo"><img loading="lazy" src="${escape(p.image)}" alt=""></div><div class="line"><h3>${escape(p.name)}</h3>${icon('arrow')}</div><span>${escape(p.price)}</span></a></li>`).join('')}</ul></section>`;
    })
    .join('');
  const choice = (v: string, n: string) => `<option value="${v}"${v === slug ? ' selected' : ''}>${n}</option>`;
  const chip = (title: string, to: string) =>
    `<a class="chip" href="${to}" title="Remove filter" aria-label="Remove ${escape(title)}">${escape(title)} ${icon('close')}</a>`;
  return `${
    slug || query
      ? ''
      : `<section class="hero"><div class="intro"><h1 data-xn-heading="hero">${featured.name}</h1>
 ${featured.slug === 'racing-54' ? '<p>Xenon’s atomic number, worn on the sleeve.</p>' : ''}
 <a class="jump" href="${url(featured.slug, '')}">Explore ${featured.name} ${icon('arrow')}</a></div>
 <div class="stage" data-xn-warp-stage><div data-xn-warp-ring></div><div data-xn-warp-glow></div>
 ${spotlight.map((p) => `<a href="${escape(p.href)}"><img src="${escape(p.image)}" alt="${escape(p.name)}"></a>`).join('')}</div></section>`
  }
 ${slug || query ? '<h1 data-xn-sr-only>Shop results</h1>' : ''}<div id="catalog"><div class="toolbar">
 <a class="all" href="/#catalog">All products</a>
 ${chosen ? chip(chosen.name, url('', query)) : ''}${query ? chip(query, url(slug, '')) : ''}
 <button data-xn-button="icon" popovertarget="filters" title="Filter products" aria-label="Filter products">${icon('filter')}</button></div>
 <form popover id="filters" action="/#catalog" method="get">
 <div class="line"><strong>Filter products</strong><button data-xn-button="icon" type="button" popovertarget="filters" popovertargetaction="hide" aria-label="Close" title="Close">${icon('close')}</button></div>
 <label>Collection<select data-xn-select name="collection">${choice('', 'All collections')}${active.map((g) => choice(g.slug, g.name)).join('')}</select></label>
 <label>Search<input data-xn-input type="search" name="q" maxlength="100" value="${escape(query)}"></label>
 <div class="line"><a href="/#catalog">Clear filters</a><button type="submit" data-xn-button="icon" data-xn-tone="primary" aria-label="Apply filters" title="Apply filters">${icon('search')}</button></div>
 </form>
 ${sections || '<p class="empty">No matching products. <a href="/#catalog">Clear filters</a></p>'}</div>`;
}

export function page(products: Product[] | null, params = new URLSearchParams()) {
  const open = !!products?.length;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Xenon Shop</title><link rel="icon" href="${symbol}"><link rel="stylesheet" href="/vendor/xenon-design/styles/index.css"><link rel="stylesheet" href="/shop.css"></head>
<body data-xn-surface="marketing"><a data-xn-skip-link href="#main">Skip to content</a>
<header><a href="/" class="brand" data-xn-font="display"><img src="${symbol}" alt="">Xenon Shop</a>
<a class="browser" href="https://xenonbrowser.com/" aria-label="Xenon Browser" title="Xenon Browser"><span>Xenon Browser</span>${icon('external')}</a>
${open ? `<a data-xn-button="icon" href="${merchant}/cart" aria-label="Shopping cart" title="Shopping cart">${icon('bag')}</a>` : ''}</header>
<main id="main">${
    open
      ? gallery(products, params)
      : `<div class="closed" data-xn-warp-stage><div data-xn-warp-ring></div><div data-xn-warp-glow></div><img src="${symbol}" alt=""><h1 data-xn-heading="hero">${products ? 'Coming soon' : 'Shop unavailable'}</h1>
<a class="jump" href="${merchant}">${products ? 'Get launch updates' : 'Visit Fourthwall'} ${icon('arrow')}</a></div>`
  }</main>
<footer><a href="https://xenonbrowser.com/">Xenon Browser</a><a href="${merchant}">Fourthwall shop ${icon('external')}</a></footer></body></html>`;
}
