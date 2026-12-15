import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { loadManifest, validateManifest } from '../../scripts/site/manifest';
import { parseFrontMatter, renderMarkdown, type ShotInfo } from '../../scripts/site/md';
import { allGenerated } from '../../scripts/site/generated';
import { buildLanding, siteEnv } from '../../scripts/site/build';
import { guideIndex, guidePage, infoPage } from '../../scripts/site/templates';

const man = loadManifest();
const fake: Record<string, ShotInfo> = Object.fromEntries(man.shots.map((s) => [s.id, { id: s.id, alt: s.alt, caption: s.caption, w: 1280, h: 800, files: [{ w: 640, file: `${s.id}-640.webp` }, { w: 1280, file: `${s.id}-1280.webp` }] }]));
const files = readdirSync('site/guide').filter((f) => f.endsWith('.md'));
const pages = files.map((f) => ({ slug: f.replace(/\.md$/, ''), ...parseFrontMatter(readFileSync(`site/guide/${f}`, 'utf8')) }));
const slugs = new Set(pages.map((p) => p.slug));

describe('site content', () => {
  it('screenshot manifest is valid and its pages exist', () => {
    expect(validateManifest(man)).toEqual([]);
    for (const s of man.shots) for (const p of s.pages) expect(p === 'landing' || slugs.has(p), `${s.id}: unknown page '${p}'`).toBe(true);
  });
  it('guide has the planned pages with unique order and a summary', () => {
    for (const s of ['getting-started', 'interface', 'building', 'lifts-pistes', 'guests-seasons', 'operations', 'money', 'career', 'achievements', 'modes', 'touch', 'settings', 'saves', 'troubleshooting', 'glossary', 'shortcuts']) expect(slugs.has(s), s).toBe(true);
    expect(new Set(pages.map((p) => p.data.order)).size).toBe(pages.length);
    for (const p of pages) expect(p.data.summary?.length ?? 0, p.slug).toBeGreaterThan(20);
  });
  it('every page renders; 0-4 figures (lifts-pistes 7: park, race and night shots; hotels 5: the spa; events 5: the powder morning; operations 5: the Medical Centre); front-matter screenshots match the figures used', () => {
    const gen = allGenerated();
    for (const p of pages) {
      const r = renderMarkdown(p.body, { rel: '../../', shots: fake, slugs, gen });
      expect(r.figures.length, p.slug).toBeLessThanOrEqual(p.slug === 'lifts-pistes' ? 7 : p.slug === 'hotels' || p.slug === 'events' || p.slug === 'operations' ? 5 : 4);
      expect([...new Set(r.figures)].sort(), `${p.slug}: front matter screenshots`).toEqual([...(p.data.screenshots ?? [])].sort());
      const html = guidePage(siteEnv({}), { rel: '../../', markSvg: '<svg/>', pages: pages.map((q) => ({ slug: q.slug, title: q.data.title, order: q.data.order })), slug: p.slug, title: p.data.title, description: p.data.description, html: r.html, toc: r.toc });
      expect(html).toContain('<h1>');
    }
  });
  it('every page carries a plain Sponsor link (new tab, noopener, exact URL) and About has the support note', () => {
    const env = siteEnv({ SITE_REPO: 'me/slopes' }), pg = pages.map((q) => ({ slug: q.slug, title: q.data.title, order: q.data.order }));
    const all = [
      buildLanding(readFileSync('site/index.html', 'utf8'), env, fake, '<svg/>', '<svg/>', man.shots.map((s) => s.id)),
      guideIndex(env, { rel: '../', markSvg: '<svg/>', pages: pg }),
      infoPage(env, { slug: 'about', title: 'About', description: 'd', heading: 'Why', html: '<p>x</p>', og: 'about', markSvg: '<svg/>', pages: pg }),
      infoPage(env, { slug: 'privacy', title: 'P', description: 'd', heading: 'Privacy', html: '<p>x</p>', og: 'privacy', markSvg: '<svg/>', pages: pg }),
    ];
    for (const html of all) {
      const tags = html.match(/<a [^>]*data-support[^>]*>/g) ?? [];
      expect(tags.length).toBeGreaterThanOrEqual(2);
      for (const t of tags) { expect(t).toContain('href="https://ko-fi.com/slopetycoon"'); expect(t).toContain('rel="noopener"'); expect(t).toContain('target="_blank"'); }
      expect(html).not.toMatch(/<(iframe|embed)\b/i); expect(tags.join(' ').toLowerCase()).not.toContain('share');
    }
    expect(all[2]).toContain('The game stays free, no ads.'); expect(all[0]).toContain('Support on Ko-fi');
  });
  it('guide text avoids dev jargon', () => {
    for (const p of pages) expect(p.body, p.slug).not.toMatch(/\b(sim tick|ECS|shader|vitest|Three\.js|npm run)\b/i);
  });
  it('landing builds from the manifest ids with no leftover placeholders', () => {
    const html = buildLanding(readFileSync('site/index.html', 'utf8'), siteEnv({ SITE_REPO: 'me/slopes', SITE_URL: 'https://me.github.io/slopes/' }), fake, '<svg/>', '<svg/>', man.shots.map((s) => s.id));
    expect(html).not.toMatch(/\{\{/); expect(html).toContain('https://github.com/me/slopes'); expect(html).toContain('href="./play/"');
    expect(html).toContain('canonical'); expect(html).toContain('https://me.github.io/slopes/assets/og/landing.png');
  });
});
