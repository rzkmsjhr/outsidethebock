/**
 * Builds /llms.txt and /llms-full.txt (https://llmstxt.org) from the Keystatic
 * page JSON, so AI assistants and answer engines get a clean, link-rich summary of
 * the site (GEO). Pages marked noindex are left out.
 */
import { getAllPages, getCases, getSiteSettings } from '../keystatic';
import { getAllPosts, postMarkdown } from '../blog';
import { plainText } from '../breakout';
import { absoluteUrl } from '../site';

type Value = Record<string, unknown>;

const HEADING_KEYS = ['heading', 'title'];
const TEXT_KEYS = ['intro', 'subtitle', 'description', 'body'];
const ITEM_TITLE_KEYS = ['title', 'name', 'client', 'label', 'question'];
const ITEM_SKIP_KEYS = new Set(['link', 'ctaLink', 'href', 'isPopular', 'ctaLabel', 'image', 'alt', 'tone', 'language']);

/** Text of a field: headline brackets removed, lists joined. */
const str = (v: unknown): string =>
  typeof v === 'string' ? plainText(v).trim() : Array.isArray(v) && v.every((x) => typeof x === 'string') ? v.join(', ') : '';

/** One line of plain text (no markdown structure) for list items and link descriptions. */
const oneLine = (v: string) => v.replace(/\s+/g, ' ').trim();

function itemToBullet(item: Value): string | undefined {
  const titleKey = ITEM_TITLE_KEYS.find((k) => str(item[k]));
  const title = titleKey ? str(item[titleKey]) : '';
  const rest = Object.entries(item)
    .filter(([k, v]) => k !== titleKey && !ITEM_SKIP_KEYS.has(k) && str(v))
    .map(([, v]) => oneLine(str(v)));
  if (typeof item.views === 'number') rest.unshift(`${item.views.toLocaleString('en')} views`);
  if (!title && rest.length === 0) return undefined;
  if ('quote' in item && str(item.quote)) {
    return `- "${oneLine(str(item.quote))}" (${[item.author, item.role, item.company].map(str).filter(Boolean).join(', ')})`;
  }
  return `- ${title ? `**${oneLine(title)}**` : ''}${title && rest.length ? ': ' : ''}${rest.join(' · ')}`;
}

/** Converts one section block to markdown. Works for any section shape, including new ones. */
export function sectionToMarkdown(section: { discriminant: string; value: Value }): string {
  const v = section.value ?? {};
  const lines: string[] = [];
  const heroLines = Array.isArray(v.lines) ? plainText((v.lines as string[]).join(' ')) : '';
  const heading = HEADING_KEYS.map((k) => str(v[k])).find(Boolean) || heroLines;
  if (heading) lines.push(`## ${oneLine(heading)}`, '');
  for (const key of TEXT_KEYS) {
    const text = str(v[key]);
    if (text && text !== heading) lines.push(text, '');
  }
  for (const value of Object.values(v)) {
    if (Array.isArray(value) && value.length && typeof value[0] === 'object') {
      const bullets = (value as Value[]).map(itemToBullet).filter(Boolean);
      if (bullets.length) lines.push(...(bullets as string[]), '');
    }
  }
  return lines.join('\n').trim();
}

/** Published posts that search engines may index (drafts never reach production builds). */
async function indexablePosts() {
  return (await getAllPosts()).filter((p) => !p.draft && !p.noindex);
}

async function indexablePages() {
  const pages = await getAllPages();
  return pages
    .filter(({ entry }) => !entry.seo?.noindex)
    .sort((a, b) => (a.slug === 'home' ? -1 : b.slug === 'home' ? 1 : a.slug.localeCompare(b.slug)));
}

// Trailing slash matches Astro's default directory build format and the canonical URLs.
const pagePath = (slug: string) => (slug === 'home' ? '/' : `/${slug}/`);

export async function buildLlmsTxt(site: URL | undefined): Promise<string> {
  const settings = await getSiteSettings();
  const pages = await indexablePages();
  const name = settings?.agencyName || 'Website';
  const summary = settings?.siteDescription || settings?.tagline || '';

  const lines = [`# ${name}`, ''];
  if (summary) lines.push(`> ${oneLine(summary)}`, '');
  const contact = [
    settings?.contactEmail && `Email: ${settings.contactEmail}`,
    settings?.contactPhone && `Phone: ${settings.contactPhone}`,
    settings?.location && `Location: ${settings.location}`,
  ].filter(Boolean);
  if (contact.length) lines.push(contact.join(' · '), '');

  lines.push('## Pages', '');
  for (const { slug, entry } of pages) {
    const desc = entry.description ? `: ${oneLine(entry.description)}` : '';
    lines.push(`- [${oneLine(entry.title)}](${absoluteUrl(pagePath(slug), site)})${desc}`);
  }
  const cases = await getCases();
  if (cases.length) {
    lines.push('', '## Client cases', '');
    for (const { slug, entry } of cases) {
      lines.push(`- [${oneLine(entry.name)}](${absoluteUrl(`/work/${slug}/`, site)}): ${oneLine(entry.summary)}`);
    }
  }
  const posts = await indexablePosts();
  if (posts.length) {
    lines.push('', '## Blog', '');
    for (const post of posts) {
      lines.push(`- [${oneLine(post.title)}](${absoluteUrl(post.url, site)}): ${oneLine(post.excerpt)}`);
    }
  }
  lines.push('', '## Optional', '', `- [Full page content](${absoluteUrl('/llms-full.txt', site)}): every page and client case as markdown`);
  return lines.join('\n') + '\n';
}

export async function buildLlmsFullTxt(site: URL | undefined): Promise<string> {
  const settings = await getSiteSettings();
  const pages = await indexablePages();
  const name = settings?.agencyName || 'Website';

  const out = [`# ${name}: full content`, ''];
  if (settings?.siteDescription) out.push(`> ${oneLine(settings.siteDescription)}`, '');
  for (const { slug, entry } of pages) {
    out.push('---', '', `# ${oneLine(entry.title)}`, '', `URL: ${absoluteUrl(pagePath(slug), site)}`, '');
    if (entry.description) out.push(entry.description, '');
    for (const section of (entry.sections ?? []) as unknown as Array<{ discriminant: string; value: Value }>) {
      const md = sectionToMarkdown(section);
      if (md) out.push(md, '');
    }
  }
  for (const { slug, entry } of await getCases()) {
    out.push('---', '', `# ${oneLine(entry.name)}`, '', `URL: ${absoluteUrl(`/work/${slug}/`, site)}`, '', entry.summary, '');
    if (entry.resultValue) out.push(`Result: ${entry.resultValue} ${entry.resultLabel}`, '');
    if (entry.body) out.push(entry.body, '');
  }
  for (const post of await indexablePosts()) {
    out.push('---', '', `# ${oneLine(post.title)}`, '', `URL: ${absoluteUrl(post.url, site)}`);
    out.push(`Published: ${post.publishedAt}${post.author.name ? ` · ${post.author.name}` : ''} · ${post.categoryLabel}`, '');
    out.push(post.excerpt, '', await postMarkdown(post), '');
  }
  return out.join('\n').trim() + '\n';
}
