import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const root = new URL('../dist/', import.meta.url);
const site = 'https://worldcabinetsandclosets.com';
const read = (file) => readFileSync(new URL(file, root), 'utf8');
const sitemap = [...read('sitemap-0.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((x) => x[1]);
const llms = read('llms.txt');
const linked = (llms.match(/\]\(https:\/\/[^)]+\)/g) || []).map((x) => x.slice(2, -1));
assert.equal(sitemap.length, 16, 'Expected all 16 canonical landing pages');
assert.deepEqual([...new Set(linked)].sort(), [...sitemap].sort(), 'llms.txt and indexable sitemap pages must agree');
const reviewProfiles = [
  'https://www.google.com/maps?cid=17400130160935684252',
  'https://www.houzz.com/professionals/custom-closet-designer/world-cabinets-and-closets-pfvwus-pf~1262892962',
];
const titles = new Set();
const descriptions = new Set();
for (const url of sitemap) {
  const path = new URL(url).pathname.slice(1);
  const html = read(join(path, 'index.html'));
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
  assert.ok(title && description, `${url}: missing title or description`);
  assert.ok(!titles.has(title) && !descriptions.has(description), `${url}: duplicated title or description`);
  titles.add(title); descriptions.add(description);
  assert.ok(html.includes(`rel="canonical" href="${url}"`), `${url}: bad canonical`);
  assert.ok(html.includes(`rel="describedby" href="${site}/llms.txt"`), `${url}: missing llms link`);
  assert.ok(!/<meta name="robots" content="[^"]*noindex/i.test(html), `${url}: noindex`);
  assert.equal((html.match(/<h1(?:\s[^>]*)?>/g) || []).length, 1, `${url}: H1 count`);
  const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)?.[1])['@graph'];
  const page = graph.find((node) => node.url === url && node['@id'] === `${url}#webpage`);
  assert.ok(page, `${url}: missing WebPage JSON-LD`);
  const business = graph.find((node) => node['@id'] === `${site}/#business`);
  assert.equal(business?.name, 'World Cabinets & Closets');
  assert.equal(new Set(business?.sameAs).size, 6);
  assert.ok(!business.sameAs.some((profile) => new URL(profile).hostname.endsWith('thumbtack.com')), `${url}: retired directory profile must not be in sameAs`);
  assert.ok(reviewProfiles.every((profile) => business.sameAs.includes(profile)));
  assert.equal(business.hasMap, reviewProfiles[0]);
  assert.ok(!('aggregateRating' in business) && !('review' in business));
  assert.ok(html.includes('href="/#customer-reviews"'), `${url}: missing review navigation`);
  if (path) assert.ok(graph.some((node) => node['@type'] === 'BreadcrumbList'), `${url}: missing breadcrumb`);
  if (page.mainEntity) {
    assert.ok(graph.some((node) => node['@id'] === page.mainEntity['@id'] && node['@type'] === 'Service'));
    const related = html.match(/<nav[^>]*aria-label="Related project galleries"[^>]*>(.*?)<\/nav>/s)?.[1];
    assert.ok(related, `${url}: missing related-gallery navigation`);
    const relatedUrls = [...related.matchAll(/href="([^"]+)"/g)].map((match) => new URL(match[1], site).href);
    assert.ok(relatedUrls.length >= 2 && relatedUrls.length <= 3 && relatedUrls.every((href) => href !== url && sitemap.includes(href)), `${url}: related-gallery paths must be other canonical services`);
  }
  for (const property of ['og:image', 'twitter:image']) {
    const tag = html.match(new RegExp(`<meta (?:property|name)="${property}" content="([^"]+)"`));
    const image = new URL(tag?.[1]);
    assert.equal(image.origin, site);
    assert.ok(existsSync(new URL(image.pathname.slice(1), root)), `${url}: missing ${property}`);
  }
}
const home = read('index.html');
assert.ok(!/thumbtack\.com/i.test(home), 'Retired directory profile must not be linked on the homepage');
for (const profile of reviewProfiles) {
  assert.ok(home.includes(`href="${profile}"`), `Missing visible review destination ${profile}`);
}
const portfolio = read('portfolio/index.html');
const projectLocations = [...portfolio.matchAll(/href="(\/[a-z-]+\/)#(project-[a-z-]+)"/g)];
assert.equal(projectLocations.length, 39, 'All real portfolio projects should be reachable in the location index');
assert.equal(new Set(projectLocations.map((match) => match[0])).size, 39, 'Project location links must be unique');
for (const [, path, fragment] of projectLocations) {
  const servicePage = read(join(path.slice(1), 'index.html'));
  assert.ok(servicePage.includes(`id="${fragment}"`), `Missing project row ${path}#${fragment}`);
  const details = read(join('projects', fragment.slice('project-'.length), 'index.html'));
  assert.ok(/<meta name="robots" content="[^"]*noindex/i.test(details), `Photo-only detail ${fragment} must stay noindex until a unique description is provided`);
}
const legacyRedirects = read('_redirects').split('\n').map((line) => line.trim().split(/\s+/)).filter(([from]) => from.endsWith('.html'));
for (const [from, to] of legacyRedirects) {
  const html = read(from.slice(1));
  // GitHub Pages serves the real homepage for /index.html; it already canonicalizes to /.
  if (from !== '/index.html') assert.ok(html.includes(`http-equiv="refresh" content="0;url=${to}"`), `Legacy redirect ${from} must be instant`);
  assert.ok(html.includes(`rel="canonical" href="${new URL(to, site).href}"`), `Legacy redirect ${from} canonical`);
}
const favicon = readFileSync(new URL('assets/img/favicon-96.png', root));
assert.equal(favicon.readUInt32BE(16), 96);
assert.equal(favicon.readUInt32BE(20), 96);
assert.ok(read('robots.txt').includes('User-agent: OAI-SearchBot\nAllow: /'));
assert.ok(read('robots.txt').includes(`Sitemap: ${site}/sitemap-index.xml`));
console.log(`SEO checks passed: ${sitemap.length} indexable pages, unique titles/descriptions, canonical, schema, OG/Twitter, llms.txt, robots and square favicon.`);
