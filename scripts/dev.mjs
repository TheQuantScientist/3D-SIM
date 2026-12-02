// Rebuilds on every change under src/ and serves dist/ at http://localhost:5173 (reload the page to see changes).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from './build.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 5173);
await build({minify: false});
let timer = null;
fs.watch(path.join(ROOT, 'src'), {recursive: true}, () => {
  clearTimeout(timer);
  timer = setTimeout(() => build({minify: false}).catch((e) => console.error(e.message)), 120);
});
http
  .createServer((req, res) => {
    const file = path.join(ROOT, 'dist', req.url === '/' ? 'azuma-demo.html' : decodeURIComponent(req.url.split('?')[0]));
    if (!file.startsWith(path.join(ROOT, 'dist')) || !fs.existsSync(file)) {
      res.writeHead(404);
      return res.end('not found');
    }
    res.writeHead(200, {'content-type': file.endsWith('.html') ? 'text/html' : file.endsWith('.json') ? 'application/json' : 'application/octet-stream'});
    fs.createReadStream(file).pipe(res);
  })
  .listen(PORT, () => console.log(`dev server: http://localhost:${PORT}`));
