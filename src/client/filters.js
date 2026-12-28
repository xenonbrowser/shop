export const filters = (url) =>
  JSON.stringify(['collection', 'q', 'type', 'sort', 'size'].map((k) => url.searchParams.getAll(k)));

export function installFilters(main, current, catalog, navigate) {
  const resultCache = new Map([[filters(current), Promise.resolve(catalog)]]);
  function resultsFor(url) {
    const key = filters(url);
    if (!resultCache.has(key)) {
      const route = new URL(url);
      route.searchParams.delete('view');
      route.searchParams.delete('photo');
      route.searchParams.delete('pick');
      route.searchParams.set('fragment', 'catalog');
      const result = fetch(route)
        .then(async (response) => {
          if (!response.ok) throw Error('Catalog unavailable');
          const doc = document.createElement('template');
          doc.innerHTML = await response.text();
          const node = doc.content.querySelector('#main');
          if (!node) throw Error('Missing catalog');
          return node;
        })
        .catch((error) => {
          resultCache.delete(key);
          throw error;
        });
      if (resultCache.size >= 12) resultCache.delete(resultCache.keys().next().value);
      resultCache.set(key, result);
    }
    return resultCache.get(key);
  }
  function formUrl(form) {
    const url = new URL(form.action);
    for (const [key, value] of new FormData(form)) if (value.trim()) url.searchParams.append(key, value.trim());
    return url;
  }
  let scheduled;
  document.addEventListener('input', (event) => {
    const form = event.target.form;
    if (form?.id !== 'filters') return;
    clearTimeout(scheduled);
    const button = form.querySelector('button[type=submit]');
    const url = formUrl(form);
    button.textContent = 'Show results';
    scheduled = setTimeout(
      async () => {
        try {
          const results = await resultsFor(url);
          if (form.matches(':popover-open') && url.href === formUrl(form).href)
            button.textContent = 'Show ' + results.querySelector('.count').textContent;
        } catch {
          /* The submit action retries through navigation. */
        }
      },
      event.target.type === 'search' ? 240 : 0,
    );
  });

  document.addEventListener('submit', (event) => {
    if (event.target.id !== 'filters') return;
    event.preventDefault();
    const url = formUrl(event.target);
    event.target.hidePopover();
    navigate(url, 'push');
  });
  document.addEventListener('change', (e) => {
    const picker = e.target.closest('.picker');
    if (!picker) return;
    picker.querySelector('summary span').textContent = e.target.closest('label').textContent.trim();
    picker.open = false;
    picker.querySelector('summary').focus();
  });
  document.addEventListener(
    'toggle',
    (e) => {
      const el = e.target;
      if (!el.matches('.picker[open]')) return;
      for (const other of main.querySelectorAll('.picker[open]')) if (other !== el) other.open = false;
      el.querySelector('input:checked')?.scrollIntoView({ block: 'nearest' });
    },
    true,
  );
  document.addEventListener(
    'beforetoggle',
    (e) => {
      if (e.target.id !== 'filters' || e.newState !== 'open') return;
      const form = e.target;
      form.reset();
      form.querySelector('button[type=submit]').textContent = 'Show ' + main.querySelector('.count').textContent;
      for (const picker of form.querySelectorAll('.picker')) {
        picker.open = false;
        picker.querySelector('summary span').textContent = picker
          .querySelector('input:checked')
          .closest('label')
          .textContent.trim();
      }
      form.querySelector('.filter-options').scrollTop = 0;
    },
    true,
  );

  return resultsFor;
}
