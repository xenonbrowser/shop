import './hero.js';
import { createBrowserHistory } from '@tanstack/history';
import './detail.css';
import './dialogs.css';
import './comparison.css';
import { installGallery } from './gallery.js';
import { installSaved } from './saved.js';
import { installFilters, filters } from './filters.js';
import { sizeChoice, setSize } from './selection.js';
const main = document.getElementById('main');
const views = document.getElementById('views');
let catalog = views.querySelector('template[data-catalog]')?.content ?? main.cloneNode(true);
const navigation = createBrowserHistory();
let current = new URL(navigation.location.href, location.origin);
let pending;
history.scrollRestoration = 'manual';

const templates = new Map(
  [...views.querySelectorAll('template[data-product]')].map((t) => [t.dataset.product, t.content]),
);

const { showPhoto, viewer } = installGallery(main, navigate);
const { syncSaved, savedDialog } = installSaved(templates);
const resultsFor = installFilters(main, current, catalog, navigate);
function snapshot() {
  return {
    ...navigation.location.state,
    y: scrollY,
    focus: [...main.querySelectorAll('a')].indexOf(document.activeElement),
  };
}

async function navigate(url, mode) {
  pending?.abort();
  const request = (pending = new AbortController());
  const view = url.searchParams.get('view');
  const changedFilters = filters(url) !== filters(current);
  const photoOnly = !changedFilters && view && view === current.searchParams.get('view');
  try {
    if (changedFilters) {
      const results = await resultsFor(url);
      if (request.signal.aborted) return;
      catalog = results;
    }
    const detail = templates.get(view);
    if (mode === 'push') {
      // Commit the outgoing scroll position before TanStack batches the next entry.
      navigation.replace(navigation.location.href, snapshot());
      navigation.flush();
      navigation.push(url.pathname + url.search + url.hash, {
        fromCatalog: !!detail && !current.searchParams.has('view'),
      });
    } else if (mode === 'photo' || mode === 'related') {
      navigation.replace(url.pathname + url.search + url.hash, snapshot());
    }
    current = url;
    if (!photoOnly) {
      const source = detail ?? catalog;
      const keepY = scrollY;
      if (viewer.open) viewer.close();
      if (savedDialog.open) savedDialog.close();
      main.onkeydown = null;
      main.replaceChildren(...source.cloneNode(true).childNodes);
      initPage();
      document.title = detail ? main.querySelector('h1').textContent + ' · Xenon Shop' : 'Xenon Shop';
      const restore = mode === 'pop' ? navigation.location.state : null;
      const target = restore && main.querySelectorAll('a')[restore.focus];
      main.tabIndex = -1;
      (target || main).focus({ preventScroll: true });
      if (mode === 'related') window.scrollTo(0, keepY);
      else if (restore?.y != null) window.scrollTo(0, restore.y);
      else if (url.hash === '#catalog') document.getElementById('catalog')?.scrollIntoView();
      else window.scrollTo(0, 0);
    }
    if (detail) showPhoto(url);
  } catch {
    if (!request.signal.aborted) location.assign(url);
  }
}

document.addEventListener('click', (event) => {
  const a = event.target.closest('a[href]');
  if (
    !a ||
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    a.target ||
    a.hasAttribute('download')
  )
    return;
  const url = new URL(a.href);
  if (url.origin !== location.origin || url.pathname !== '/' || (url.hash && url.hash !== '#catalog')) return;
  event.preventDefault();
  if (savedDialog.contains(a)) savedDialog.close();
  if (a.matches('.return') && navigation.location.state.fromCatalog) {
    navigation.back();
    return;
  }
  navigate(url, a.closest('.detail nav, .hero-photo') ? 'photo' : 'push');
});
navigation.subscribe(({ location: next, action }) => {
  if (action.type === 'BACK' || action.type === 'FORWARD' || action.type === 'GO')
    navigate(new URL(next.href, location.origin), 'pop');
});
function updateSequence() {
  const way = main.querySelector('.way');
  if (!way) return;
  const links = [...catalog.querySelectorAll('.collection li>a')];
  const order = links.map((a) => new URL(a.getAttribute('href'), location.origin).searchParams.get('view'));
  const currentListing = main.querySelector('.detail').dataset.listing;
  const ix = order.findIndex(
    (slug) => templates.get(slug)?.querySelector('.detail').dataset.listing === currentListing,
  );
  if (
    current.searchParams.has('size') ||
    current.searchParams.has('q') ||
    current.searchParams.has('collection') ||
    current.searchParams.has('type')
  )
    way.querySelector('.back-label').textContent = 'Results';
  if (ix === -1 || links.length < 2) return;
  const bar = way.querySelector('.sequence');
  bar.hidden = false;
  bar.querySelector('span').textContent = ix + 1 + ' / ' + order.length;
  for (const btn of bar.querySelectorAll('[data-offset]')) {
    const at = (ix + Number(btn.dataset.offset) + order.length) % order.length;
    btn.dataset.destination = order[at];
    btn.title = btn.ariaLabel =
      (btn.dataset.offset === '1' ? 'Next product, ' : 'Previous product, ') +
      links[at].querySelector('h3').textContent;
  }
}
function showRelated(slug, focus) {
  const dest = templates.get(slug);
  if (!dest) return;
  const target = new URL(current);
  const angle = main.querySelector('.detail nav [aria-current]').dataset.angle;
  const photos = [...dest.querySelectorAll('.detail nav a')];
  const index = photos.findIndex((a) => a.dataset.angle === angle);
  if (index > 0) target.searchParams.set('photo', String(index));
  else target.searchParams.delete('photo');
  target.searchParams.set('view', slug);
  target.hash = '';
  const selected = main.querySelector('.options input:checked')?.value || current.searchParams.get('pick');
  if (
    selected &&
    dest.querySelector('.options[data-group="Apparel"]') &&
    main.querySelector('.options[data-group="Apparel"]')
  )
    target.searchParams.set('pick', selected);
  else target.searchParams.delete('pick');
  navigate(target, 'related');
  main.querySelector(focus)?.focus({ preventScroll: true });
}

function initPage() {
  syncSaved();

  updateSequence();
  const requested = current.searchParams.get('pick') || current.searchParams.get('size');
  if (requested && main.querySelector('.options')) {
    const selected = sizeChoice(main, requested);
    if (selected && !selected.disabled) setSize(main, selected);
    else if (main.querySelector('.options[data-group="Apparel"]') && /^(?:[2-5]?X[SL]|S|M|L)$/.test(requested)) {
      main.querySelector('.size-note').textContent = requested + ' unavailable';
      main.querySelector('.amount').textContent =
        'From ' + main.querySelector('.amount').textContent.replace(/^From /, '');
    }
  }
}
document.addEventListener('change', (e) => {
  if (e.target.matches('.options input')) {
    setSize(main, e.target);
    const target = new URL(current);
    target.searchParams.set('pick', e.target.value);
    navigate(target, 'photo');
  }
  if (e.target.matches('input[data-related]'))
    showRelated(e.target.value, 'input[data-related][name="' + e.target.name + '"]:checked');
});
document.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  if (btn.dataset.destination) showRelated(btn.dataset.destination, '[data-offset="' + btn.dataset.offset + '"]');
  if (btn.hasAttribute('data-dismiss')) btn.closest('dialog').close();
});
initPage();
showPhoto(current);
