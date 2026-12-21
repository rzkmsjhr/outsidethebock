/**
 * `npm run build:cloudflare`: the production build with the live site's settings, so a
 * deploy never depends on what is in someone's .env. Used by `npm run deploy` and by
 * Cloudflare's own builds. SITE_URL can be overridden with an environment variable.
 */
import { spawnSync } from 'node:child_process';

const env = {
  ...process.env,
  SITE_URL: process.env.SITE_URL || 'https://www.outsidethebock.nl',
  SITE_ENV: 'production',
  ENABLE_AI_COPILOT: 'false',
};
console.log(`[cloudflare] Building for ${env.SITE_URL}`);
const { status } = spawnSync('npm run build', { stdio: 'inherit', shell: true, env });
process.exit(status ?? 1);
