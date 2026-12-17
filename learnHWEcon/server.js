import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
const root = resolve(import.meta.dirname);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
export const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`);
    if (!file.startsWith(root + sep) || !['/index.html', '/src/app.js', '/src/intro.js', '/src/economics.js', '/src/style.css'].includes(pathname === '/' ? '/index.html' : pathname)) { res.writeHead(404).end('Not found'); return; }
    const content = await readFile(file);
    res.writeHead(200, { 'Content-Type': `${types[extname(file)] || 'text/plain'}; charset=utf-8` }).end(content);
  } catch { res.writeHead(404).end('Not found'); }
});
if (process.argv[1] === resolve(import.meta.filename)) server.listen(Number(process.env.PORT) || 5173, '127.0.0.1', () => console.log('Market Detective: http://localhost:5173'));
