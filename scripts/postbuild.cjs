const fs = require('fs');
const path = require('path');
const src = path.join(__dirname, '..', 'dist', 'index.html');
const dst = path.join(__dirname, '..', 'dist', '404.html');
try {
  fs.copyFileSync(src, dst);
  console.log('Created 404.html for GitHub Pages SPA routing.');
} catch (e) {
  console.error('postbuild copy failed:', e);
}
