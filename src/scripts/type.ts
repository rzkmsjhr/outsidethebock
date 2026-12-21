/**
 * Stretch type (DESIGN.md "Headlines"). Sizes and cuts are known from the letter widths
 * (src/lib/type-metrics.ts) or measured once up front, never while the type moves.
 *
 *  [data-fit]      a hero line. Its cut depends on the screen, so it is set here.
 *  [data-stretch]  opens once, when it is in view.
 */
const CONDENSED = 62;
const WIDE = 150;

/** Exact widths in em, kerning included. Needs the font; until then the table is used. */
function measure(line: HTMLElement) {
  const probe = line.cloneNode(true) as HTMLElement;
  probe.style.cssText = 'position:absolute;visibility:hidden;transition:none;font-size:200px';
  line.parentElement!.append(probe);
  for (const [key, cut] of [['condensed', CONDENSED], ['wide', WIDE]] as const) {
    probe.style.fontStretch = `${cut}%`;
    line.dataset[key] = String(probe.getBoundingClientRect().width / 200);
  }
  probe.remove();
}

/** Pick the cut that makes the line as wide as its column. */
function fit(line: HTMLElement) {
  const column = line.parentElement?.clientWidth ?? 0;
  const condensed = Number(line.dataset.condensed);
  const wide = Number(line.dataset.wide);
  if (!column || !condensed || !wide) return;
  line.dataset.measuring = '';
  line.style.fontSize = '';
  const size = parseFloat(getComputedStyle(line).fontSize);
  const room = column / size;
  const cut = CONDENSED + ((room - condensed) / (wide - condensed)) * (WIDE - CONDENSED);
  line.style.setProperty('--cut', `${Math.min(WIDE, Math.max(CONDENSED, cut)).toFixed(2)}%`);
  // Too long even when condensed: the size gives way. A short line just ends earlier.
  if (cut < CONDENSED) line.style.fontSize = `${column / condensed}px`;
  void line.offsetWidth;
  delete line.dataset.measuring;
}

const lines = [...document.querySelectorAll<HTMLElement>('[data-fit]')];
const fitAll = () => lines.forEach(fit);
fitAll();

await document.fonts.load('800 100px "Anybody Variable"').catch(() => []);
lines.forEach(measure);
fitAll();

const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      (entry.target as HTMLElement).dataset.out = '';
      observer.unobserve(entry.target);
    }
  },
  { rootMargin: '0px 0px -8% 0px' },
);
document.querySelectorAll('[data-stretch]').forEach((el) => observer.observe(el));

// The hero headline closes and opens again every 12 seconds while it is on screen.
const hero = document.querySelector<HTMLElement>('[data-hero]');
if (hero && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let visible = false;
  new IntersectionObserver(([entry]) => (visible = !!entry?.isIntersecting), { threshold: 0.5 }).observe(hero);
  setInterval(() => {
    if (!visible || document.hidden) return;
    lines.forEach((line, i) => {
      delete line.dataset.out;
      setTimeout(() => (line.dataset.out = ''), 500 + i * 110);
    });
  }, 12_000);
}

let width = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === width) return; // mobile browser bars change the height only
  width = innerWidth;
  fitAll();
});

export {};
