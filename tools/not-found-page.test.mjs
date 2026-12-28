import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Drew Roberts decision, Dec 28 2026: unknown addresses show a branded page
// that returns visitors to the homepage after 5 seconds.
const page = readFileSync('public/404.html', 'utf8');

test('the Page Not Found page is branded and kept out of search', () => {
  assert.match(page, /<title>Page Not Found – Slopes to Hope<\/title>/);
  assert.match(page, /<meta name="robots" content="noindex">/);
  assert.doesNotMatch(page, /rel="canonical"/);
  assert.match(page, /<h1>Page Not Found<\/h1>/);
  assert.match(page, /id="site-navigation"/);
  assert.match(page, /<footer id="colophon"/);
});
test('it returns to the homepage after 5 seconds, with or without JavaScript', () => {
  assert.match(page, /<meta http-equiv="refresh" content="5; url=\/">/);
  assert.match(page, /<span id="sth-404-count">5<\/span>/);
  assert.match(page, /var n=5,el=document\.getElementById\("sth-404-count"\)/);
  assert.match(page, /location\.replace\("\/"\)/);
  assert.match(page, /<a href="\/"[^>]*>Go to the Homepage Now<\/a>/);
  assert.match(page, /If nothing happens, <a href="\/">click here<\/a>\./);
});
test('the build publishes it at the site root, outside the sitemap', () => {
  const build = readFileSync('tools/build.mjs', 'utf8');
  assert.match(build, /cp\(resolve\('public'\),out/);
  assert.doesNotMatch(readFileSync('migration/inventory.json', 'utf8'), /"\/404/);
});
