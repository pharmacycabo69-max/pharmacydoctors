// V8 SEO rules (2026-12-23): no same-day promise, clinic hours, own WhatsApp message, and the script is up to date.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const pages = fs.readdirSync('.', { recursive: true }).map(String)
  .filter((f) => f.endsWith('index.html') && !/^(\.git|\.claude|node_modules|docs|assets|wp-)/.test(f));
const read = (f) => fs.readFileSync(f, 'utf8');

test('every page is up to date with scripts/v8-seo.mjs', () => {
  assert.match(execFileSync('node', ['scripts/v8-seo.mjs', '--check'], { encoding: 'utf8' }), /, 0 pending/);
});

test('no page promises a visit today or carries another article\'s WhatsApp message', () => {
  for (const f of pages) {
    const s = read(f);
    assert.doesNotMatch(s, /We can be there today/, f);
    assert.doesNotMatch(s, /Health%20Solutions%20at%20Home/, f);
    assert.doesNotMatch(s, /\b(?:a|the|our|local) every day (?:doctor|assistance|concierge)/i, f);
  }
});

test('structured data: clinic opens 9 AM to 11 PM; only the contact line is 24 hours', () => {
  for (const f of ['index.html', 'es/index.html', 'contact/index.html']) {
    const nodes = [];
    (function walk(o) { if (o && typeof o === 'object') { nodes.push(o); Object.values(o).forEach(walk); } })(
      [...read(f).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])));
    const biz = nodes.find((n) => n.openingHoursSpecification);
    assert.equal(biz.openingHoursSpecification.opens, '09:00', f);
    assert.equal(biz.openingHoursSpecification.closes, '23:00', f);
    assert.equal(biz.contactPoint.hoursAvailable.closes, '23:59', f);
  }
});

test('drafts awaiting medical review are not published', () => {
  const drafts = fs.readdirSync('.claude/blog/drafts').filter((f) => f.endsWith('.json')).map((f) => JSON.parse(read('.claude/blog/drafts/' + f)));
  for (const d of drafts) if (d.status) {
    assert.ok(!fs.existsSync(`${d.slug}/index.html`), d.slug);
    assert.ok(!read('sitemap.xml').includes(`/${d.slug}/`), d.slug);
  }
});
