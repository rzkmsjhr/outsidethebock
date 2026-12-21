// @ts-check
import fs from 'node:fs';
import { defineConfig, envField } from 'astro/config';
import react from '@astrojs/react';
import keystatic from '@keystatic/astro';
import node from '@astrojs/node';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import staticSecurityHeaders from './src/integrations/static-headers.ts';
import obfuscateClasses from './src/integrations/obfuscate-classes.ts';
import cloudflareFiles from './src/integrations/cloudflare-files.ts';

// Read .env (Node >= 20.12). Real environment variables take precedence.
try {
  process.loadEnvFile();
} catch {
  // no .env file
}
const copilotEnabled = ['true', '1'].includes(process.env.ENABLE_AI_COPILOT ?? '');

// Public origin of the deployment, e.g. https://client.com. Used for canonical
// URLs, the sitemap, robots.txt, llms.txt and JSON-LD.
const siteUrl = process.env.SITE_URL?.trim() || undefined;
if (!siteUrl) {
  console.warn('[agency] SITE_URL is not set: canonical URLs fall back to localhost and no sitemap is generated.');
}

// Same rule as src/lib/site.ts getSiteEnv(), evaluated at build time.
const isProductionBuild = process.env.SITE_ENV ? process.env.SITE_ENV === 'production' : !copilotEnabled;

/**
 * Registers the secret CMS entry path (CMS_PATH, e.g. /studio-8f3k2q) as an exact
 * on-demand route. Keystatic itself stays at /keystatic, where the middleware hides
 * it until the visitor has come through this path. See docs/SECURITY.md.
 * @returns {import('astro').AstroIntegration}
 */
const cmsGateRoute = () => ({
  name: 'agency:cms-gate',
  hooks: {
    'astro:config:setup': ({ injectRoute, logger }) => {
      const raw = process.env.CMS_PATH?.trim();
      if (!raw) return;
      const pattern = '/' + raw.replace(/^\/+|\/+$/g, '');
      if (!/^\/[A-Za-z0-9._~-]{8,}$/.test(pattern) || /^\/(keystatic|api|_astro|_image)/.test(pattern)) {
        logger.error('CMS_PATH must be one URL-safe path segment of 8+ characters, e.g. /studio-8f3k2q. Ignoring it.');
        return;
      }
      injectRoute({ pattern, entrypoint: './src/integrations/cms-gate-endpoint.ts', prerender: false });
    },
  },
});

// Content pages built from src/content/pages/*.json, cases/*.json and posts/*.mdoc.
// The blog routes only exist when src/pages/_blog is renamed back to src/pages/blog.
const CONTENT_ROUTES = new Set([
  'src/pages/index.astro',
  'src/pages/[...slug].astro',
  'src/pages/work/[slug].astro',
  'src/pages/blog/index.astro',
  'src/pages/blog/[slug].astro',
  'src/pages/blog/category/[category].astro',
]);

/**
 * Static by default. When ENABLE_AI_COPILOT is on (staging), render the content
 * pages on demand instead, so Copilot and Keystatic edits show without a rebuild.
 * @returns {import('astro').AstroIntegration}
 */
const contentRenderMode = () => ({
  name: 'agency:content-render-mode',
  hooks: {
    'astro:route:setup': ({ route }) => {
      if (copilotEnabled && CONTENT_ROUTES.has(route.component)) {
        route.prerender = false;
      }
    },
  },
});

/**
 * Redirects managed in Keystatic (Settings → Redirects), stored in
 * src/content/settings/redirects.json. Applied at build time.
 * @returns {Record<string, { status: 301 | 302 | 307 | 308; destination: string }>}
 */
function loadRedirects() {
  const file = new URL('./src/content/settings/redirects.json', import.meta.url);
  if (!fs.existsSync(file)) return {};
  /** @type {{ rules?: Array<{ from?: string; to?: string; permanent?: boolean }> }} */
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  /** @type {Record<string, { status: 301 | 302; destination: string }>} */
  const redirects = {};
  for (const rule of data.rules ?? []) {
    const from = rule.from?.trim();
    const to = rule.to?.trim();
    if (!from?.startsWith('/') || !to || from === to) {
      console.warn(`[agency] Skipping invalid redirect: ${JSON.stringify(rule)}`);
      continue;
    }
    redirects[from] = { status: rule.permanent === false ? 302 : 301, destination: to };
  }
  return redirects;
}

/**
 * Pages ticked "Hide from search engines" in Keystatic. They are left out of the sitemap.
 * @returns {Set<string>} URL paths such as "/thank-you"
 */
function loadNoindexPaths() {
  const dir = new URL('./src/content/pages/', import.meta.url);
  const paths = new Set();
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.json')) continue;
    const page = JSON.parse(fs.readFileSync(new URL(file, dir), 'utf8'));
    if (page.seo?.noindex) {
      const slug = file.replace(/\.json$/, '');
      paths.add(slug === 'home' ? '/' : `/${slug}`);
    }
  }
  // Blog posts: frontmatter `noindex: true` (drafts are never built on production).
  const postsDir = new URL('./src/content/posts/', import.meta.url);
  if (fs.existsSync(postsDir)) {
    for (const file of fs.readdirSync(postsDir)) {
      if (!file.endsWith('.mdoc')) continue;
      const frontmatter = fs.readFileSync(new URL(file, postsDir), 'utf8').split(/^---$/m)[1] ?? '';
      if (/^noindex:\s*true\s*$/m.test(frontmatter)) paths.add(`/blog/${file.replace(/\.mdoc$/, '')}`);
    }
  }
  return paths;
}
const noindexPaths = loadNoindexPaths();

// https://astro.build/config
export default defineConfig({
  site: siteUrl,
  // Prerender everything by default. Routes that need a server
  // (/api/*, /keystatic) opt out with `export const prerender = false`.
  output: 'static',
  adapter: node({
    mode: 'standalone',
    // Serve the security headers from dist/_headers.json for prerendered pages.
    staticHeaders: true,
  }),
  redirects: loadRedirects(),
  integrations: [
    react(),
    keystatic(),
    contentRenderMode(),
    cmsGateRoute(),
    // T15: short class names in production builds. Runs before the headers step;
    // it never changes scripts, so CSP hashes are unaffected. OBFUSCATE_CLASSES=false turns it off.
    obfuscateClasses({
      enabled: !copilotEnabled && process.env.OBFUSCATE_CLASSES !== 'false',
      // tailwindcss-obfuscator options (applied after rendering, see the integration).
      obfuscator: {
        prefix: '',
        randomLength: 4,
        content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
        // prose: typography plugin · note-content: CMS note blocks · cky-: CookieYes banner
        exclude: [/^prose/, /^not-prose/, /^note-content/, /^cky-/],
      },
    }),
    staticSecurityHeaders({ production: isProductionBuild, https: !!siteUrl?.startsWith('https:') }),
    // _headers and _redirects for Cloudflare. Not on staging: its pages need a Node server.
    cloudflareFiles({ enabled: !copilotEnabled }),
    sitemap({
      filter: (page) => {
        const path = new URL(page).pathname.replace(/\/$/, '') || '/';
        return !/^\/(keystatic|api)(\/|$)|^\/404$/.test(path) && !noindexPaths.has(path);
      },
    }),
  ],
  env: {
    // Typed, validated environment variables. Import them from 'astro:env/server'
    // or 'astro:env/client'. All are optional, and features switch off when unset.
    schema: {
      SITE_URL: envField.string({ context: 'server', access: 'public', optional: true, url: true }),
      SITE_ENV: envField.enum({
        context: 'server',
        access: 'public',
        optional: true,
        values: ['production', 'staging', 'development'],
      }),
      PUBLIC_GA_ID: envField.string({ context: 'client', access: 'public', optional: true, startsWith: 'G-' }),
      PUBLIC_COOKIEYES_ID: envField.string({ context: 'client', access: 'public', optional: true }),
      PUBLIC_GSC_VERIFICATION: envField.string({ context: 'client', access: 'public', optional: true }),
      // Security (see docs/SECURITY.md)
      CMS_PATH: envField.string({ context: 'server', access: 'secret', optional: true }),
      PUBLIC_TURNSTILE_SITE_KEY: envField.string({ context: 'client', access: 'public', optional: true }),
      TURNSTILE_SECRET_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
