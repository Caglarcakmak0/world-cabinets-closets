import fs from 'node:fs';
import assert from 'node:assert/strict';
const root = new URL('../dist/', import.meta.url);
const read = p => fs.readFileSync(new URL(p, root), 'utf8');
const services = ['kitchen-remodeling','bathroom-remodeling','walk-in-closets','reach-in-closets','custom-pantries','laundry-rooms','mudrooms','home-libraries','tv-center','kids-closets','basement-remodeling'];
let total = 0;
let designTotal = 0;
const ids = new Set();
for(const service of services){
  const page = read(service + '/index.html');
  assert.match(page,/Our Process/);
  assert.match(page,/editorial-motion\.css/);
  assert.match(page,/editorial-motion\.js/);
  assert.match(page,/571\) 729-1780/);
  const details = [...page.matchAll(/class="showcase-details" href="(\/projects\/[^"]+)"/g)].map(x=>x[1]);
  assert.ok(details.length > 0, service);
  assert.equal((page.match(/class="gallery-expand"/g) || []).length, details.length, `${service}: every preview can expand (including single-photo projects)`);
  assert.equal((page.match(/class="lb project-lightbox"/g) || []).length, details.length, `${service}: viewer for every project`);
  total += details.length;
  for(const href of details) {
    assert.ok(!ids.has(href),href);
    ids.add(href);
    const detail = read(href.slice(1)+'index.html');
    assert.match(detail,/project-showcase-hero/);
    assert.match(detail,/id="view-1"/);
    const viewCount = (detail.match(/id="view-\d+"/g) || []).length;
    assert.equal((detail.match(/class="gallery-expand"/g) || []).length, viewCount + 1, `${href}: hero and every photo can expand`);
    assert.equal((detail.match(/class="lb project-lightbox"/g) || []).length, 2, `${href}: independent hero and photo grid viewers`);
    const photosIsland = detail.match(/<astro-island[^>]+component-url="[^"]*\/ProjectPhotos\.[^"]+"[^>]*>/)?.[0];
    assert.ok(photosIsland, `${href}: photo grid island exists`);
    assert.match(photosIsland,/\bclient="load"/, `${href}: lightbox hydrates before visitors scroll to photos`);
    assert.match(detail,/noindex/);
    assert.match(detail,/editorial-motion\.js/);
    const hasNewDesign = (service === 'kitchen-remodeling' || service === 'bathroom-remodeling') && !href.includes('kitchen-remodeling-ashburn-va');
    assert.equal((detail.match(/data-design-section="details"/g) || []).length, Number(hasNewDesign), `${href}: design details`);
    assert.equal((detail.match(/data-design-section="palette"/g) || []).length, Number(hasNewDesign), `${href}: color palette`);
    if(hasNewDesign) designTotal++;
  }
}
assert.equal(total,39);
assert.equal(designTotal,9);
assert.match(read('llms.txt'), /571\) 729-1780/);
assert.ok(!read('llms.txt').includes('606-8033'));
for(const href of [...ids]){
  const html=read(href.slice(1)+'index.html');
  assert.ok(!html.includes('606-8033'));
  assert.ok(html.includes('+15717291780'));
}
console.log('Showcase checks passed: all 11 services / 39 project pages, expandable previews and photos, noindex and updated number.');
