import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const markup = file => readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
const attr = (tag, name) => new RegExp('\\s' + name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i').exec(tag)
  ?.slice(1).find(value => value !== undefined);

function checkLandmarks(html, name) {
  for (const tag of ['header', 'nav', 'main', 'footer']) {
    assert.match(html, new RegExp('<' + tag + '[\\s>]', 'i'), name + ' is missing <' + tag + '>');
  }
}
function checkImages(html, file) {
  for (const img of html.match(/<img\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi) ?? []) {
    assert.ok(attr(img, 'alt')?.trim(), file + ' has an image without non-empty alt text: ' + img);
    const src = attr(img, 'src');
    assert.ok(src, file + ' has an image without a src');
    if (!/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(src)) {
      assert.ok(existsSync(resolve(dirname(file), decodeURIComponent(src.split(/[?#]/)[0]))), file + ' has a missing image: ' + src);
    }
  }
}

test('Dashboard uses semantic landmarks and meaningful image alt text', () => {
  const file = resolve('index.html');
  const html = markup(file);
  checkLandmarks(html, 'index.html');
  checkImages(html, file);
});

test('Dashboard stylesheet includes Flexbox, Grid, and a responsive breakpoint', () => {
  const css = readFileSync('styles.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(css, /display\s*:\s*(?:inline-)?flex\b/i, 'Use Flexbox for navigation or card contents.');
  assert.match(css, /display\s*:\s*(?:inline-)?grid\b/i, 'Use CSS Grid for the dashboard or card layout.');
  assert.match(css, /@media\b[^{}]+\b(?:width|min-width|max-width|inline-size)\b[^{}]*\{/i, 'Add a width-based responsive breakpoint.');
});
