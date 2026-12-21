import { config, fields, collection, singleton } from '@keystatic/core';
import { blogSingleton, postsCollection } from './src/lib/cms/blog-schema';

// Safe check for process.env in both browser and node environments
const getEnvVar = (key: string): string => {
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    return process.env[key]!;
  }
  try {
    return (import.meta as any).env?.[key] || '';
  } catch {
    return '';
  }
};

const storageMode = (getEnvVar('KEYSTATIC_STORAGE_KIND') as 'local' | 'github' | 'cloud') || 'local';
const repoOwner = getEnvVar('KEYSTATIC_REPO_OWNER');
const repoName = getEnvVar('KEYSTATIC_REPO_NAME');
const cloudProject = getEnvVar('KEYSTATIC_CLOUD_PROJECT');

const BRACKETS = 'Put [square brackets] around the one word that should break out wide.';

/** Images live in src/assets so Astro can resize them. Read them with the Media atom. */
const image = (label: string, folder: 'pages' | 'cases', description?: string) =>
  fields.image({
    label,
    description,
    directory: `src/assets/${folder}`,
    publicPath: `/src/assets/${folder}/`,
  });

const alt = (label = 'Image description') =>
  fields.text({ label, description: 'What is in the photo, for people who cannot see it and for Google.' });

const NEED_OPTIONS = [
  { label: 'Trade fair or event', value: 'fair' },
  { label: 'Monthly social media', value: 'social' },
  { label: 'Shoot or production', value: 'shoot' },
  { label: 'Something else', value: 'other' },
] as const;

export default config({
  storage:
    storageMode === 'github' && repoOwner && repoName
      ? {
          kind: 'github',
          // Keystatic edits the repo's default branch: make `staging` the default
          // branch on GitHub (docs/AGENCY_STANDARDS.md). It has no branch setting.
          repo: `${repoOwner}/${repoName}` as `${string}/${string}`,
        }
      : storageMode === 'cloud'
        ? { kind: 'cloud' }
        : { kind: 'local' },
  ...(cloudProject ? { cloud: { project: cloudProject } } : {}),
  ui: {
    brand: { name: 'Outside The Bock' },
    // The blog is switched off (src/pages/_blog), so its screens stay out of the menu.
    navigation: {
      Content: ['pages', 'cases'],
      Settings: ['siteSettings', 'navigation', 'redirects'],
    },
  },
  collections: {
    pages: collection({
      label: 'Pages',
      slugField: 'slug',
      path: 'src/content/pages/*',
      format: { data: 'json' },
      schema: {
        slug: fields.slug({ name: { label: 'Page name', description: 'Optional. Only shown here in the CMS.' }, slug: { label: 'Page address', description: 'The part after the slash in the URL.' } }),
        title: fields.text({ label: 'Page Title', validation: { isRequired: true } }),
        description: fields.text({ label: 'Meta Description', multiline: true }),
        seo: fields.object(
          {
            schemaType: fields.select({
              label: 'Page Type (structured data)',
              options: [
                { label: 'Web Page', value: 'WebPage' },
                { label: 'About Page', value: 'AboutPage' },
                { label: 'Contact Page', value: 'ContactPage' },
                { label: 'Collection / Listing Page', value: 'CollectionPage' },
                { label: 'FAQ Page', value: 'FAQPage' },
              ],
              defaultValue: 'WebPage',
            }),
            ogImage: fields.text({ label: 'Social Share Image' }),
            noindex: fields.checkbox({ label: 'Hide from search engines', defaultValue: false }),
            faqs: fields.array(
              fields.object({
                question: fields.text({ label: 'Question' }),
                answer: fields.text({ label: 'Answer', multiline: true }),
              }),
              { label: 'FAQ structured data', itemLabel: (props) => props.fields.question.value || 'Question' },
            ),
          },
          { label: 'SEO & Structured Data' },
        ),
        sections: fields.blocks(
          {
            hero: {
              label: 'Hero',
              itemLabel: (props) => `Hero: ${props.fields.lines.elements.map((l) => l.value).join(' ')}`,
              schema: fields.object({
                lines: fields.array(fields.text({ label: 'Line' }), {
                  label: 'Headline lines',
                  description: 'Two to four short lines, stretched to one width. Put [brackets] around the one word that gets a green marker.',
                  itemLabel: (props) => props.value || 'Line',
                }),
                intro: fields.text({ label: 'Intro', multiline: true }),
                ctaText: fields.text({ label: 'Button text' }),
                ctaLink: fields.text({ label: 'Button link' }),
                secondaryText: fields.text({ label: 'Second link text' }),
                secondaryLink: fields.text({ label: 'Second link' }),
                frames: fields.array(fields.object({ image: image('Photo', 'pages'), alt: alt() }), {
                  label: 'Photos',
                  description: 'Landscape photos (3:2). The hero cuts through these once and stops on the last one. On a computer they follow the mouse.',
                  itemLabel: (props) => props.fields.alt.value || 'Photo',
                }),
              }),
            },
            proof: {
              label: 'Proof: view counts',
              schema: fields.object({
                heading: fields.text({ label: 'Heading', description: BRACKETS }),
                intro: fields.text({ label: 'Intro', multiline: true }),
                items: fields.array(
                  fields.object({
                    title: fields.text({ label: 'Title' }),
                    views: fields.integer({ label: 'Views', description: 'The full number, e.g. 5300000.' }),
                    text: fields.text({ label: 'What happened', multiline: true }),
                    link: fields.url({ label: 'Link to the post' }),
                  }),
                  { label: 'Videos', itemLabel: (props) => props.fields.title.value || 'Video' },
                ),
              }),
            },
            feed: {
              label: 'Photo and reel slider',
              schema: fields.object({
                heading: fields.text({ label: 'Heading', description: BRACKETS }),
                linkText: fields.text({ label: 'Link text' }),
                linkUrl: fields.url({ label: 'Link' }),
                items: fields.array(
                  fields.object({
                    image: image('Photo', 'pages', 'A tall photo. For a reel: the cover, shown until the video plays.'),
                    alt: alt(),
                    kind: fields.select({
                      label: 'Type of post',
                      description: 'Sets the label on the slide: "Watch on Instagram" for a reel, "See on Instagram" for a photo.',
                      options: [
                        { label: 'Photo', value: 'photo' },
                        { label: 'Reel or video', value: 'reel' },
                      ],
                      defaultValue: 'photo',
                    }),
                    video: fields.file({
                      label: 'Reel as a video file (optional)',
                      description:
                        'The original MP4, not an Instagram link: Instagram does not let its videos play by themselves on other sites. It plays muted, in a loop. Keep it under about 5 MB, for example the best 10 seconds at 720 x 1280.',
                      directory: 'public/reels',
                      publicPath: '/reels/',
                    }),
                    link: fields.url({ label: 'Link to the Instagram post' }),
                  }),
                  {
                    label: 'Photos and reels',
                    description: 'Six or more works best. The row goes round without end.',
                    itemLabel: (props) => props.fields.alt.value || 'Photo',
                  },
                ),
              }),
            },
            spotlight: {
              label: 'Spotlight (green)',
              schema: fields.object({
                heading: fields.text({ label: 'Heading', description: BRACKETS }),
                body: fields.text({ label: 'Text', multiline: true }),
                ctaText: fields.text({ label: 'Button text' }),
                ctaLink: fields.text({ label: 'Button link' }),
                image: image('Photo', 'pages', 'A tall photo works best.'),
                alt: alt(),
              }),
            },
            work: {
              label: 'Client cases',
              schema: fields.object({
                heading: fields.text({ label: 'Heading', description: BRACKETS }),
                intro: fields.text({ label: 'Intro', multiline: true }),
              }),
            },
            services: {
              label: 'Services',
              schema: fields.object({
                heading: fields.text({ label: 'Heading', description: BRACKETS }),
                intro: fields.text({ label: 'Intro', multiline: true }),
                items: fields.array(
                  fields.object({
                    title: fields.text({ label: 'Title' }),
                    summary: fields.text({ label: 'Summary', multiline: true }),
                    points: fields.array(fields.text({ label: 'Point' }), {
                      label: 'What it includes',
                      itemLabel: (props) => props.value || 'Point',
                    }),
                    image: image('Photo (optional)', 'pages'),
                    alt: alt(),
                    tone: fields.select({
                      label: 'Card colour',
                      options: [
                        { label: 'White', value: 'white' },
                        { label: 'Ink', value: 'ink' },
                        { label: 'Blue', value: 'blue' },
                        { label: 'Grey', value: 'grey' },
                      ],
                      defaultValue: 'white',
                    }),
                  }),
                  { label: 'Services', itemLabel: (props) => props.fields.title.value || 'Service' },
                ),
              }),
            },
            deliverables: {
              label: 'What you get (list)',
              schema: fields.object({
                heading: fields.text({ label: 'Heading', description: BRACKETS }),
                items: fields.array(
                  fields.object({
                    title: fields.text({ label: 'Title' }),
                    text: fields.text({ label: 'Text', multiline: true }),
                  }),
                  { label: 'Items', itemLabel: (props) => props.fields.title.value || 'Item' },
                ),
                image: image('Photo', 'pages'),
                alt: alt(),
              }),
            },
            testimonials: {
              label: 'Client quotes',
              schema: fields.object({
                heading: fields.text({ label: 'Heading', description: BRACKETS }),
                items: fields.array(
                  fields.object({
                    quote: fields.text({ label: 'Quote', multiline: true, description: 'Word for word.' }),
                    author: fields.text({ label: 'Name' }),
                    company: fields.text({ label: 'Company' }),
                    language: fields.select({
                      label: 'Language of the quote',
                      options: [
                        { label: 'English', value: 'en' },
                        { label: 'Dutch', value: 'nl' },
                      ],
                      defaultValue: 'en',
                    }),
                  }),
                  {
                    label: 'Quotes',
                    description: 'The first quote is shown large.',
                    itemLabel: (props) => props.fields.author.value || 'Quote',
                  },
                ),
              }),
            },
            about: {
              label: 'About',
              schema: fields.object({
                heading: fields.text({ label: 'Heading', description: BRACKETS }),
                body: fields.text({ label: 'Text', multiline: true, description: 'Leave an empty line between paragraphs.' }),
                image: image('Photo', 'pages'),
                alt: alt(),
              }),
            },
            contact: {
              label: 'Contact form (green)',
              schema: fields.object({
                heading: fields.text({ label: 'Heading', description: BRACKETS }),
                intro: fields.text({ label: 'Intro', multiline: true }),
                defaultNeed: fields.select({
                  label: 'Preselected option',
                  options: [...NEED_OPTIONS],
                  defaultValue: 'social',
                }),
              }),
            },
            richText: {
              label: 'Plain text',
              schema: fields.object({
                title: fields.text({ label: 'Title' }),
                body: fields.text({ label: 'Body', multiline: true }),
              }),
            },
          },
          { label: 'Page Sections' },
        ),
      },
    }),

    cases: collection({
      label: 'Client cases',
      slugField: 'name',
      path: 'src/content/cases/*',
      format: { data: 'json' },
      columns: ['name', 'industry'],
      previewUrl: '/work/{slug}/',
      schema: {
        name: fields.slug({ name: { label: 'Client', validation: { isRequired: true } } }),
        shortName: fields.text({ label: 'Short name', description: 'Used in the big client list. Max. about 20 letters.' }),
        order: fields.integer({ label: 'Order', description: 'Lowest number comes first.', defaultValue: 10 }),
        industry: fields.text({ label: 'Industry' }),
        services: fields.array(fields.text({ label: 'Service' }), {
          label: 'What we do for them',
          itemLabel: (props) => props.value || 'Service',
        }),
        headline: fields.text({ label: 'Headline', description: BRACKETS, validation: { isRequired: true } }),
        summary: fields.text({
          label: 'Summary',
          description: 'One or two sentences. Also used by Google.',
          multiline: true,
          validation: { isRequired: true },
        }),
        resultValue: fields.text({ label: 'Result', description: 'A real number, e.g. 400,000+.' }),
        resultLabel: fields.text({ label: 'What the result means' }),
        body: fields.text({ label: 'Story', multiline: true, description: 'Leave an empty line between paragraphs.' }),
        cover: image('Cover photo', 'cases'),
        coverAlt: alt('Cover photo description'),
        gallery: fields.array(fields.object({
          image: image('Photo', 'cases'),
          alt: alt(),
          focus: fields.select({
            label: 'Keep in view',
            description: 'The slider cuts the top and bottom off tall photos. Choose Middle when the faces sit halfway down.',
            options: [
              { label: 'Upper part', value: 'upper' },
              { label: 'Middle', value: 'middle' },
            ],
            defaultValue: 'upper',
          }),
        }), {
          label: 'More photos',
          itemLabel: (props) => props.fields.alt.value || 'Photo',
        }),
        videos: fields.array(
          fields.object({
            title: fields.text({ label: 'Title' }),
            vimeoId: fields.text({ label: 'Vimeo number', description: 'The digits in the Vimeo link.' }),
            length: fields.text({ label: 'Length, e.g. 1:01' }),
            portrait: fields.checkbox({ label: 'Vertical video (9:16)', defaultValue: false }),
            poster: image('Still', 'cases'),
          }),
          { label: 'Videos', itemLabel: (props) => props.fields.title.value || 'Video' },
        ),
      },
    }),

    // The blog engine is kept but not published. To turn it on: rename src/pages/_blog
    // to src/pages/blog and add 'posts' and 'blog' to ui.navigation above.
    posts: postsCollection,
  },
  singletons: {
    blog: blogSingleton,
    siteSettings: singleton({
      label: 'Site Settings',
      path: 'src/content/settings/site',
      format: { data: 'json' },
      schema: {
        agencyName: fields.text({ label: 'Website Name', defaultValue: 'Outside The Bock' }),
        tagline: fields.text({ label: 'Tagline' }),
        contactEmail: fields.text({ label: 'Contact Email' }),
        contactPhone: fields.text({ label: 'Phone' }),
        location: fields.text({ label: 'Address' }),
        registration: fields.text({ label: 'KvK number' }),
        siteDescription: fields.text({ label: 'Site Description', multiline: true }),
        defaultOgImage: fields.text({ label: 'Default Social Share Image' }),
        socialProfiles: fields.array(fields.url({ label: 'Profile URL' }), {
          label: 'Social Profiles',
          itemLabel: (props) => props.value || 'Profile',
        }),
      },
    }),
    navigation: singleton({
      label: 'Navigation',
      path: 'src/content/settings/navigation',
      format: { data: 'json' },
      schema: {
        links: fields.array(
          fields.object({
            label: fields.text({ label: 'Label' }),
            href: fields.text({ label: 'Link' }),
          }),
          { label: 'Menu links', itemLabel: (props) => props.fields.label.value || 'Link' },
        ),
        ctaButton: fields.object(
          {
            label: fields.text({ label: 'Label' }),
            href: fields.text({ label: 'Link' }),
          },
          { label: 'Button' },
        ),
      },
    }),
    redirects: singleton({
      label: 'Redirects',
      path: 'src/content/settings/redirects',
      format: { data: 'json' },
      schema: {
        rules: fields.array(
          fields.object({
            from: fields.text({ label: 'From path', validation: { isRequired: true } }),
            to: fields.text({ label: 'To path or URL', validation: { isRequired: true } }),
            permanent: fields.checkbox({ label: 'Permanent (301)', defaultValue: true }),
          }),
          {
            label: 'Redirect rules',
            itemLabel: (props) => (props.fields.from.value || '?') + ' → ' + (props.fields.to.value || '?'),
          },
        ),
      },
    }),
  },
});
