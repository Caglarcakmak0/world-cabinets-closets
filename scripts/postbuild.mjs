// Static fallbacks for hosts that ignore public/_redirects (GitHub Pages):
// one meta-refresh page per old .html URL, plus /sitemap.xml for the old
// Search Console entry. Cloudflare Pages applies _redirects (real 301s) first.
import { readFileSync, writeFileSync, existsSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';

const SITE = 'https://worldcabinetsandclosets.com';
const dist = new URL('../dist/', import.meta.url).pathname;
const rules = readFileSync(join(dist, '_redirects'), 'utf8')
  .split('\n')
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith('#'))
  .map((l) => l.split(/\s+/));

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
let written = 0;
for (const [from, to] of rules) {
  if (!from.endsWith('.html')) continue;
  const file = join(dist, from.replace(/^\//, ''));
  if (existsSync(file)) continue;
  const abs = new URL(to, SITE).href;
  writeFileSync(
    file,
    `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0;url=${esc(to)}">
<link rel="canonical" href="${esc(abs)}">
<title>World Cabinets &amp; Closets</title>
<script>location.replace(${JSON.stringify(to)} + location.hash)</script>
</head>
<body><p>This page has moved. <a href="${esc(to)}">Continue</a>.</p></body>
</html>
`,
  );
  written++;
}
if (existsSync(join(dist, 'sitemap-0.xml'))) copyFileSync(join(dist, 'sitemap-0.xml'), join(dist, 'sitemap.xml'));
console.log(`postbuild: ${written} redirect pages, sitemap.xml copied`);
