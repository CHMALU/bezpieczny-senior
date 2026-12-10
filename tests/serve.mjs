// Serwer testowy: serwuje katalog repo pod /bezpieczny-senior/, tak jak GitHub Pages.
import http from 'node:http';
import path from 'node:path';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const PREFIX = '/bezpieczny-senior/';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.txt': 'text/plain; charset=utf-8',
};

// Pliki, których GitHub Pages i tak nie poda (np. .git, node_modules), nie wychodzą też stąd.
const isHidden = (segment) => segment.startsWith('.') || segment === 'node_modules';

function redirect(res, location) {
  res.writeHead(302, { Location: location });
  res.end();
}

function notFound(res) {
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Nie znaleziono');
}

async function fileInfo(file) {
  return stat(file).catch(() => null);
}

async function handle(req, res) {
  const { pathname, search } = new URL(req.url, 'http://localhost');
  if (pathname === '/' || pathname === PREFIX.slice(0, -1)) return redirect(res, PREFIX + search);
  if (!pathname.startsWith(PREFIX)) return notFound(res);

  let rel;
  try {
    rel = decodeURIComponent(pathname.slice(PREFIX.length));
  } catch {
    return notFound(res);
  }
  if (rel.split('/').some(isHidden)) return notFound(res);

  let file = path.resolve(ROOT, rel);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return notFound(res);

  let info = await fileInfo(file);
  if (info?.isDirectory()) {
    if (!pathname.endsWith('/')) return redirect(res, pathname + '/' + search);
    file = path.join(file, 'index.html');
    info = await fileInfo(file);
  }
  if (!info?.isFile()) return notFound(res);

  const body = await readFile(file);
  res.writeHead(200, {
    'Content-Type': MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream',
    'Content-Length': body.length,
  });
  res.end(req.method === 'HEAD' ? undefined : body);
}

export function startServer(port = 4173) {
  const server = http.createServer((req, res) => {
    handle(req, res).catch((error) => {
      console.error(error);
      if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Błąd serwera');
    });
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, () => resolve(server));
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = await startServer();
  console.log(`http://localhost:${server.address().port}${PREFIX}`);
}
