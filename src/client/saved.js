import { sizeChoice } from './selection.js';
export function installSaved(templates) {
  const savedDialog = document.querySelector('#saved');
  const savedKey = 'xenon-shop.saved';
  const saved = new Set();
  try {
    for (const slug of JSON.parse(localStorage.getItem(savedKey) || '[]')) if (templates.has(slug)) saved.add(slug);
  } catch {}
  function syncSaved() {
    const button = document.querySelector('#open-saved');
    button.dataset.count = saved.size || '';
    button.title = button.ariaLabel = 'View saved items (' + saved.size + ')';
    for (const btn of document.querySelectorAll('[data-save]')) {
      const slug = btn.dataset.save,
        active = saved.has(slug);
      btn.setAttribute('aria-pressed', String(active));
      btn.title = btn.ariaLabel = (active ? 'Unsave ' : 'Save ') + templates.get(slug).querySelector('h1').textContent;
    }
  }
  const compare = savedDialog.querySelector('.compare-tools');
  function prepareComparison() {
    const entries = [...saved].map((slug) => templates.get(slug));
    const hasSize = entries.some((item) => item.querySelector('.options[data-group="Apparel"]'));
    const hasBack = entries.some((item) => item.querySelector('nav [data-angle="Back"]'));
    compare.hidden = !entries.length || (!hasSize && !hasBack);
    compare.querySelector('.pair').hidden = !hasBack;
    const picker = compare.querySelector('details');
    picker.hidden = !hasSize;
    picker.open = false;
    for (const input of picker.querySelectorAll('input')) {
      input.closest('label').hidden = !!input.value && !entries.some((item) => sizeChoice(item, input.value));
    }
    const selected = picker.querySelector('input:checked');
    if (selected.closest('label').hidden) picker.querySelector('input').checked = true;
    picker.querySelector('summary span').textContent = picker
      .querySelector('input:checked')
      .closest('label')
      .textContent.trim();
  }
  function refreshComparison() {
    const side = compare.querySelector('input[name="side"]:checked').value;
    const size = compare.querySelector('input[name="compareSize"]:checked').value;
    for (const entry of savedDialog.querySelectorAll('article')) {
      const slug = entry.querySelector('[data-save]').dataset.save;
      const template = templates.get(slug);
      const link = entry.querySelector('a');
      const route = new URL('/', location.origin);
      route.searchParams.set('view', slug);
      const thumbs = [...template.querySelectorAll('nav a')];
      const photo = Math.max(
        0,
        thumbs.findIndex((t) => t.dataset.angle === side),
      );
      if (photo) route.searchParams.set('photo', String(photo));
      const thumb = thumbs[photo].querySelector('img');
      const img = entry.querySelector('img');
      if (img.dataset.angle !== thumbs[photo].dataset.angle) {
        img.dataset.angle = thumbs[photo].dataset.angle;
        img.src = thumb.src;
        const full = new Image();
        full.src = photo ? thumb.dataset.full : thumb.dataset.small;
        full
          .decode()
          .then(() => {
            if (img.isConnected && img.dataset.angle === thumbs[photo].dataset.angle) img.src = full.src;
          })
          .catch(() => {});
      }
      const choice = sizeChoice(template, size);
      const price = entry.querySelector('.amount');
      const clothing = template.querySelector('.options[data-group="Apparel"]');
      if (size && clothing) {
        route.searchParams.set('pick', size);
        price.textContent = choice && !choice.disabled ? choice.dataset.price + ' · ' + size : size + ' unavailable';
      } else price.textContent = template.querySelector('.amount').textContent;
      link.href = route;
    }
  }

  function populateSaved() {
    prepareComparison();
    const list = savedDialog.querySelector('.saved-list');
    list.replaceChildren();
    for (const slug of saved) {
      const template = templates.get(slug);
      const entry = document.createElement('article');
      const a = document.createElement('a');

      const img = new Image();

      img.alt = '';
      const name = document.createElement('h3');
      name.textContent = [
        template.querySelector('h1').textContent,
        template.querySelector('.fabric-label strong')?.textContent,
      ]
        .filter(Boolean)
        .join(' · ');
      const price = template.querySelector('.amount').cloneNode(true);
      const info = document.createElement('p');
      info.textContent = template.querySelector('.price-line span').textContent;
      const sizeList = document.createElement('p');
      const sizes = [...template.querySelectorAll('.options input:not(:disabled)')].map((i) => i.value);
      sizeList.textContent = sizes.length ? sizes.join(' · ') : template.querySelector('.measure').textContent;
      a.append(img, name, price, info, sizeList);
      entry.append(a, template.querySelector('[data-save]').cloneNode(true));
      list.append(entry);
    }
    syncSaved();
    refreshComparison();
  }
  document.addEventListener('change', (e) => {
    if (compare.contains(e.target)) refreshComparison();
  });
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.hasAttribute('data-save')) {
      const id = btn.dataset.save;
      if (saved.has(id)) saved.delete(id);
      else saved.add(id);
      try {
        localStorage.setItem(savedKey, JSON.stringify([...saved]));
      } catch {}
      if (savedDialog.open) {
        const index = [...savedDialog.querySelectorAll('[data-save]')].indexOf(btn);
        populateSaved();
        const next = savedDialog.querySelectorAll('[data-save]');
        (next[index] || next[index - 1] || savedDialog.querySelector('[data-dismiss]')).focus();
      } else syncSaved();
    }
    if (btn.id === 'open-saved') {
      populateSaved();
      savedDialog.showModal();
    }
  });

  return { syncSaved, savedDialog };
}
