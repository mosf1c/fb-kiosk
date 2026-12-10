'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { createServer } = require('node:http');
const root = path.join(__dirname, 'dist');
assert.ok(fs.existsSync(path.join(root, '.nojekyll')), 'Run npm run build first');
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
  const file = path.join(dir, entry.name);
  assert.ok(!entry.isSymbolicLink(), 'Symlinks are not allowed in the publication');
  return entry.isDirectory() ? walk(file) : [file];
});
const files = walk(root);
const refs = new Set(['index.html', 'product.html']);
for (const file of files) {
  const relative = path.relative(root, file).split(path.sep).join('/');
  assert.ok(fs.statSync(file).size < 100 * 1024 * 1024, 'File too large for GitHub: ' + relative);
  assert.ok(!/\.(?:cjs|log|xlsx|ps1|pem|key)$/i.test(file), 'Private or tooling file in publication: ' + relative);
  if (!/\.(?:html|css|js|json|svg)$/i.test(file)) continue;
  const text = fs.readFileSync(file, 'utf8');
  assert.ok(!/(?:localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|file:\/\/|\b[A-Z]:[\\/])/i.test(text), 'Machine-specific path: ' + relative);
  assert.ok(!/(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[A-Z0-9]{16}|-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----)/.test(text), 'Possible credential: ' + relative);
  if (/\.js$/.test(file)) {
    assert.equal(spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' }).status, 0, 'Invalid JavaScript: ' + relative);
  }
  // SVG namespace URLs are metadata, not network dependencies.
  if (!relative.startsWith('assets/')) assert.ok(!/https?:\/\//i.test(text), 'External runtime dependency: ' + relative);
  for (const match of text.matchAll(/(?:src|href)=["']([^"']+)["']|url\(\s*["']?([^\s"')]+)|fetch\(\s*["']([^"']+)/g)) {
    const ref = match[1] || match[2] || match[3];
    if (ref.startsWith('assets/') && !/\.[a-z0-9]{2,5}$/i.test(ref)) continue;
    if (/[+${}]/.test(ref)) continue; // Dynamically assembled strings are checked via exported data below.
    if (ref.startsWith('#') || ref.startsWith('data:') || /^https?:/.test(ref)) continue;
    assert.ok(!ref.startsWith('/'), 'Root-relative URL fails on project Pages: ' + relative);
    const target = ref.split(/[?#]/)[0];
    const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(relative), target || path.posix.basename(relative)));
    refs.add((resolved === '.' || resolved === './') ? 'index.html' : resolved);
  }
  // Images assigned dynamically from the exported menu and Figma node data.
  for (const match of text.matchAll(/["'`](assets\/[A-Za-z0-9_.\/-]+\.(?:png|svg|jpg|jpeg|webp|ttf|otf|js|json|mp4))["'`]/g)) refs.add(match[1]);
}
for (const ref of refs) {
  const file = path.join(root, ref);
  assert.ok(file.startsWith(root + path.sep) && fs.existsSync(file), 'Missing asset (case-sensitive on Pages): ' + ref);
  let directory = root;
  for (const part of ref.split('/')) {
    assert.ok(fs.readdirSync(directory).includes(part), 'Filename case mismatch: ' + ref);
    directory = path.join(directory, part);
  }
}
// Serve the artifact beneath a repository prefix, without using server.cjs.
(async () => {
  const prefix = '/test-repository/';
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const relative = decodeURIComponent(url.pathname.slice(prefix.length)) || 'index.html';
    if (!url.pathname.startsWith(prefix) || !refs.has(relative)) { res.writeHead(404); res.end(); return; }
    res.end(fs.readFileSync(path.join(root, relative)));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const origin = 'http://127.0.0.1:' + server.address().port;
    for (const ref of refs) {
      const response = await fetch(new URL(ref, origin + prefix));
      assert.equal(response.status, 200, ref);
      assert.ok((await response.arrayBuffer()).byteLength > 0, 'Empty asset: ' + ref);
    }
    console.log(`Pages checks passed: ${files.length} files; ${refs.size} URLs under a repository prefix; no browser used.`);
  } finally { await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
