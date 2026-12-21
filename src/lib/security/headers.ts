/**
 * Security headers and Content-Security-Policy.
 *
 * Pure functions with no Astro imports. They are shared by:
 *   - src/middleware.ts                      → responses rendered on request (API, CMS, staging pages)
 *   - src/integrations/static-headers.ts     → prerendered pages (written to _headers.json at build
 *                                               time and served by @astrojs/node `staticHeaders`)
 *
 * Script policy is strict: 'self' plus the exact SHA-256 hash of every inline script
 * on the page, plus only the third-party hosts that are actually configured. Styles
 * allow 'unsafe-inline' because the CookieYes banner injects inline styles. Inline
 * styles cannot run code.
 */
import { createHash } from 'node:crypto';

export type ResponseKind = 'page' | 'cms' | 'api';

export interface SecurityOptions {
  kind: ResponseKind;
  /** 'sha256-…' sources for the inline scripts of this exact HTML document. */
  scriptHashes?: string[];
  /** HSTS and upgrade-insecure-requests are added only for production over HTTPS. */
  production: boolean;
  https: boolean;
  /** Dev server: skip the CSP (Vite injects HMR scripts). The other headers still apply. */
  dev?: boolean;
  thirdParty: {
    googleAnalytics: boolean;
    cookieYes: boolean;
    turnstile: boolean;
  };
}

const JS_TYPES = new Set(['', 'module', 'text/javascript', 'application/javascript']);

/** SHA-256 CSP sources for every executable inline <script> in an HTML document. */
export function inlineScriptHashes(html: string): string[] {
  const hashes = new Set<string>();
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = match[1] ?? '';
    if (/\bsrc\s*=/i.test(attrs)) continue;
    const type = /\btype\s*=\s*["']?([^"'\s>]+)/i.exec(attrs)?.[1]?.toLowerCase() ?? '';
    if (!JS_TYPES.has(type)) continue; // JSON-LD and other data blocks never execute
    const body = match[2] ?? '';
    hashes.add(`'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`);
  }
  return [...hashes];
}

function pageCsp(o: SecurityOptions): string {
  const { googleAnalytics: ga, cookieYes: cy, turnstile: ts } = o.thirdParty;
  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    'script-src': [
      "'self'",
      ...(o.scriptHashes ?? []),
      ...(ga ? ['https://www.googletagmanager.com'] : []),
      ...(cy ? ['https://cdn-cookieyes.com'] : []),
      ...(ts ? ['https://challenges.cloudflare.com'] : []),
    ],
    'style-src': ["'self'", "'unsafe-inline'"],
    'font-src': ["'self'", 'data:'],
    'img-src': ["'self'", 'data:', 'blob:', 'https:'],
    'connect-src': [
      "'self'",
      ...(ga ? ['https://*.google-analytics.com', 'https://*.analytics.google.com', 'https://*.googletagmanager.com'] : []),
      ...(cy ? ['https://*.cookieyes.com', 'https://cdn-cookieyes.com'] : []),
    ],
    // Vimeo: the case videos (VideoFacade.astro) open its player after a click.
    'frame-src': ['https://player.vimeo.com', ...(ts ? ['https://challenges.cloudflare.com'] : [])],
    'frame-ancestors': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'object-src': ["'none'"],
  };
  const parts = Object.entries(directives).map(([k, v]) => `${k} ${v.join(' ')}`);
  if (o.production && o.https) parts.push('upgrade-insecure-requests');
  return parts.join('; ');
}

/**
 * The Keystatic admin is a large React app with runtime-injected styles and scripts,
 * and it sits behind GitHub auth and the CMS gate. Its CSP blocks framing, plugins,
 * and base-tag hijacking, but doesn't restrict scripts, so a Keystatic update can't
 * silently break the editor.
 */
const CMS_CSP = "frame-ancestors 'none'; base-uri 'self'; object-src 'none'";

const API_CSP = "default-src 'none'; frame-ancestors 'none'";

export function securityHeaders(o: SecurityOptions): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
    'Cross-Origin-Opener-Policy': o.kind === 'cms' ? 'same-origin-allow-popups' : 'same-origin',
  };

  if (!o.dev) {
    headers['Content-Security-Policy'] = o.kind === 'page' ? pageCsp(o) : o.kind === 'cms' ? CMS_CSP : API_CSP;
  }

  if (o.production && o.https) {
    // No includeSubDomains by default: a client's other subdomains may not serve HTTPS.
    // Add "; includeSubDomains; preload" per project once every subdomain is HTTPS.
    headers['Strict-Transport-Security'] = 'max-age=31536000';
  }

  if (o.kind === 'cms') headers['X-Robots-Tag'] = 'noindex, nofollow';
  return headers;
}

/** Reads third-party flags from env vars (works in both the build step and the server). */
export function thirdPartyFromEnv(env: Record<string, string | undefined>): SecurityOptions['thirdParty'] {
  return {
    googleAnalytics: /^G-[A-Z0-9]+$/.test(env.PUBLIC_GA_ID ?? ''),
    cookieYes: /^[a-zA-Z0-9]+$/.test(env.PUBLIC_COOKIEYES_ID ?? ''),
    turnstile: !!env.PUBLIC_TURNSTILE_SITE_KEY,
  };
}
