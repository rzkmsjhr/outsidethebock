/**
 * Build step: writes Cloudflare's `_headers` and `_redirects` files next to the built pages.
 *
 *   _headers    the security headers from static-headers.ts, long caching for /_astro files,
 *               and noindex on the *.workers.dev test address
 *   _redirects  the redirects managed in Keystatic (Settings → Redirects)
 *
 * Must come after staticSecurityHeaders() in astro.config.mjs, because it reads _headers.json.
 * Other hosts ignore both files. Guide: docs/CLOUDFLARE.md.
 */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';

/** Cloudflare's documented limit for one line in _headers. */
const MAX_LINE = 2000;

export default function cloudflareFiles(opts: { enabled: boolean }): AstroIntegration {
  let outDir: URL;
  let redirects: Record<string, string | { status: number; destination: string }> = {};
  return {
    name: 'agency:cloudflare-files',
    hooks: {
      'astro:config:done': ({ config }) => {
        outDir = config.outDir;
        redirects = config.redirects as typeof redirects;
      },
      'astro:build:done': ({ dir, logger }) => {
        if (!opts.enabled) return;

        // Every page has the same headers (see static-headers.ts), so one rule covers the
        // whole site, including the 404 page at any address.
        const pages: Array<{ headers: Array<{ key: string; value: string }> }> = JSON.parse(
          fs.readFileSync(new URL('_headers.json', outDir), 'utf8'),
        );
        const security = (pages[0]?.headers ?? []).map(({ key, value }) => `  ${key}: ${value}`);
        const tooLong = security.find((line) => line.length > MAX_LINE);
        if (tooLong) {
          throw new Error(`Cloudflare ignores _headers lines over ${MAX_LINE} characters: ${tooLong.trim().split(':')[0]} has ${tooLong.length}.`);
        }
        const headers = [
          '/*',
          ...security,
          '',
          '/_astro/*',
          '  Cache-Control: public, max-age=31536000, immutable',
          '',
          'https://:project.:account.workers.dev/*',
          '  X-Robots-Tag: noindex',
        ];
        fs.writeFileSync(new URL('_headers', dir), headers.join('\n') + '\n');

        const rules = Object.entries(redirects).flatMap(([from, rule]) => {
          const { status, destination } = typeof rule === 'string' ? { status: 301, destination: rule } : rule;
          const path = from.replace(/\/+$/, '');
          // Cloudflare matches the exact address, so cover it with and without the last slash.
          return path ? [`${path} ${destination} ${status}`, `${path}/ ${destination} ${status}`] : [`/ ${destination} ${status}`];
        });
        fs.writeFileSync(new URL('_redirects', dir), rules.join('\n') + '\n');
        logger.info(`Wrote _headers and _redirects (${rules.length} rules) to ${fileURLToPath(dir)}`);
      },
    },
  };
}
