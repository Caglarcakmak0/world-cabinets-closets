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
  assert.equal(business?.sameAs.length, 4);
  assert.ok(!('aggregateRating' in business));
  if (path) assert.ok(graph.some((node) => node['@type'] === 'BreadcrumbList'), `${url}: missing breadcrumb`);
  if (page.mainEntity) assert.ok(graph.some((node) => node['@id'] === page.mainEntity['@id'] && node['@type'] === 'Service'));
  for (const property of ['og:image', 'twitter:image']) {
    const tag = html.match(new RegExp(`<meta (?:property|name)="${property}" content="([^"]+)"`));
    const image = new URL(tag?.[1]);
    assert.equal(image.origin, site);
    assert.ok(existsSync(new URL(image.pathname.slice(1), root)), `${url}: missing ${property}`);
  }
}
const favicon = readFileSync(new URL('assets/img/favicon-96.png', root));
assert.equal(favicon.readUInt32BE(16), 96);
assert.equal(favicon.readUInt32BE(20), 96);
assert.ok(read('robots.txt').includes('User-agent: OAI-SearchBot\nAllow: /'));
assert.ok(read('robots.txt').includes(`Sitemap: ${site}/sitemap-index.xml`));
console.log(`SEO checks passed: ${sitemap.length} indexable pages, unique titles/descriptions, canonical, schema, OG/Twitter, llms.txt, robots and square favicon.`);
