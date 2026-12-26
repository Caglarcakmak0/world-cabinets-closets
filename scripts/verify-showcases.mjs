import fs from 'node:fs';
import assert from 'node:assert/strict';
const root = new URL('../dist/', import.meta.url);
const read = p => fs.readFileSync(new URL(p, root), 'utf8');
const services = ['kitchen-remodeling','bathroom-remodeling','walk-in-closets','reach-in-closets','custom-pantries','laundry-rooms','mudrooms','home-libraries','tv-center','kids-closets','basement-remodeling'];
let total = 0;
const ids = new Set();
for(const service of services){
  const page = read(service + '/index.html');
  assert.match(page,/Our Process/);
  assert.match(page,/editorial-motion\.css/);
  assert.match(page,/editorial-motion\.js/);
  assert.match(page,/571\) 729-1780/);
  const details = [...page.matchAll(/class="showcase-details" href="(\/projects\/[^"]+)"/g)].map(x=>x[1]);
  assert.ok(details.length > 0, service);
  total += details.length;
  for(const href of details) {
    assert.ok(!ids.has(href),href);
    ids.add(href);
    const detail = read(href.slice(1)+'index.html');
    assert.match(detail,/project-showcase-hero/);
    assert.match(detail,/id="view-1"/);
    assert.match(detail,/noindex/);
    assert.match(detail,/editorial-motion\.js/);
  }
}
assert.equal(total,39);
assert.match(read('llms.txt'), /571\) 729-1780/);
assert.ok(!read('llms.txt').includes('606-8033'));
for(const href of [...ids]){
  const html=read(href.slice(1)+'index.html');
  assert.ok(!html.includes('606-8033'));
  assert.ok(html.includes('+15717291780'));
}
console.log('Showcase checks passed: all 11 services / 39 project pages, noindex and updated number.');
