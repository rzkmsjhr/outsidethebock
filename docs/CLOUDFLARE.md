# Hosting on Cloudflare

The live site runs on **Cloudflare Workers static assets**: the pages are built once and served as plain files. A small Worker (`cloudflare/worker.ts`) handles only the slider videos in `/reels/`, because Safari needs video sent in parts and Cloudflare's static files don't do that.

## What runs where

| Part | On Cloudflare |
|---|---|
| Pages, images, fonts, sitemap, robots.txt | Yes, as static files |
| Security headers | Yes, from `_headers` (written at build time) |
| Redirects from Keystatic | Yes, from `_redirects` (written at build time) |
| Slider videos | Yes, through the Worker |
| Keystatic (`/keystatic`) and the AI Copilot | **No.** They need a Node server and return 404 here |

To change content, run `npm run dev`, edit at `http://localhost:4321/keystatic`, then commit and push. The site changes after the next deploy.

## Files

| File | What it does |
|---|---|
| `wrangler.jsonc` | Project name, folder to upload, which addresses use the Worker |
| `cloudflare/worker.ts` | Sends the videos in parts (HTTP 206) |
| `src/integrations/cloudflare-files.ts` | Writes `_headers` and `_redirects` |
| `scripts/build-cloudflare.mjs` | Production build with the live site's settings, whatever is in `.env` |

## Commands

| Command | What it does |
|---|---|
| `npm run preview:cloudflare` | Builds the site and runs it locally the way Cloudflare does |
| `npm run deploy` | Builds the site and puts it live from this computer |

## Deploy from GitHub (recommended)

Every push to `master` then goes live by itself.

1. In the Cloudflare dashboard, go to **Workers & Pages**, create an application and import the GitHub repository.
2. Use these settings:

   | Setting | Value |
   |---|---|
   | Project name | `outside-the-bock` (must match `name` in `wrangler.jsonc`) |
   | Production branch | `master` (Cloudflare suggests `main`) |
   | Build command | `npm run build:cloudflare` |
   | Deploy command | `npx wrangler deploy` |

3. Deploy, then check the site on its `workers.dev` address. Search engines can index that address too, so turn it off once the real domain works (see below).

The Node version comes from `.nvmrc`. No variables are required. Optional ones go under **Settings > Build > Build variables and secrets**, because the site reads them while building: `PUBLIC_GA_ID`, `PUBLIC_COOKIEYES_ID`, `PUBLIC_GSC_VERIFICATION`, and `SITE_URL` if the address is not `https://www.outsidethebock.nl`.

## Deploy from this computer

```bash
npx wrangler login
npm run deploy
```

`npx wrangler login` opens the browser once to connect your Cloudflare account.

## Connect the domain

Do this only when the new site may replace the current one.

1. Add `outsidethebock.nl` to the Cloudflare account. **Before changing the nameservers, compare the DNS records Cloudflare found with those at the current provider, especially the mail records (MX, SPF, DKIM, DMARC).** A missing mail record stops the client's email.
2. Change the nameservers at the domain's registrar to the two Cloudflare gives you.
3. In the Worker, under **Settings > Domains & Routes**, add `www.outsidethebock.nl` as a custom domain. An existing DNS record for `www` has to be removed first.
4. Send `outsidethebock.nl` to `https://www.outsidethebock.nl` with a redirect rule in the domain's settings.
5. When the real domain works, turn off the `workers.dev` address: set `"workers_dev": false` in `wrangler.jsonc` and deploy. Otherwise Google can find the same site at two addresses.

## Limits

- One file can be at most **25 MiB**. Keep slider videos well below that.
- Requests for static files are free. Video requests use the Worker and count towards the plan's Worker requests.
- One `_headers` line can be at most 2,000 characters. The build stops with a clear error if the security policy gets longer.
