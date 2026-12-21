import { createReader } from '@keystatic/core/reader';
import keystaticConfig from '../../keystatic.config';

export const reader = createReader(process.cwd(), keystaticConfig);

export type PageSection = {
  discriminant:
    | 'hero'
    | 'proof'
    | 'feed'
    | 'spotlight'
    | 'work'
    | 'services'
    | 'deliverables'
    | 'testimonials'
    | 'about'
    | 'contact'
    | 'richText';
  value: Record<string, any>;
};

export type PageData = {
  slug: string;
  title: string;
  description?: string;
  sections?: PageSection[];
};

export async function getPage(slug: string) {
  try {
    const page = await reader.collections.pages.read(slug);
    return page;
  } catch (error) {
    console.error(`Error reading page ${slug}:`, error);
    return null;
  }
}

export async function getAllPages() {
  try {
    const pages = await reader.collections.pages.all();
    return pages;
  } catch (error) {
    console.error('Error reading all pages:', error);
    return [];
  }
}

/** Client cases in the order set in the CMS. */
export async function getCases() {
  try {
    const cases = await reader.collections.cases.all();
    return cases.sort((a, b) => (a.entry.order ?? 99) - (b.entry.order ?? 99));
  } catch (error) {
    console.error('Error reading cases:', error);
    return [];
  }
}

export async function getSiteSettings() {
  try {
    const settings = await reader.singletons.siteSettings.read();
    return settings;
  } catch (error) {
    console.error('Error reading site settings:', error);
    return null;
  }
}

export async function getBlogSettings() {
  try {
    return await reader.singletons.blog.read();
  } catch (error) {
    console.error('Error reading blog settings:', error);
    return null;
  }
}

export async function getNavigation() {
  try {
    const nav = await reader.singletons.navigation.read();
    return nav;
  } catch (error) {
    console.error('Error reading navigation:', error);
    return null;
  }
}

type PageEntry = NonNullable<Awaited<ReturnType<typeof getPage>>>;

/** Maps a Keystatic page entry to the SEO props that <Layout> accepts. */
export function pageSeoProps(page: PageEntry) {
  const seo = page.seo;
  return {
    title: page.title,
    description: page.description || undefined,
    image: seo?.ogImage || undefined,
    noindex: seo?.noindex ?? false,
    schemaType: seo?.schemaType ?? 'WebPage',
    faqs: (seo?.faqs ?? []).map((f) => ({ question: f.question, answer: f.answer })),
  };
}
