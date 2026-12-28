export function attachSwipe(link, step) {
  const surface = link.parentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let drag,
    animation,
    moved = false;
  function settle(offset) {
    link.style.transform = '';
    animation?.cancel();
    if (!reduced.matches && offset)
      animation = link.animate([{ transform: `translateX(${offset}px)` }, { transform: 'translateX(0)' }], {
        duration: 210,
        easing: 'cubic-bezier(.2,.8,.2,1)',
      });
  }
  surface.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    if (!e.isPrimary) {
      drag = null;
      settle(0);
      moved = true;
      return;
    }
    moved = false;
    if (e.pointerType === 'mouse' || link.closest('.magnified, [data-still]')) return;
    animation?.cancel();
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      dx: 0,
      width: link.clientWidth,
      time: e.timeStamp,
    };
    link.setPointerCapture(e.pointerId);
  });
  surface.addEventListener('pointermove', (e) => {
    if (e.pointerId !== drag?.id) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!moved) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
      moved = true;
      if (Math.abs(dy) >= Math.abs(dx)) {
        drag = null;
        return;
      }
    }
    drag.dx = Math.max(-drag.width, Math.min(dx, drag.width));
    link.style.transform = `translateX(${drag.dx}px)`;
  });
  function finish(e) {
    if (e.pointerId !== drag?.id) return;
    const { dx, width, time } = drag;
    drag = null;
    const distance = Math.abs(dx);
    const commit =
      e.type === 'pointerup' && (distance > width * 0.2 || (distance > 26 && distance / (e.timeStamp - time) > 0.42));
    const direction = commit ? -Math.sign(dx) : 0;
    if (direction) step(direction);
    settle(dx + direction * width);
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) surface.addEventListener(name, finish);
  surface.addEventListener('click', (e) => {
    if (!e.target.closest('button') && moved && e.detail !== 0) e.preventDefault();
  });
}
