/**
 * The hero photo leaves its green box and follows the mouse, and changes to the next photo
 * as it travels. It goes home when the mouse leaves the hero, or comes near the text and
 * buttons, so it never covers something to click. Mouse only: on touch and with reduced
 * motion the photo stays in its box.
 */
const SCALE = 0.62;
const GAP = 20; // px between the pointer and the photo
const NEXT = 260; // px of travel per photo

export function startHero(root: HTMLElement) {
  const photo = root.querySelector<HTMLElement>('[data-hero-photo]');
  if (!photo || !matchMedia('(hover: hover) and (pointer: fine) and (min-width: 64rem) and (prefers-reduced-motion: no-preference)').matches) return;
  const frames = [...photo.querySelectorAll<HTMLElement>('[data-frame]')];
  const slot = photo.parentElement!;

  const now = { x: 0, y: 0, scale: 1 };
  let aim = { x: 0, y: 0, scale: 1 };
  let running = 0;
  let travelled = 0;
  let last: { x: number; y: number } | null = null;
  let front = frames.length - 1;
  let layer = 1;

  function tick() {
    now.x += (aim.x - now.x) * 0.13;
    now.y += (aim.y - now.y) * 0.13;
    now.scale += (aim.scale - now.scale) * 0.13;
    const left = Math.abs(aim.x - now.x) + Math.abs(aim.y - now.y) + Math.abs(aim.scale - now.scale) * 100;
    if (left < 0.2) Object.assign(now, aim);
    photo!.style.transform = `translate3d(${now.x.toFixed(1)}px, ${now.y.toFixed(1)}px, 0) scale(${now.scale.toFixed(3)})`;
    running = left < 0.2 ? 0 : requestAnimationFrame(tick);
  }
  const move = (to: typeof aim) => {
    aim = to;
    running ||= requestAnimationFrame(tick);
  };
  const home = () => {
    last = null;
    move({ x: 0, y: 0, scale: 1 });
  };

  root.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    if ((event.target as Element).closest('[data-hero-text]')) return home();

    const box = slot.getBoundingClientRect();
    const width = box.width * SCALE;
    const height = box.height * SCALE;
    // Below and to the right of the pointer. Near the right edge it switches sides.
    const flip = event.clientX + GAP + width > document.documentElement.clientWidth - 16;
    const x = flip ? event.clientX - GAP - width : event.clientX + GAP;
    move({ x: x + width / 2 - (box.left + box.width / 2), y: event.clientY + GAP + height / 2 - (box.top + box.height / 2), scale: SCALE });

    if (last) travelled += Math.hypot(event.clientX - last.x, event.clientY - last.y);
    last = { x: event.clientX, y: event.clientY };
    if (travelled > NEXT && frames.length > 1) {
      travelled = 0;
      front = (front + 1) % frames.length;
      frames[front]!.style.zIndex = String(++layer);
    }
  });
  root.addEventListener('pointerleave', home);
}
