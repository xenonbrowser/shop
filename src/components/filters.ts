import { sortLabels as sorts, type Results } from '../filters.ts';
import { action, dropdown, escape, icon, sizeChoices } from './ui.ts';
export function filterPanel({
  categories,
  active,
  rows,
  chosen,
  search,
  types: selected,
  size,
  sort,
  params,
  interactive,
}: Results) {
  const groups: Record<string, string[]> = Object.create(null);
  for (const [key, [section]] of Object.entries(categories)) (groups[section] ??= []).push(key);
  const chip = (name: string, value: string, title: string) => {
    const next = new URLSearchParams(params);
    next.delete(name, value);
    return `<a class="chip" href="/${next.size ? '?' + escape(next.toString()) : ''}#catalog" title="Remove filter" aria-label="Remove ${escape(title)}">${escape(title)}${icon('close')}</a>`;
  };
  const types: Record<string, string> = Object.fromEntries(Object.entries(categories).map(([k, v]) => [k, v[1]]));
  const chips =
    (size ? chip('size', size, 'Size ' + size) : '') +
    (chosen ? chip('collection', chosen.slug, chosen.name) : '') +
    selected.map((k) => chip('type', k, types[k])).join('') +
    (search ? chip('q', search, search) : '') +
    (sort ? chip('sort', sort, sorts[sort]) : '');
  const typeGroup = (name: string, keys: string[]) =>
    `<fieldset class="types"><legend>${escape(name)}</legend>${keys.map((k) => `<label><input type="checkbox" name="type" value="${escape(k)}" ${selected.includes(k) ? 'checked' : ''}><span>${escape(types[k])}</span></label>`).join('')}</fieldset>`;
  return `<div class="toolbar"><a class="all" href="/#catalog">All products</a>
 <span class="count">${rows.length} ${rows.length === 1 ? 'item' : 'items'}</span>
 ${action('filter', 'Filter products', 'popovertarget="filters"')}</div>
 ${chips ? `<div class="chips">${chips}</div>` : ''}
 <form popover id="filters" action="/#catalog" method="get" aria-label="Filter products">
 <div class="line"><strong data-xn-font="display">Filters</strong>${action('close', 'Close', 'popovertarget="filters" popovertargetaction="hide"')}</div>
 <div class="filter-options"><input data-xn-input type="search" name="q" aria-label="Search products" placeholder="Search products" maxlength="100" value="${escape(search)}">
 ${
   interactive
     ? Object.entries(groups)
         .map(([group, keys]) => typeGroup(group, keys))
         .join('')
     : ''
 }
 ${interactive ? dropdown('Apparel size', 'size', sizeChoices, size) : ''}
 ${dropdown('Collection', 'collection', { '': 'All collections', ...Object.fromEntries(active.map((c) => [c.slug, c.name])) }, chosen?.slug || '')}
 ${interactive ? dropdown('Sort by', 'sort', { '': 'Featured', ...sorts }, sort) : ''}
 </div><div class="line"><a href="/#catalog">Clear filters</a><button type="submit" data-xn-button="primary" aria-live="polite">${interactive ? 'Show ' + rows.length + (rows.length === 1 ? ' item' : ' items') : 'Apply filters'}</button></div>
 </form>`;
}
