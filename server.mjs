import { auth } from './auth.mjs';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { basename, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.avif': 'image/avif', '.png': 'image/png', '.gif': 'image/gif',
  '.json': 'application/json', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.ktx2': 'image/ktx2'
};

const server = createServer(async (req, res) => {
  if (req.url === '/api/session') return auth(req, res);
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  try {
    let pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    // The embedded privacy notice references an empty background on the live site.
    if (pathname === '/images/site/icons/owner.png') {
      res.writeHead(204).end();
      return;
    }
    if (pathname.endsWith('/index.html')) pathname = pathname.slice(0, -10);
    const segments = pathname.split('/');
    if (segments.some(part => part.startsWith('.') || /[\\:]/.test(part))) {
      res.writeHead(400).end();
      return;
    }
    const asset = segments[1] === 'assets' || pathname === '/PorscheFIXED.png';
    let file = resolve(root, '.' + pathname, asset ? '' : 'index.html');
    if (!file.startsWith(resolve(root) + sep)) {
      res.writeHead(400).end();
      return;
    }
    let status = 200;
    if (pathname === '/partnerships' || pathname === '/partnerships/') status = 404;
    let info = await stat(file).catch(() => null);
    if (!info?.isFile() && !asset) {
      file = resolve(root, 'partnerships/index.html');
      info = await stat(file);
      status = 404;
    }
    if (!info?.isFile()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(status, {
      'Content-Type': types[extname(basename(file)).toLowerCase()] || 'application/octet-stream',
      'Content-Length': info.size
    });
    if (req.method === 'HEAD') res.end();
    else createReadStream(file).on('error', () => res.destroy()).pipe(res);
  } catch {
    res.writeHead(400).end();
  }
});

const port = Number(process.env.PORT || 4173);
server.listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port));
