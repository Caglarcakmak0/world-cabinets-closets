// One-off importer: legacy service pages -> src/content/projects/*.yaml
// Usage: node scripts/import-projects.mjs
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const consts = readFileSync(path.join(root, 'src/consts.ts'), 'utf8');
const block = consts.slice(consts.indexOf('export const SERVICES'), consts.indexOf('] as const;'));
const SERVICES = [...block.matchAll(/slug: '([^']+)', name: (?:'([^']*)'|"([^"]*)"), legacy: '([^']+)', gallery: '([^']+)'/g)].map(
  (m) => ({ slug: m[1], name: m[2] ?? m[3], legacy: m[4], gallery: m[5] }),
);
if (SERVICES.length !== 11) throw new Error(`expected 11 services, got ${SERVICES.length}`);

const outDir = path.join(root, 'src/content/projects');
mkdirSync(outDir, { recursive: true });

const slugify = (s) =>
  s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const q = (s) => JSON.stringify(s); // JSON strings are valid YAML

const rows = [];
for (const svc of SERVICES) {
  const html = readFileSync(path.join(root, 'legacy', svc.legacy), 'utf8');
  const re = /<script type="application\/json" id="gallery-([a-z-]+)-(\d+)">(.*?)<\/script>/gs;
  const seen = new Map();
  for (const m of html.matchAll(re)) {
    const [, cat, n, json] = m;
    if (cat !== svc.gallery) throw new Error(`${svc.legacy}: unexpected category ${cat}`);
    const data = JSON.parse(json);
    const mm = data.title.match(/^Project - (.+), (\w+)$/);
    if (!mm) throw new Error(`bad title ${data.title}`);
    const [, city, state] = mm;
    const base = `${svc.slug}-${slugify(city)}-va`;
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    const id = count === 1 ? base : `${base}-${count}`;
    const rel = (im) => {
      const file = path.basename(im.src);
      const abs = path.join(root, 'src/assets/projects', svc.gallery, file);
      if (!existsSync(abs)) throw new Error(`missing image ${abs}`);
      return `../../assets/projects/${svc.gallery}/${file}`;
    };
    const first = data.slides[0];
    const cover = first.type === 'compare' ? first.after : first.img;
    let y = `service: ${svc.slug}\nnumber: ${Number(n)}\ncity: ${q(city)}\nstate: ${q(state)}\ntitle: ${q(data.title)}\ncover: ${q(rel(cover))}\nslides:\n`;
    for (const s of data.slides) {
      if (s.type === 'compare') y += `  - type: compare\n    before: ${q(rel(s.before))}\n    after: ${q(rel(s.after))}\n`;
      else y += `  - type: image\n    img: ${q(rel(s.img))}\n`;
    }
    writeFileSync(path.join(outDir, `${id}.yaml`), y);
    rows.push(`${svc.slug}\t${n}\t${city}\t${id}\t${data.slides.length} slides`);
  }
}
console.log(rows.join('\n'));
console.log(`\n${rows.length} projects written`);
