# Gemini AI Prompting & Layout Customization Guide

This project is standardized with **Astro 7**, **Keystatic CMS**, and **Google Gemini AI**.
All page content, section order, and layout styles are stored as structured JSON blocks in `src/content/pages/`. This makes it trivial to prompt Gemini to alter content, switch layouts, reorder section positions, or generate entirely new client landing pages.

---

## 1. Setting Up Your Gemini API Key

Open `.env` in the root of the project:

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY_HERE"
GEMINI_MODEL="gemini-2.5-flash"
```

1. Get your free API key at [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Paste it in place of `YOUR_GEMINI_API_KEY_HERE`.
3. Verify your connection anytime with:
   ```bash
   npm run ai:status
   ```

---

## 2. Three Ways to Prompt and Edit

### Method A: Terminal CLI Copilot (Fastest)

Run `npm run ai:prompt` with your natural language instruction:

```bash
# Reorder section positions
npm run ai:prompt "Move the stats section immediately after the hero, and put testimonials before pricing"

# Change component layout and styling
npm run ai:prompt "Change hero layout to centered with a punchy headline, and change services to a stacked list"

# Rewrite copy for a specific client niche
npm run ai:prompt "Adapt all content on the home page for a boutique AI engineering firm specializing in supply chain logistics"

# Create a brand new page from scratch
node scripts/ai-assistant.mjs --new="fintech-audit" --title="FinTech Platform Audit" "A high-converting audit landing page with hero, 3 audit tiers in pricing, client proof stats, and a consultation CTA"
```

### Method B: In-Browser Floating AI Copilot

When running `npm run dev`, look at the bottom-right corner of your browser:
1. The **Gemini AI Copilot** floating bar shows whether your key is active.
2. Click any of the preset buttons (*"Centered Hero"*, *"Stats to Top"*, *"Stacked Services"*) or type your own custom instruction.
3. Click **Prompt Gemini** (or **Prompt Claude**) — the backend API (`/api/ai/prompt`) updates the Keystatic JSON files and automatically refreshes your browser to show the new layout.

### Method C: Keystatic Visual CMS

Open `http://localhost:4321/keystatic` in your browser:
- **Visual Drag & Drop**: Grab section handles to reorder blocks effortlessly.
- **Form Controls**: Change dropdowns (e.g. switch `split-right` to `centered`), edit text fields, toggle featured badges.
- **Zero Database**: Every change commits directly to your local JSON files.

---

## 3. Supported Section Blocks & Layout Options

Every page is composed of blocks in `sections: [...]`. Gemini knows this schema and can manipulate any of these:

| Section | Identifier | Notable Fields |
|---|---|---|
| **Hero** | `hero` | `lines[]`, `intro`, `ctaText`, `secondaryText`, `frames: [{ image, alt }]` |
| **Proof** | `proof` | `heading`, `intro`, `items: [{ title, views, text, link }]` |
| **Slider** | `feed` | `heading`, `linkText`, `linkUrl`, `items: [{ image, alt, kind, video, link }]` |
| **Spotlight** | `spotlight` | `heading`, `body`, `ctaText`, `ctaLink`, `image`, `alt` |
| **Client cases** | `work` | `heading`, `intro` (the list comes from the `cases` collection) |
| **Services** | `services` | `heading`, `intro`, `items: [{ title, summary, points[], image, alt, tone }]` |
| **What you get** | `deliverables` | `heading`, `items: [{ title, text }]`, `image`, `alt` |
| **Client quotes** | `testimonials` | `heading`, `items: [{ quote, author, company, language }]` |
| **About** | `about` | `heading`, `body`, `image`, `alt` |
| **Contact** | `contact` | `heading`, `intro`, `defaultNeed` |
| **Plain text** | `richText` | `title`, `body` |

Put `[square brackets]` around the word in a heading that should be set extra wide. The headline sizes itself to stay on one line, so short headlines come out bigger.

---

## 4. Example Prompts You Can Copy & Paste

- *"Move the testimonials right after the proof section."*
- *"Make the hero intro one sentence shorter."*
- *"Add a service called Podcasts with four points."*
- *"Create a page for wedding videos with a hero, a list of what you get, and the contact form."*

---

## 5. File Architecture

```
astro-keystatic/
├── .env                         <-- Put your GEMINI_API_KEY here
├── .env.example                 <-- Committed placeholder reference
├── keystatic.config.ts          <-- Keystatic schema (collections & singletons)
├── scripts/
│   └── ai-assistant.mjs         <-- CLI tool for prompting the AI Copilot
├── src/
│   ├── components/
│   │   ├── AiAssistantBar.astro <-- Floating in-browser prompt widget
│   │   ├── Header.astro         <-- Navigation with Keystatic quick-link
│   │   ├── Footer.astro
│   │   ├── SectionRenderer.astro<-- Dynamic block renderer
│   │   └── sections/            <-- Individual section components
│   │       ├── HeroSection.astro
│   │       ├── ServicesSection.astro
│   │       ├── FeaturesSection.astro
│   │       ├── StatsSection.astro
│   │       ├── CaseStudiesSection.astro
│   │       ├── TestimonialsSection.astro
│   │       ├── PricingSection.astro
│   │       ├── CtaSection.astro
│   │       └── RichTextSection.astro
│   ├── content/
│   │   ├── pages/               <-- Structured JSON page content
│   │   │   └── home.json
│   │   └── settings/            <-- Site & navigation singletons
│   │       ├── navigation.json
│   │       └── site.json
│   ├── lib/
│   │   ├── ai/                  <-- Provider layer (gemini.ts, claude.ts) + shared prompt.ts
│   │   └── keystatic.ts         <-- Type-safe Keystatic reader helpers
│   └── pages/
│       ├── index.astro          <-- Renders home page blocks
│       ├── [...slug].astro      <-- Dynamic pages
│       ├── 404.astro
│       └── api/
│           └── gemini/
│               └── prompt.ts    <-- API route for AI modifications
├── docs/                       <-- All long-form docs (index: docs/README.md)
├── AGENTS.md                   <-- AI agent rules
└── README.md
```
