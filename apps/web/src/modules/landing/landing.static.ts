import {
  ATTRIBUTION,
  CAPABILITIES,
  COMPARISON,
  CONTACT,
  FAQ,
  FACTS,
  FINAL_CTA,
  HERO,
  INTEGRATIONS,
  PRECISION,
  SITE,
  SPEC_GROUPS,
  SPECS_SECTION,
  STEPS,
  STYLES,
  USE_CASES,
} from './landing.content';

/**
 * Build-time renderers for everything that must exist without running the app's JavaScript:
 * head tags, structured data, a semantic HTML fallback and /llms.txt. Pure string functions,
 * wired into the build by the `landing-static` plugin in vite.config.ts.
 */

const HTML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => HTML_ESCAPES[c]!);

const abs = (path: string) => new URL(path, SITE.url).toString();
const editorUrl = abs(SITE.editorPath);

export interface HeadTag {
  tag: 'title' | 'meta' | 'link' | 'script';
  attrs?: Record<string, string>;
  children?: string;
}

/** Title, description, canonical, Open Graph, Twitter card and JSON-LD. */
export function renderHeadTags(): HeadTag[] {
  const meta = (key: 'name' | 'property', id: string, content: string): HeadTag => ({
    tag: 'meta',
    attrs: { [key]: id, content },
  });
  return [
    { tag: 'title', children: escapeHtml(SITE.title) },
    meta('name', 'description', SITE.description),
    meta('name', 'keywords', SITE.keywords),
    meta('name', 'theme-color', SITE.themeColor),
    { tag: 'link', attrs: { rel: 'canonical', href: abs('/') } },
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', SITE.name),
    meta('property', 'og:url', abs('/')),
    meta('property', 'og:title', SITE.title),
    meta('property', 'og:description', SITE.description),
    meta('property', 'og:image', abs(SITE.ogImage)),
    meta('property', 'og:image:width', '1200'),
    meta('property', 'og:image:height', '630'),
    meta('property', 'og:image:alt', SITE.ogImageAlt),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', SITE.title),
    meta('name', 'twitter:description', SITE.description),
    meta('name', 'twitter:image', abs(SITE.ogImage)),
    meta('name', 'twitter:image:alt', SITE.ogImageAlt),
    { tag: 'script', attrs: { type: 'application/ld+json' }, children: renderJsonLd() },
  ];
}

/**
 * schema.org graph. `<` is escaped so the JSON can never close its own script tag.
 * Deliberately no offers, ratings or reviews: the page has none to show.
 */
export function renderJsonLd(): string {
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${abs('/')}#website`,
        url: abs('/'),
        name: SITE.name,
        alternateName: ['Offline Tiles', 'Offline Map Generator', 'Offline MBTiles'],
        description: SITE.description,
        keywords: SITE.keywords,
        inLanguage: 'en',
      },
      {
        '@type': 'WebApplication',
        '@id': `${abs('/')}#app`,
        name: SITE.name,
        alternateName: ['Offline tiles generator', 'Offline map generator', 'MBTiles generator'],
        url: editorUrl,
        description: SITE.description,
        keywords: SITE.keywords,
        image: abs(SITE.ogImage),
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        browserRequirements: 'Requires JavaScript and WebGL.',
        featureList: CAPABILITIES.items.map((f) => `${f.title}: ${f.body}`),
      },
      {
        '@type': 'HowTo',
        '@id': `${abs('/')}#how-it-works`,
        name: `How to make an offline map without internet with ${SITE.name}`,
        description: 'Generate offline tiles as an MBTiles file you can use without a network connection.',
        step: STEPS.items.map((s, i) => ({
          '@type': 'HowToStep',
          position: i + 1,
          name: s.title,
          text: s.body,
          url: editorUrl,
        })),
      },
      {
        '@type': 'FAQPage',
        '@id': `${abs('/')}#faq`,
        mainEntity: FAQ.items.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: { '@type': 'Answer', text: item.a },
        })),
      },
      {
        '@type': 'ItemList',
        '@id': `${abs('/')}#use-cases`,
        name: `${USE_CASES.headline} ${USE_CASES.headlineAccent}`,
        itemListElement: USE_CASES.items.map((u, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: u.title,
          description: u.body,
        })),
      },
    ],
  };
  return JSON.stringify(graph).replace(/</g, '\\u003c');
}

/**
 * Plain semantic version of the landing page, placed inside #root. React replaces it on mount;
 * it is what no-JS visitors, raw-HTML crawlers and agents read.
 */
export function renderStaticLanding(): string {
  const e = escapeHtml;
  const li = (title: string, body?: string) => `<li><h3>${e(title)}</h3>${body ? `<p>${e(body)}</p>` : ''}</li>`;
  const h2 = (a: string, b?: string) => `<h2>${e(b ? `${a} ${b}` : a)}</h2>`;
  return [
    '<main class="static-landing">',
    `<h1>${e(HERO.h1)}</h1>`,
    `<p>${e(HERO.body)}</p>`,
    `<p><a href="${e(SITE.editorPath)}">${e(HERO.primaryCta)}</a></p>`,
    h2(CAPABILITIES.label),
    `<ul>${CAPABILITIES.items.map((c) => li(c.title, c.body)).join('')}</ul>`,
    h2(STEPS.headline, STEPS.headlineAccent),
    `<ol>${STEPS.items.map((s) => li(s.title, s.body)).join('')}</ol>`,
    h2(PRECISION.headline, PRECISION.headlineAccent),
    `<p>${e(PRECISION.lede)}</p>`,
    `<p>${e(PRECISION.rasterNote)}</p>`,
    `<p>${e(PRECISION.vectorNote)}</p>`,
    h2(STYLES.headline, STYLES.headlineAccent),
    `<p>${e(STYLES.lede)}</p>`,
    `<ul>${FACTS.presets.map((p) => `<li>${e(p)}</li>`).join('')}</ul>`,
    h2(COMPARISON.headline, COMPARISON.headlineAccent),
    `<h3>${e(COMPARISON.traditional.title)}</h3><ol>${COMPARISON.traditional.steps.map((s) => `<li>${e(s)}</li>`).join('')}</ol>`,
    `<h3>${e(COMPARISON.ours.title)}</h3><ol>${COMPARISON.ours.steps.map((s) => `<li>${e(s)}</li>`).join('')}</ol>`,
    h2(USE_CASES.headline, USE_CASES.headlineAccent),
    `<ul>${USE_CASES.items.map((u) => li(u.title, u.body)).join('')}</ul>`,
    h2(INTEGRATIONS.headline, INTEGRATIONS.headlineAccent),
    `<ul>${INTEGRATIONS.items.map((i) => li(i.title, i.body)).join('')}</ul>`,
    h2(SPECS_SECTION.kicker),
    ...SPEC_GROUPS.map(
      (g) =>
        `<h3>${e(g.title)}</h3><dl>${g.rows.map((r) => `<dt>${e(r.label)}</dt><dd>${e(r.value)}</dd>`).join('')}</dl>`,
    ),
    h2(FAQ.kicker),
    `<ul>${FAQ.items.map((f) => li(f.q, f.a)).join('')}</ul>`,
    `<p><a href="${e(SITE.editorPath)}">${e(FINAL_CTA.primary)}</a></p>`,
    h2(CONTACT.kicker),
    `<p><a href="mailto:${e(CONTACT.email)}">${e(CONTACT.email)}</a> · ${e(CONTACT.location)}</p>`,
    `<p><a href="${e(SITE.licensingPath)}">Data licensing</a> · <a href="${e(ATTRIBUTION.href)}">${e(ATTRIBUTION.text)}</a></p>`,
    '</main>',
  ].join('');
}

/**
 * /llms.txt — the page as Markdown for language models (https://llmstxt.org).
 * ASCII only: nginx serves .txt without a charset, so anything else could be mis-decoded.
 */
export function renderLlmsTxt(): string {
  const ascii = (s: string) => s.replace(/©/g, '(c)').replace(/[–—]/g, '-').replace(/[“”]/g, '"').replace(/’/g, "'");
  const lines = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.description}`,
    '',
    `${SITE.name} generates offline tiles and offline maps as MBTiles. Use them without internet in QGIS, MapLibre and other apps. The editor needs a browser with JavaScript and WebGL.`,
    '',
    `**${STEPS.kicker}**`,
    '',
    ...STEPS.items.map((s, i) => `${i + 1}. ${s.title}: ${s.body}`),
    '',
    '**Capabilities**',
    '',
    ...CAPABILITIES.items.map((c) => `- ${c.title}: ${c.body}`),
    '',
    '**Polygon cutting**',
    '',
    `- ${PRECISION.rasterNote}`,
    `- ${PRECISION.vectorNote}`,
    '',
    `**${SPECS_SECTION.kicker}**`,
    '',
    ...SPEC_GROUPS.flatMap((g) => g.rows.map((r) => `- ${g.title} / ${r.label}: ${r.value}`)),
    '',
    `**${USE_CASES.headline} ${USE_CASES.headlineAccent}**`,
    '',
    ...USE_CASES.items.map((u) => `- ${u.title}: ${u.body}`),
    '',
    '## FAQ',
    '',
    ...FAQ.items.flatMap((f) => [`**${f.q}**`, '', f.a, '']),
    '## Links',
    '',
    `- [Editor](${editorUrl}): Select an area, style the map and generate MBTiles.`,
    `- [Home](${abs('/')}): Overview of features and steps.`,
    `- [Data licensing](${abs(SITE.licensingPath)}): Sources and attribution.`,
    `- [Contact](mailto:${CONTACT.email}): ${CONTACT.location}.`,
    `- [OpenStreetMap copyright](${ATTRIBUTION.href}): Map data comes from OpenStreetMap contributors.`,
    '',
  ];
  return ascii(lines.join('\n'));
}
