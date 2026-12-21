/**
 * RSS 2.0 feed of published posts at /blog/rss.xml. Built at build time with the posts.
 */
import type { APIRoute } from 'astro';
import { BLOG_PATH, getAllPosts } from '../../lib/blog';
import { getBlogSettings, getSiteSettings } from '../../lib/keystatic';
import { absoluteUrl } from '../../lib/site';

const xml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

export const GET: APIRoute = async ({ site }) => {
  const [posts, blog, settings] = await Promise.all([getAllPosts(), getBlogSettings(), getSiteSettings()]);
  const title = blog?.seoTitle || `${settings?.agencyName || 'Blog'}`;
  const items = posts
    .filter((p) => !p.draft && !p.noindex)
    .map((p) => {
      const url = absoluteUrl(p.url, site);
      return [
        '<item>',
        `<title>${xml(p.title)}</title>`,
        `<link>${xml(url)}</link>`,
        `<guid isPermaLink="true">${xml(url)}</guid>`,
        `<description>${xml(p.excerpt)}</description>`,
        p.publishedAt && `<pubDate>${new Date(`${p.publishedAt}T00:00:00Z`).toUTCString()}</pubDate>`,
        `<category>${xml(p.categoryLabel)}</category>`,
        '</item>',
      ]
        .filter(Boolean)
        .join('');
    });

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0"><channel>',
    `<title>${xml(title)}</title>`,
    `<link>${xml(absoluteUrl(BLOG_PATH, site))}</link>`,
    `<description>${xml(blog?.intro || settings?.siteDescription || '')}</description>`,
    '<language>en</language>',
    ...items,
    '</channel></rss>',
  ].join('\n');

  return new Response(body, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
