// Local preview of the static site + the /api functions (same Web handlers Vercel runs).
// Usage: STRIPE_SECRET_KEY=sk_test_... RESEND_API_KEY=... node scripts/dev-server.mjs [port]
// For offline tests, STRIPE_API_BASE / RESEND_API_BASE may point to a mock on localhost (ignored on Vercel).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PORT = Number(process.argv[2] || 8080);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.xml': 'application/xml', '.webp': 'image/webp', '.jpg': 'image/jpeg' };

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const api = /^\/api\/([a-z-]+)\/?$/.exec(url.pathname);
  try {
    if (api) {
      const mod = await import(pathToFileURL(join(ROOT, 'api', `${api[1]}.mjs`)).href);
      const handler = mod[req.method];
      if (!handler) return res.writeHead(405).end();
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const request = new Request(url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) });
      const r = await handler(request);
      res.writeHead(r.status, Object.fromEntries(r.headers));
      return res.end(Buffer.from(await r.arrayBuffer()));
    }
    let file = join(ROOT, decodeURIComponent(url.pathname));
    if (!file.startsWith(ROOT) || file.includes(sep + 'api' + sep)) return res.writeHead(404).end();
    if ((await stat(file).catch(() => null))?.isDirectory()) file = join(file, 'index.html');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' }).end(body);
  } catch (e) {
    res.writeHead(e.code === 'ENOENT' ? 404 : 500).end(String(e.code || 'error'));
  }
}).listen(PORT, () => console.log(`http://localhost:${PORT}`));
