# Design Standard: Outside The Bock

The design rules for this site. Tokens live in `src/styles/global.css` (`@theme`), components in `src/components/`. If this document and the code disagree, fix one of them so they match again.

**Reading this as:** a lead-generating portfolio for marketers and trade-fair exhibitors who hire a content maker, in a bold, type-driven language. **Dial: ENERGY 3 / RHYTHM 3 / MOTION 3.**

---

## 1. The idea

**Outside the box.** Everything starts boxed in and breaks out.

| Element | What it does | Why |
|---|---|---|
| **Type that breaks out** | Headlines are ultra-condensed. One word per headline stretches to ultra-wide when it scrolls into view. | It is the company name, acted out. One variable font does both widths. |
| **The green screen** | A flat chroma-green box with tracking crosses. Photos sit in it and stick out past its edge. An empty green box means "your content goes here". | Chroma green is a film-set tool. It belongs to someone who makes video, and it leads to the contact form: the last box is empty. |
| **Numbers as bars** | On the proof section, all view counts share one size, and the more views, the wider the letters. | The proof is the pitch, so the type shows the difference. |

References the owner supplied: Ashley Brooke (extended heavy caps, inline comma navigation, a client list that lights up while you scroll, stacked tilting cards) and Studio Namma (extra-condensed caps on studio grey, very large footer wordmark, headlines rising from a mask). We borrow the behaviours, not the palette or the layouts.

---

## 2. Tokens

### Color: neutrals, one accent, a touch of blue

| Role | Token | Why |
|---|---|---|
| Studio grey (page) | `neutral-100` | The colour of an infinity cove. Photos of any temperature hold up on it. |
| Ink (text, dark sections) | `neutral-900` | Near-black with a trace of green, so it sits with the accent. |
| Chroma green (accent) | `brand-500` | The green screen. **Surfaces only, always with ink on top (about 9:1).** Never as text on a light surface. |
| Navy (a touch) | `navy-900` | The blue of the client's old site. A quiet second dark next to ink, so it is noticed only where it is used. |

Muted text on grey or white is `neutral-600`. On ink and navy it is `neutral-300`. `success`, `warning` and `danger` are for form feedback and the Copilot bar, not for decoration.

**Where green may appear:** the box behind a photo, the trade-fair spotlight, the contact section, and hover or focus states. If a third full-bleed green section shows up on a page, one has to go.

**Where navy may appear:** the proof section and one service card. Every other dark surface is ink. `navy-500` is a brighter step for one job: the marked hero word fades to it, because `navy-900` next to ink would not show.

**Theme.** One fixed theme. The site already alternates grey, ink and green on purpose, and the green box only reads as a green screen when its surroundings stay neutral.

### Typography

| Token | Font | Why |
|---|---|---|
| `font-display` | Anybody (variable, width 50 to 150) | The only free typeface with a width range big enough to act out the idea. |
| `font-sans` | Schibsted Grotesk | Drawn for a news and media group. Compact, clear at small sizes, and calm next to Anybody. |

Both are self-hosted (`@fontsource-variable/*`). No third-party font requests.

Labels are sentence case in `font-sans`. No tracked-out uppercase, no monospace.

### Size and space

The page is made to be read at 100% zoom. Body text is 16px, a section statement stops at 6rem, and a section has 5rem above and below it on a computer (3.5rem on a phone). A heading sits close to the text it belongs to. The client list, and the service heading with one card, each fit on one laptop screen.

### Shape

Radius is `0` everywhere. A video frame has square corners. No shadows: depth comes from overlap, never from blur.

---

## 3. Headlines

Write the headline in the CMS and put `[square brackets]` around the word that should break out: `We film your [fair]`. One bracket per headline. `BreakoutText` renders it, and `plainText()` strips the brackets for metadata.

The stretch follows one rule on every page and every screen:

- **Two cuts.** The headline is condensed (62%), the bracketed word is wide (150%), both weight 800. Only the view counts and the hero lines use a cut in between, because their width carries the meaning. The logo is a fixed drawing and does not move.
- **One line.** The text gets smaller until the headline, with the word already wide, fits its column. The size comes from the letter widths in `src/lib/type-metrics.ts`, so it is right before anything is drawn. Only on phones, a headline too long to read at that size puts the word on a second line.
- **One motion.** Every bracketed word starts condensed and opens in one second, once, when it scrolls into view. Nothing around it moves. The hero is the exception: it plays again every 12 seconds while it is on screen.

In the hero, brackets mean something else: the lines all stretch already, so the word in `[brackets]` gets a green marker (`data-mark`). The active name in the client list gets the same marker.

Do not set `font-stretch` in a component. If the display font or its weight changes, measure the letter widths again.

`Heading` sizes: `display` (hero lines, fitted to the full width), `2xl` (section statement), `xl` (section H2), `lg` (cards), `md` (small titles, in `font-sans`).

---

## 4. Motion

| Motion | Purpose |
|---|---|
| Hero lines stretch from condensed to wide, again every 12 seconds | Introduces the idea in the first second. The replay was asked for by the owner. |
| The marked hero word fades between ink and blue, without end | Keeps the eye on the promise. Asked for by the owner. |
| Hero photos cut through four jobs and stop on the last | Shows range without a carousel |
| Hero photo leaves its box and follows the mouse, except over the text | Shows more work while someone looks around. Asked for by the owner. |
| Bracketed word breaks out on scroll | Marks the word that matters |
| Client list: the row in the middle of the screen is active | Lets one photo at a time have the stage |
| Service cards stack under their heading, which stays in view | Keeps four services in one screen of attention |
| Photo and reel slider runs without end | Shows how much the client makes. Asked for by the owner. |

The slider never rests, so it has a Pause button. The hero word also loops, but only its colour changes. It also stops for keyboard focus and off screen, and slows down under the mouse. Everything stops under `prefers-reduced-motion: reduce`, and every section is complete without JavaScript.

---

## 5. Components

Levels and import direction: `atoms ← molecules ← organisms / sections ← layouts / pages`. Variants use `cva()`, classes are joined with `cn()` (`src/lib/cn.ts`), and a `class` prop is for layout only.

| Atom | Purpose |
|---|---|
| `Button` | `primary` (ink), `secondary` (outline), `inverse` (on ink), `link` |
| `Heading` | `as` × `size` × `tone`. Wrap the text in `BreakoutText`. |
| `BreakoutText` | Renders `[brackets]` as the wide word |
| `Text` | `lead`, `body`, `sm`, `xs` × tone |
| `Section`, `Container` | Tone, rhythm, gutters |
| `Media` | Responsive image from `src/assets`, resolved from a CMS path |
| `Crosses` | The four tracking crosses of a green box |
| `Wordmark` | The text logo, with the client's goat in an ink O, as tall as the letters. **A proposal until the client approves it.** |
| `Arrow` | Left or right arrow. Only where a click moves you on: the photo slider and the next client. |

| Molecule | Purpose |
|---|---|
| `GreenBox` | A photo sticking out of its green box |
| `VideoFacade` | Vimeo still that loads the player on click only. On a case page, wide and vertical videos share one row at the same height. |
| `PhotoSlider` | One photo with thumbnails below it. A click opens it whole in a dialog (`src/scripts/slider.ts`). |

| Section | Block |
|---|---|
| `HeroSection` | `hero` |
| `ProofSection` | `proof` |
| `FeedSection` | `feed` (endless slider, `src/scripts/feed.ts`) |
| `SpotlightSection` | `spotlight` |
| `WorkSection` | `work` (reads the `cases` collection) |
| `ServicesSection` | `services` |
| `DeliverablesSection` | `deliverables` |
| `TestimonialsSection` | `testimonials` |
| `AboutSection` | `about` |
| `ContactSection` | `contact` |
| `RichTextSection` | `richText` |

New section: `npm run make:section <name>`, then register it in `keystatic.config.ts`, `SectionRenderer.astro` and `src/lib/ai/prompt.ts`.

---

## 6. Copy

Short, direct, a bit cheeky, always specific. Name the client, the fair or the number. No em dashes, no agency buzzwords. Numbers and quotes come from the client and are never rounded up or invented. If there is no source, there is no number.

---

## 7. Headings and accessibility

- One `<h1>` per page, from the hero. H2 for sections, H3 for items. Header and footer titles are `<p>`.
- Text meets WCAG AA. Focus is a thick outline in `currentColor`, never removed.
- Tap targets are at least 44px. Links that leave the site say where they go.
- Dutch quotes carry `lang="nl"`.
- Images need alt text in the CMS. Decorative repeats use `alt=""`.

---

## 8. Class names in production

Production builds rename Tailwind classes (`src/integrations/obfuscate-classes.ts`). Never select elements by class in CSS or JS: use `data-*` attributes or an `id`. Set `OBFUSCATE_CLASSES=false` to debug a build.
