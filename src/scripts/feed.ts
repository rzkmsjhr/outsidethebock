/**
 * The endless photo and reel row. Nothing ever jumps back to a start: each tile that has
 * left on one side is moved to the other side while it is out of sight. The tiles are not
 * re-created, so a playing video keeps playing.
 *
 * It slows down under the mouse, follows a drag or swipe, and stops for the Pause button,
 * for keyboard focus and off screen. With reduced motion it stays a normal scrolling row.
 */
const SPEED = 46; // px per second

interface Tile {
  el: HTMLElement;
  left: number;
  width: number;
}

export function startFeed(root: HTMLElement) {
  const track = root.querySelector<HTMLElement>('[data-feed-track]');
  const toggle = root.querySelector<HTMLButtonElement>('[data-feed-toggle]');
  if (!track || !toggle || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const originals = [...track.querySelectorAll<HTMLElement>('[data-feed-tile]')];
  let tiles: Tile[] = [];
  let total = 0;
  let widest = 0;
  let offset = 0;
  let speed = SPEED;
  let paused = false;
  let hovered = false;
  let focused = false;
  let visible = false;
  let drag: { id: number; x: number; from: number; moved: boolean; last: number; time: number } | null = null;
  let frame = 0;
  let before = 0;

  track.style.overflowX = 'visible';
  track.style.touchAction = 'pan-y';
  track.style.cursor = 'grab';
  toggle.hidden = false;

  /** Copies are only needed when the photos together are narrower than the screen. */
  function addCopies() {
    for (const original of originals) {
      const copy = original.cloneNode(true) as HTMLElement;
      copy.setAttribute('aria-hidden', 'true');
      copy.querySelectorAll('a').forEach((a) => (a.tabIndex = -1));
      track!.append(copy);
      watch(copy);
    }
  }

  function measure() {
    const read = () => {
      tiles = [...track!.querySelectorAll<HTMLElement>('[data-feed-tile]')].map((el) => ({ el, left: el.offsetLeft, width: el.offsetWidth }));
      total = tiles.reduce((sum, tile) => sum + tile.width, 0);
      widest = Math.max(...tiles.map((tile) => tile.width));
    };
    read();
    for (let i = 0; i < 4 && total > 0 && total < root.clientWidth + widest; i++) {
      addCopies();
      read();
    }
    draw();
  }

  const wrap = (n: number) => ((n % total) + total) % total;

  function draw() {
    if (!total) return;
    for (const { el, left } of tiles) {
      const x = wrap(left - offset + widest) - widest;
      el.style.transform = `translate3d(${(x - left).toFixed(2)}px, 0, 0)`;
    }
  }

  function tick(now: number) {
    const dt = Math.min(now - before, 50) / 1000;
    before = now;
    if (!drag) {
      const target = paused || focused ? 0 : hovered ? SPEED * 0.3 : SPEED;
      speed += (target - speed) * Math.min(1, dt * 4);
      if (Math.abs(speed) > 0.2) {
        offset = wrap(offset + speed * dt);
        draw();
      }
    }
    frame = requestAnimationFrame(tick);
  }

  function run() {
    cancelAnimationFrame(frame);
    if (!visible) return;
    before = performance.now();
    frame = requestAnimationFrame(tick);
  }

  // Videos: play what is on screen, rest what is not.
  const seen = new Set<HTMLVideoElement>();
  const sync = (video: HTMLVideoElement) => {
    if (seen.has(video) && !paused) video.play().catch(() => {});
    else video.pause();
  };
  const videos = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      const video = target as HTMLVideoElement;
      if (isIntersecting) seen.add(video);
      else seen.delete(video);
      sync(video);
    }
  });
  function watch(tile: HTMLElement) {
    tile.querySelectorAll<HTMLVideoElement>('[data-feed-video]').forEach((video) => {
      video.muted = true; // browsers only autoplay muted video
      // The photo stays until the first frame is there, and for good if the file fails.
      video.addEventListener('playing', () => (video.dataset.on = ''));
      videos.observe(video);
    });
  }
  originals.forEach(watch);

  toggle.addEventListener('click', () => {
    paused = !paused;
    toggle.textContent = paused ? 'Play' : 'Pause';
    root.querySelectorAll<HTMLVideoElement>('[data-feed-video]').forEach(sync);
  });

  track.addEventListener('pointerenter', (event) => (hovered = event.pointerType === 'mouse'));
  track.addEventListener('pointerleave', () => (hovered = false));

  track.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, from: offset, moved: false, last: event.clientX, time: event.timeStamp };
    speed = 0;
  });
  addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const distance = event.clientX - drag.x;
    if (!drag.moved && Math.abs(distance) < 6) return;
    if (!drag.moved) {
      drag.moved = true;
      track.setPointerCapture(event.pointerId);
      track.style.cursor = 'grabbing';
    }
    const dt = event.timeStamp - drag.time;
    if (dt > 0) speed = Math.max(-2400, Math.min(2400, (-(event.clientX - drag.last) / dt) * 1000));
    drag.last = event.clientX;
    drag.time = event.timeStamp;
    offset = wrap(drag.from - distance);
    draw();
  });
  let swallow = false;
  const release = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return;
    swallow = drag.moved;
    drag = null;
    track.style.cursor = 'grab';
    setTimeout(() => (swallow = false));
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  // A drag that ends on a tile is not a click on it.
  track.addEventListener('click', (event) => swallow && event.preventDefault(), true);
  track.addEventListener('dragstart', (event) => event.preventDefault());

  // Keyboard: bring the focused tile to the middle and hold still.
  track.addEventListener('focusin', (event) => {
    if (!(event.target as Element).matches(':focus-visible')) return;
    focused = true;
    speed = 0;
    const tile = tiles.find(({ el }) => el.contains(event.target as Node));
    if (tile) offset = wrap(tile.left - (root.clientWidth - tile.width) / 2);
    draw();
  });
  track.addEventListener('focusout', () => (focused = false));

  new ResizeObserver(measure).observe(root);
  new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting;
    run();
  }).observe(root);
}
