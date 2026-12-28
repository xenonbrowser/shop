// Navigation replaces the catalog DOM. Each mounted hero owns one timer.
customElements.define(
  'shop-hero',
  class extends HTMLElement {
    connectedCallback() {
      const slides = [...this.querySelectorAll('.hero')];
      const toggle = this.querySelector('[data-rotate]');
      const motion = matchMedia('(prefers-reduced-motion: reduce)');
      const controller = new AbortController();
      const options = { signal: controller.signal };
      let index = slides.findIndex((slide) => !slide.inert);
      let playing = !motion.matches;
      let timer;
      const show = (step) => {
        slides[index].inert = true;
        slides[index].setAttribute('aria-hidden', 'true');
        index = (index + step + slides.length) % slides.length;
        slides[index].inert = false;
        slides[index].removeAttribute('aria-hidden');
        this.querySelector('output').textContent = index + 1 + ' / ' + slides.length;
      };
      const schedule = () => {
        clearInterval(timer);
        const label = playing ? 'Pause collection rotation' : 'Play collection rotation';
        toggle.title = label;
        toggle.setAttribute('aria-label', label);
        toggle.toggleAttribute('data-playing', playing);
        if (playing && !document.hidden)
          timer = setInterval(() => {
            if (
              !(matchMedia('(hover:hover)').matches && slides[index].matches(':hover')) &&
              !slides[index].contains(document.activeElement)
            )
              show(1);
          }, 7000);
      };
      this.addEventListener(
        'click',
        (event) => {
          const button = event.target.closest('button');
          if (!button) return;
          playing = button === toggle && !playing;
          if (button.dataset.step) show(Number(button.dataset.step));
          schedule();
        },
        options,
      );
      motion.addEventListener(
        'change',
        () => {
          playing = !motion.matches;
          schedule();
        },
        options,
      );
      document.addEventListener('visibilitychange', schedule, options);
      this.stop = () => {
        controller.abort();
        clearInterval(timer);
      };
      schedule();
    }
    disconnectedCallback() {
      this.stop?.();
    }
  },
);
