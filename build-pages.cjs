'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = __dirname;
const output = path.join(root, 'dist');
const files = [
  'index.html', 'product.html', 'kiosk.css', 'style.css',
  'kiosk.js', 'combo.js', 'upsell.js', 'combo.css', 'kiosk-live.js', 'app.js', 'physics.js',
  'cart-extras.js', 'cart-composition.js', 'ui-cta.js', 'english.js', 'dialogs.js', 'order-ui.js', 'lucky.js', 'lucky.css', 'dialogs.css', 'screensaver.js', 'scenarios.js', 'mini-screen.js',
  'draft-data/screens.json', 'draft-data/products.json', 'draft-data/drinks.json'
];
// Recreate only the fixed build directory, never a caller-supplied path.
if (path.dirname(output) !== root || path.basename(output) !== 'dist') throw new Error('Invalid output directory');
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output);
for (const file of files) {
  const destination = path.join(output, file);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(path.join(root, file), destination);
}
fs.cpSync(path.join(root, 'assets'), path.join(output, 'assets'), { recursive: true, dereference: false });
// Version runtime URLs so Pages' ten-minute asset cache cannot mix releases.
const revision = require('node:crypto').createHash('sha256');
for (const file of files) revision.update(file).update(fs.readFileSync(path.join(root, file)));
const version = revision.digest('hex').slice(0, 12);
for (const file of files) {
  const destination = path.join(output, file);
  if (file.endsWith('.html')) {
    const html = fs.readFileSync(destination, 'utf8').replace(/\b(src|href)="([^"?:]+\.(?:js|css|html))"/g, (_, attribute, url) => `${attribute}="${url}?v=${version}"`);
    fs.writeFileSync(destination, html);
  } else if (file.endsWith('.js')) {
    const code = fs.readFileSync(destination, 'utf8').replace(/fetch\((['"])(draft-data\/[^'"]+\.json)\1\)/g, (_, quote, url) => `fetch(${quote}${url}?v=${version}${quote})`);
    fs.writeFileSync(destination, code);
  }
}
fs.writeFileSync(path.join(output, '.nojekyll'), '');
console.log('Static site built in dist/ (no application server required).');
