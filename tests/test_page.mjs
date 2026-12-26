// Run with: node --test tests/test_page.mjs
// After editing a script or style in index.html, refresh the security policy
// with: node tests/test_page.mjs --update-policy
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const page = new URL('../index.html', import.meta.url);
const html = readFileSync(page, 'utf8').replaceAll('\r\n', '\n');
const bodies = (tag) => [...html.matchAll(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'g'))].map((m) => m[1]);
const hash = (text) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`;

const policy = [
  "default-src 'none'",
  `script-src ${bodies('script').map(hash).join(' ')}`,
  `style-src ${bodies('style').map(hash).join(' ')}`,
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');
const POLICY_TAG = /(<meta http-equiv="Content-Security-Policy" content=")[^"]*(">)/;

if (process.argv.includes('--update-policy')) {
  writeFileSync(page, html.replace(POLICY_TAG, (_, open, close) => open + policy + close));
  console.log('Policy updated.');
  process.exit(0);
}

// The first script is the text engine and never touches the page.
const { STYLES, stylize, parseFavorites, COMBINING } = vm.runInNewContext(
  `${bodies('script')[0]}\n({ STYLES, stylize, parseFavorites, COMBINING })`,
);
const style = (id) => STYLES.find((s) => s.id === id);
const run = (id, text, active) => stylize(text, style(id), active);
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

test('the security policy matches the page', () => {
  assert.equal(html.match(/Content-Security-Policy" content="([^"]*)"/)[1], policy);
});

test('the page loads nothing from outside and has no inline handlers', () => {
  assert.doesNotMatch(html, /https?:\/\/|\bsrc=|<link|\son[a-z]+=|innerHTML|\beval\(/);
});

test('there are 33 styles with unique ids', () => {
  assert.equal(STYLES.length, 33);
  assert.equal(new Set(STYLES.map((s) => s.id)).size, 33);
});

test('every style changes the text', () => {
  for (const s of STYLES) assert.notEqual(stylize('Hello', s), 'Hello', s.id);
});

test('styles that keep plain letters readable convert back to the original', () => {
  const ids = ['bold', 'italic', 'bold-italic', 'sans', 'sans-bold', 'sans-italic', 'sans-bold-italic',
    'script', 'bold-script', 'fraktur', 'bold-fraktur', 'monospace', 'double-struck', 'circled', 'fullwidth'];
  for (const id of ids) assert.equal(run(id, LETTERS).normalize('NFKC'), LETTERS, id);
});

test('no style uses an unassigned character', () => {
  for (const s of STYLES) assert.doesNotMatch(stylize(LETTERS, s), /\p{Cn}/u, s.id);
});

test('modifiers work with every style and skip spaces', () => {
  for (const s of STYLES.filter((x) => x.id !== 'zalgo')) {
    for (const [name, mark] of Object.entries(COMBINING)) {
      const plain = stylize('ab c', s);
      const marked = stylize('ab c', s, { [name]: true });
      assert.ok(marked.length > plain.length, `${s.id} ${name}`);
      assert.doesNotMatch(marked, new RegExp(`[\\s\\u200B\\u2800]${mark}`), `${s.id} ${name}`);
    }
  }
});

test('empty text stays empty', () => {
  for (const s of STYLES.filter((x) => x.id !== 'straight-outta')) assert.equal(stylize('', s), '', s.id);
});

test('emoji and accented letters are not pulled apart', () => {
  const family = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}';
  assert.equal(run('reversed', `a${family}e\u0301`), `e\u0301${family}a`);
  assert.equal(run('bold', family, { underline: true }), `${family}\u0332`);
});

test('regional letters do not turn into flags', () => {
  assert.doesNotMatch(run('regional', 'us'), /\p{RI}\p{RI}/u);
});

test('morse separates letters, words and lines', () => {
  assert.equal(run('morse', 'SOS a\nb'), '... --- ... / .-\n-...');
});

test('damaged saved favorites are ignored', () => {
  for (const raw of [null, '', '{bad', '{}', '5', 'null', '"bold"']) assert.equal(parseFavorites(raw).length, 0, raw);
  assert.deepEqual([...parseFavorites('["bold","nope",7,null]')], ['bold']);
});
