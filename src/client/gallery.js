import { attachSwipe } from './swipe.js';
export function installGallery(main, navigate) {
  const viewer = document.querySelector('#viewer');
  const viewport = viewer.querySelector('.viewport');
  const enlarged = viewport.querySelector('img');
  function mountGallery(link) {
    const thumbs = [...main.querySelectorAll('.detail nav a')];
    const label = main.querySelector('h1').textContent;
    const preview = main.querySelector('.palette button img');

    const slides = thumbs.map((a) => {
      const small = a.querySelector('img');
      const img = new Image();
      img.alt = '';
      img.draggable = false;
      img.src = small.src;
      return { img, full: small.dataset.full, requested: false };
    });
    link.replaceChildren(...slides.map((s) => s.img));
    const wrap = (i) => (i + slides.length) % slides.length;

    let index = 0;
    function load(i, priority) {
      const slide = slides[wrap(i)];
      if (slide.requested) return;
      slide.requested = true;
      const full = new Image();
      full.fetchPriority = priority;
      full.src = slide.full;
      full
        .decode()
        .then(() => {
          if (link.isConnected) slide.img.src = full.src;
        })
        .catch(() => {
          slide.requested = false;
        });
    }
    function select(url) {
      const n = Number(url.searchParams.get('photo'));
      index = slides[n] ? n : 0;
      const back = new URL(url);
      back.searchParams.delete('photo');
      back.searchParams.delete('pick');
      back.searchParams.delete('view');
      back.hash = 'catalog';
      main.querySelector('.return').href = back.href;
      thumbs.forEach((a, i) => {
        const route = new URL(url);
        route.searchParams.set('photo', String(i));
        a.href = route.href;
        const img = slides[i].img;
        const pos = i === index ? 0 : i === wrap(index - 1) ? -1 : i === wrap(index + 1) ? 1 : null;
        img.hidden = pos === null;
        img.style.transform = `translateX(${100 * pos}%)`;
        img.alt = i === index ? `${label}, photo ${i + 1} of ${slides.length}` : '';
        if (i === index) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
      if (preview) preview.src = thumbs[index].querySelector('img').src;
      main.querySelector('.angle').textContent = thumbs[index].dataset.angle;
      if (thumbs.length === 1) {
        link.href = thumbs[0].querySelector('img').dataset.original;
        link.setAttribute('aria-label', `Enlarge ${label}`);
        load(0, 'high');
        return;
      }
      link.href = thumbs[wrap(index + 1)].href;
      link.setAttribute('aria-label', `${label}, photo ${index + 1} of ${slides.length}. Next photo`);
      load(index, 'high');
      if (!navigator.connection?.saveData) {
        load(index + 1, 'low');
        load(index - 1, 'low');
      }
    }
    function step(direction) {
      navigate(new URL(thumbs[wrap(index + direction)].href), 'photo');
    }
    if (thumbs.length === 1) {
      link.addEventListener('click', (event) => {
        if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
        event.preventDefault();
        main.querySelector('.hero-photo [data-expand]').click();
      });
      return select;
    }
    attachSwipe(link, step);
    main.onkeydown = (e) => {
      if (
        !link.isConnected ||
        e.target.closest('input,select,textarea') ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        !['ArrowRight', 'ArrowLeft'].includes(e.key)
      )
        return;
      e.preventDefault();
      step(e.key === 'ArrowLeft' ? -1 : 1);
    };
    return select;
  }
  function showPhoto(url) {
    const link = main.querySelector('.hero-photo a');
    if (!link) return;
    link.selectPhoto ??= mountGallery(link);
    link.selectPhoto(url);
    updateViewer();
  }

  function zoom(on) {
    viewer.querySelector('[data-magnify]').setAttribute('aria-pressed', String(on));
    viewport.classList.toggle('magnified', on);
    viewport.scrollTo(
      (viewport.scrollWidth - viewport.clientWidth) / 2,
      (viewport.scrollHeight - viewport.clientHeight) / 2,
    );
  }
  function updateViewer() {
    if (!viewer.open) return;
    const thumb = main.querySelector('.detail nav a[aria-current] img');
    const thumbs = [...main.querySelectorAll('.detail nav img')];
    const title = main.querySelector('h1').textContent;
    viewport.toggleAttribute('data-still', thumbs.length === 1);
    for (const control of viewer.querySelectorAll('[data-step], .viewer-bar span'))
      control.hidden = thumbs.length === 1;
    const position = thumbs.indexOf(thumb) + 1 + ' / ' + thumbs.length;
    viewer.querySelector('strong').textContent = title;
    viewer.querySelector('span').textContent = position;
    enlarged.alt = title + ', ' + position;
    const full = new Image();
    full.src = thumb.dataset.original;
    enlarged.src = main.querySelector('.hero-photo img:not([alt=""])').src;
    const preview = new Image();
    preview.src = thumb.dataset.full;
    const active = () => viewer.open && main.querySelector('.detail nav a[aria-current] img') === thumb;
    preview
      .decode()
      .then(() => {
        if (active() && enlarged.src !== full.src) enlarged.src = preview.src;
      })
      .catch(() => {});
    full
      .decode()
      .then(() => {
        if (active()) enlarged.src = full.src;
      })
      .catch(() => {});
    zoom(false);
  }
  function moveViewer(delta) {
    const nav = [...main.querySelectorAll('.detail nav a')];
    if (nav.length < 2) return;
    const ix = nav.findIndex((a) => a.hasAttribute('aria-current'));
    navigate(new URL(nav[(ix + delta + nav.length) % nav.length].href), 'photo');
  }
  viewer.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight'].includes(e.key) && !viewport.classList.contains('magnified')) {
      e.preventDefault();
      moveViewer(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (e.target === enlarged && !e.defaultPrevented) zoom(!viewport.classList.contains('magnified'));
    if (!btn) return;
    if (btn.hasAttribute('data-expand')) {
      viewer.showModal();
      updateViewer();
    }
    if (btn.hasAttribute('data-step')) moveViewer(Number(btn.dataset.step));
    if (btn.hasAttribute('data-magnify')) zoom(!viewport.classList.contains('magnified'));
  });
  attachSwipe(enlarged, moveViewer);

  return { showPhoto, viewer };
}
