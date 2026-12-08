import { describe, expect, it } from 'vitest';
import { CAPABILITIES, FAQ, HERO, SITE, STEPS, USE_CASES } from './landing.content';
import { escapeHtml, renderHeadTags, renderJsonLd, renderLlmsTxt, renderStaticLanding } from './landing.static';

const everyTitle = [
  ...CAPABILITIES.items.map((f) => f.title),
  ...STEPS.items.map((s) => s.title),
  ...USE_CASES.items.map((u) => u.title),
];

describe('landing static renderers', () => {
  it('escapes HTML', () => {
    expect(escapeHtml(`<a href="x">Tom & Jerry</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&lt;/a&gt;');
  });

  it('renders every capability, step, use case and FAQ answer into the no-JS fallback', () => {
    const html = renderStaticLanding();
    for (const title of everyTitle) expect(html).toContain(escapeHtml(title));
    for (const item of FAQ.items) {
      expect(html).toContain(escapeHtml(item.q));
      expect(html).toContain(escapeHtml(item.a));
    }
    expect(html.match(/<h1>/g)).toHaveLength(1);
    expect(html).toContain(`href="${SITE.editorPath}"`);
  });

  it('puts the search phrases in the title, description and H1', () => {
    const title = SITE.title.toLowerCase();
    const description = SITE.description.toLowerCase();
    const h1 = HERO.h1.toLowerCase();
    expect(SITE.description.length).toBeLessThanOrEqual(175);
    for (const phrase of ['offline tiles', 'offline map', 'without internet', 'mbtiles'] as const) {
      expect(title + ' ' + description).toContain(phrase);
    }
    expect(h1).toContain('generate tiles online');
    expect(h1).toContain('use offline');
    expect(SITE.keywords.toLowerCase()).toContain('offline mbtiles');
    expect(SITE.keywords.toLowerCase()).toContain('map without internet');
    expect(renderStaticLanding()).toContain(`<h1>${escapeHtml(HERO.h1)}</h1>`);
  });

  it('emits head tags Vite can serialize safely', () => {
    const tags = renderHeadTags();
    const attr = (name: string) =>
      tags.find((t) => t.attrs?.name === name || t.attrs?.property === name)?.attrs?.content;
    expect(tags[0]).toEqual({ tag: 'title', children: escapeHtml(SITE.title) });
    expect(attr('description')).toBe(SITE.description);
    expect(attr('og:image')).toBe(`${SITE.url}${SITE.ogImage}`);
    expect(attr('og:title')).toBe(SITE.title);
    expect(tags.find((t) => t.attrs?.rel === 'canonical')?.attrs?.href).toBe(`${SITE.url}/`);
    // Vite quotes attribute values without escaping them.
    for (const tag of tags) for (const value of Object.values(tag.attrs ?? {})) expect(value).not.toContain('"');
  });

  it('emits valid JSON-LD that cannot break out of its script tag', () => {
    const json = renderJsonLd();
    expect(json).not.toContain('<');
    const graph = JSON.parse(json)['@graph'] as Array<Record<string, any>>;
    expect(graph.map((node) => node['@type'])).toEqual(['WebSite', 'WebApplication', 'HowTo', 'FAQPage', 'ItemList']);
    expect(graph[2]!.step).toHaveLength(STEPS.items.length);
    expect(graph[3]!.mainEntity).toHaveLength(FAQ.items.length);
    expect(graph[3]!.mainEntity[0]).toEqual({
      '@type': 'Question',
      name: FAQ.items[0]!.q,
      acceptedAnswer: { '@type': 'Answer', text: FAQ.items[0]!.a },
    });
    expect(graph[4]!.itemListElement).toHaveLength(USE_CASES.items.length);
    // No invented social proof.
    expect(json).not.toMatch(/aggregateRating|"review"|"offers"/);
  });

  it('renders llms.txt as ASCII Markdown with the summary and links', () => {
    const txt = renderLlmsTxt();
    expect(txt.startsWith(`# ${SITE.name}\n\n> ${SITE.description}\n`)).toBe(true);
    for (const title of everyTitle) expect(txt).toContain(title);
    expect(txt).toContain(`](${SITE.url}${SITE.editorPath})`);
    expect(txt).toMatch(/^[\n\x20-\x7e]*$/);
  });
});
