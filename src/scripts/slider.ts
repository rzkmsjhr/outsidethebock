/**
 * The case photo slider and its dialog. The row itself is native scroll snapping, so a
 * swipe works without this file. The arrows go round: after the last photo comes the first.
 */
function slider(root: HTMLElement) {
  const track = root.querySelector<HTMLElement>('[data-slider-track]')!;
  const slides = [...root.querySelectorAll<HTMLElement>('[data-slide]')];
  const thumbs = [...root.querySelectorAll<HTMLElement>('[data-slider-thumb]')];
  const count = root.querySelector<HTMLElement>('[data-slider-count]');
  const controls = root.querySelector<HTMLElement>('[data-slider-controls]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0;

  const show = (i: number) => {
    index = i;
    thumbs.forEach((thumb, n) => (n === i ? thumb.setAttribute('aria-current', 'true') : thumb.removeAttribute('aria-current')));
    if (count) count.textContent = `${i + 1} / ${slides.length}`;
  };
  const go = (i: number, smooth = true) => {
    const target = (i + slides.length) % slides.length;
    track.scrollTo({ left: slides[target]!.offsetLeft, behavior: smooth && !calm.matches ? 'smooth' : 'instant' });
    show(target);
  };

  // A swipe or a resize: the photo that is in view once the row rests is the current one.
  let rest = 0;
  track.addEventListener('scroll', () => {
    clearTimeout(rest);
    rest = window.setTimeout(() => track.clientWidth && show(Math.round(track.scrollLeft / track.clientWidth)), 120);
  });
  root.querySelector('[data-slider-prev]')?.addEventListener('click', () => go(index - 1));
  root.querySelector('[data-slider-next]')?.addEventListener('click', () => go(index + 1));
  thumbs.forEach((thumb, i) => thumb.addEventListener('click', () => go(i)));
  if (controls) controls.hidden = false;

  return { go, slides, current: () => index };
}

export function startGallery(root: HTMLElement) {
  const dialog = root.querySelector<HTMLDialogElement>('[data-lightbox]');
  const [stage, large] = [...root.querySelectorAll<HTMLElement>('[data-slider]')].map(slider);
  if (!dialog || !stage || !large) return;

  root.querySelectorAll<HTMLElement>('[data-zoom]').forEach((button) =>
    button.addEventListener('click', () => {
      dialog.showModal();
      document.documentElement.style.overflow = 'hidden';
      large.go(Number(button.dataset.zoom), false);
    }),
  );
  dialog.addEventListener('close', () => {
    document.documentElement.style.overflow = '';
    stage.go(large.current(), false);
    stage.slides[large.current()]?.querySelector('button')?.focus({ preventScroll: true });
  });
  dialog.addEventListener('click', (event) => {
    const target = event.target as Element;
    // Anywhere beside the photo closes it too.
    if (target.closest('[data-lightbox-close]') || !target.closest('button, img')) dialog.close();
  });
  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    large.go(large.current() + (event.key === 'ArrowLeft' ? -1 : 1));
  });
}
