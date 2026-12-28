import { merchant, type Product } from './catalog.ts';
import { gallery } from './components/catalog.ts';
import { action, escape, icon, symbol } from './components/ui.ts';
import { results } from './filters.ts';

export function shell(main: string, mode: 'closed' | 'hosted' | 'preview', extra = '', title = 'Xenon Shop') {
  const preview = mode === 'preview';
  const tools = preview
    ? `${action('heart', 'View saved items', 'id="open-saved" aria-haspopup="dialog"')}<small class="review">Preview</small>`
    : mode === 'hosted'
      ? `<a data-xn-button="icon" href="${merchant}/cart" aria-label="Shopping cart" title="Shopping cart">${icon('bag')}</a>`
      : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)}</title><link rel="icon" href="${symbol}"><link rel="preload" href="/vendor/xenon-design/assets/fonts/Unbounded.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/vendor/xenon-design/styles/index.css"><link rel="stylesheet" href="/shop.css">
 ${preview ? '<link rel="stylesheet" href="/client/detail.css"><link rel="stylesheet" href="/client/dialogs.css"><link rel="stylesheet" href="/client/comparison.css"><script type="module" src="/client/browse.js"></script>' : ''}</head>
<body data-xn-surface="marketing"><a data-xn-skip-link href="#main">Skip to content</a>
<header><a href="/" class="brand" data-xn-font="display"><img src="${symbol}" alt="">Xenon Shop</a>
<a class="browser" href="https://xenonbrowser.com/" aria-label="Xenon Browser" title="Xenon Browser"><span>Xenon Browser</span>${icon('external')}</a>
${tools}</header><main id="main">${main}</main>${extra}
<footer><a href="https://xenonbrowser.com/">Xenon Browser</a>${preview ? '<small>Preview prices · USD</small>' : `<a href="${merchant}">Fourthwall shop ${icon('external')}</a>`}</footer></body></html>`;
}

export function page(products: Product[] | null, params = new URLSearchParams()) {
  if (products?.length) return shell(gallery(results(products, params, false)), 'hosted');
  return shell(
    `<div class="closed" data-xn-warp-stage><div data-xn-warp-ring></div><div data-xn-warp-glow></div><img src="${symbol}" alt=""><h1 data-xn-heading="hero">${products ? 'Coming soon' : 'Shop unavailable'}</h1>
 <a class="jump" href="${merchant}">${products ? 'Get launch updates' : 'Visit Fourthwall'} ${icon('arrow')}</a></div>`,
    'closed',
  );
}
