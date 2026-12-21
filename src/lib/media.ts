/**
 * Turns the image path that Keystatic stores ("/src/assets/pages/home/axel.jpg")
 * into the image metadata Astro needs to resize it.
 */
import type { ImageMetadata } from 'astro';

const images = import.meta.glob<{ default: ImageMetadata }>('/src/assets/**/*.{jpg,jpeg,png,webp,avif}', { eager: true });

export function resolveImage(path: string | null | undefined): ImageMetadata | undefined {
  if (!path) return undefined;
  const image = images[path]?.default;
  if (!image) console.warn(`[media] Image not found: ${path}`);
  return image;
}
