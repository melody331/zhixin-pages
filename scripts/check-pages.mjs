import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../dist');
const rootUrl = new URL('https://portfolio.example/project/');
const paths = (await readdir(root, { recursive: true })).map(file => file.replaceAll('\\', '/'));
const textPaths = paths.filter(file => /\.(html|css|js)$/.test(file));
const references = new Set(['index.html']);
const privateLink = /(?:mailto:|tel:)[^\s"'<>]*|\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]+|-----BEGIN [A-Z ]*PRIVATE KEY-----)/;

function addReference(href, referringPage) {
  if (!href || href.startsWith('#') || /^[a-z]+:|^\/\//i.test(href)) return;
  const resolved = new URL(href, new URL(referringPage, rootUrl));
  assert.ok(resolved.href.startsWith(rootUrl.href), 'Link escapes project path: ' + href);
  references.add(decodeURIComponent(resolved.pathname.slice(rootUrl.pathname.length)));
}

for (const file of textPaths) {
  const data = await readFile(path.join(root, file), 'utf8');
  if (file.endsWith('.html')) {
    assert.ok(!privateLink.test(data), 'Review contact links or credentials in ' + file);
    for (const match of data.matchAll(/\b(?:src|href|data-poster)="([^"]+)"/g)) addReference(match[1], file);
  }
  if (file.endsWith('.css')) {
    for (const match of data.matchAll(/url\(["']?([^"'()]+)["']?\)/g)) addReference(match[1], file);
  }
  if (file.endsWith('.js')) {
    for (const match of data.matchAll(/\bassets\/[\w./-]+\.(?:jpe?g|png|svg)\b/gi)) addReference(match[0], file);
  }
}

for (const file of references) assert.ok((await stat(path.join(root, file))).isFile());
console.log(`Checked ${references.size} local page and asset links under a project subpath.`);

const published = process.argv[2];
if (published) {
  const base = new URL(published.endsWith('/') ? published : published + '/');
  const urls = [...references];
  for (let attempt = 0; attempt < 6; attempt++) {
    const home = await fetch(base, { method: 'HEAD', cache: 'no-store' });
    if (home.ok) break;
    if (attempt === 5) throw new Error('Home page returned HTTP ' + home.status);
    await new Promise(resolve => setTimeout(resolve, 10000));
  }
  const mime = { '.html': /text\/html/i, '.css': /text\/css/i, '.js': /javascript/i,
    '.jpg': /image\/jpeg/i, '.png': /image\/(png|jpeg)/i, '.svg': /image\/svg/i };
  for (let i = 0; i < urls.length; i += 8) {
    await Promise.all(urls.slice(i, i + 8).map(async file => {
      const response = await fetch(new URL(file, base), { method: 'HEAD', cache: 'no-store' });
      assert.ok(response.ok, `${file} returned HTTP ${response.status}`);
      const expected = mime[path.extname(file)];
      if (expected) assert.match(response.headers.get('content-type') || '', expected, file);
    }));
  }
  console.log(`Checked ${urls.length} published links at ${base.href}.`);
}
