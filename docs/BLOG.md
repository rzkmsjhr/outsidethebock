# Blog

> Switched off for Outside The Bock: the routes are in `src/pages/_blog`. To turn it on, rename that folder to `src/pages/blog` and add `posts` and `blog` to `ui.navigation` in `keystatic.config.ts`.

An example blog built on a Keystatic collection. Use it as is, restyle it, or copy the pattern for other collections (news, jobs, case studies).

## Where things live

| What | Where |
|---|---|
| Posts | `src/content/posts/<slug>.mdoc`: YAML frontmatter plus a Markdoc body. Edited in Keystatic under **Blog Posts**. |
| Overview copy | `src/content/settings/blog.json`. Keystatic → **Blog Overview**. |
| Schema | `src/lib/cms/blog-schema.ts`. Shared by `keystatic.config.ts` and the blank config from `reset:blank`. |
| Data helpers | `src/lib/blog.ts`: `getAllPosts()`, `getPost()`, `relatedPosts()`, `renderPost()`, categories. Pages read posts only through these. |
| Routes | `src/pages/blog/index.astro`, `blog/[slug].astro`, `blog/category/[category].astro`, `blog/rss.xml.ts` |
| Components | `atoms/Prose`, `molecules/PostCard`, `molecules/PostMeta`, `organisms/BlogIndex` |

## URLs

| URL | Page |
|---|---|
| `/blog/` | Overview: category filters, the newest featured post large, then a grid |
| `/blog/category/<category>/` | Same listing filtered to one category. Built only for categories with posts. |
| `/blog/<slug>/` | Single post: header, "On this page" contents (3+ H2s), body, tags, older/newer links, related posts |
| `/blog/rss.xml` | RSS 2.0 feed, linked from every blog page's `<head>` |

## Post fields

Title and URL slug, excerpt (also the meta description, max 220 characters), publish date, last updated, category, tags, author name and role, optional cover image (stored in `public/images/blog/`), and three switches:

- **Featured:** the newest featured post is shown large at the top of `/blog/`.
- **Draft:** visible on staging and in dev, with a "Draft" badge. Never built on production, and left out of the sitemap, RSS, and llms.txt.
- **Hide from search engines:** `noindex`, and left out of the sitemap, RSS, and llms.txt.

To add a category, add it to the `category` options in `blog-schema.ts` and to `CATEGORIES` in `src/lib/blog.ts`.

## Rendering and SEO

- Posts are prerendered at build time like every content page. On staging (`ENABLE_AI_COPILOT=true`) they render on request, so edits and drafts show without a rebuild.
- The body is Markdoc rendered to HTML. Markdoc doesn't pass raw HTML through, so CMS text can't inject markup or scripts. A `#` heading in the body becomes an H2 (the post title is the only H1), and every heading gets an `id` for anchor links.
- Each post outputs `og:type=article`, `article:*` meta tags, and `BlogPosting` JSON-LD linked to the site's Organization, with a Home › Blog › Category › Post breadcrumb.
- The body is styled by `atoms/Prose` with `@tailwindcss/typography` (`prose prose-lg`), colored through the `prose-tokens` utility in `src/styles/global.css`.
- Reading time assumes 225 words per minute.
- The AI Copilot bar doesn't appear on blog pages: it edits `pages` entries only.

## Not included

Pagination (add it once there are more than ~12 posts, with Astro's `paginate()`), search, comments, and author pages.
