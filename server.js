// Zero-dependency static server for the portfolio.
// Serves ./public on :3002 with the same production security headers as the
// host configs (netlify.toml / vercel.json / _headers / nginx.conf.example),
// so local preview mirrors production. No npm dependencies.
//
//   node server.js            → http://127.0.0.1:3002
//   PORT=4000 node server.js  → custom port
//   HOST=0.0.0.0 node server.js → expose on LAN

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, normalize, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { handleContact } from './lib/contact.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const ROOT = resolve(__dirname, 'public');
const PORT = Number(process.env.PORT) || 3002;
const HOST = process.env.HOST || '127.0.0.1';

// Minimal .env loader (zero dependencies) so the contact form can reach
// Telegram locally. Existing environment variables win.
try {
  for (const line of readFileSync(join(__dirname, '.env'), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/i);
    if (m && !line.trim().startsWith('#') && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  }
} catch { /* no .env file — fine */ }

// POST /api/contact → Telegram (mirrors functions/api/contact.js on Cloudflare).
async function contactRoute(req, res) {
  const headers = { ...SECURITY_HEADERS, 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store' };
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 16 * 1024) {
      res.writeHead(413, headers);
      return res.end(JSON.stringify({ ok: false, error: 'Too large.' }));
    }
  }
  let data = null;
  try { data = JSON.parse(raw); } catch { /* handled below */ }
  const { status, body } = await handleContact(data, process.env, { page: req.headers.referer || '' });
  res.writeHead(status, headers);
  res.end(JSON.stringify(body));
}

// Single source of truth for the Content-Security-Policy. Mirrors the meta CSP
// in public/index.html and every host config. The site is fully static with
// external CSS/JS and self-hosted fonts, so no 'unsafe-eval', no
// 'unsafe-inline', and no third-party font/style origins are needed.
const CSP = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "manifest-src 'self'",
  "form-action 'self'",
  "worker-src 'self'",
  "upgrade-insecure-requests",
].join('; ');

const SECURITY_HEADERS = {
  'Content-Security-Policy': CSP,
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy':
    'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=(), interest-cohort=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-XSS-Protection': '0',
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.gif': 'image/gif',
  '.pdf': 'application/pdf',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
};

function cacheFor(pathname, ext) {
  if (ext === '.html') return 'public, max-age=0, must-revalidate';
  if (pathname.startsWith('/assets/fonts/')) return 'public, max-age=31536000, immutable';
  if (pathname.startsWith('/assets/')) return 'public, max-age=86400';
  return 'public, max-age=3600';
}

async function resolveFile(urlPath) {
  let p;
  try {
    p = decodeURIComponent(urlPath.split('?')[0].split('#')[0]);
  } catch {
    return null; // malformed percent-encoding
  }
  if (p === '/' || p === '') p = '/index.html';
  const filePath = normalize(join(ROOT, p));
  // Path-traversal guard: resolved path must stay within ROOT.
  if (filePath !== ROOT && !filePath.startsWith(ROOT + sep)) return null;
  try {
    const s = await stat(filePath);
    if (s.isDirectory()) {
      const idx = join(filePath, 'index.html');
      await stat(idx);
      return idx;
    }
    return filePath;
  } catch {
    return null;
  }
}

const server = createServer(async (req, res) => {
  const isHead = req.method === 'HEAD';
  try {
    if ((req.url || '').split('?')[0] === '/api/contact') {
      if (req.method === 'POST') return await contactRoute(req, res);
      res.writeHead(405, { ...SECURITY_HEADERS, Allow: 'POST', 'Content-Type': MIME['.txt'] });
      return res.end('Method Not Allowed');
    }
    if (req.method !== 'GET' && !isHead) {
      res.writeHead(405, { ...SECURITY_HEADERS, Allow: 'GET, HEAD', 'Content-Type': MIME['.txt'] });
      return res.end('Method Not Allowed');
    }
    const filePath = await resolveFile(req.url || '/');
    if (!filePath) {
      let body = 'Not Found';
      try { body = await readFile(join(ROOT, '404.html')); } catch { /* fall back to text */ }
      res.writeHead(404, {
        ...SECURITY_HEADERS,
        'Content-Type': MIME['.html'],
        'Cache-Control': 'no-store',
      });
      return res.end(isHead ? undefined : body);
    }
    const ext = extname(filePath).toLowerCase();
    const data = await readFile(filePath);
    res.writeHead(200, {
      ...SECURITY_HEADERS,
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': cacheFor((req.url || '/').split('?')[0], ext),
      'Content-Length': data.length,
    });
    res.end(isHead ? undefined : data);
  } catch {
    res.writeHead(500, { ...SECURITY_HEADERS, 'Content-Type': MIME['.txt'] });
    res.end('Internal Server Error');
  }
});

server.listen(PORT, HOST, () => {
  const shown = HOST === '0.0.0.0' ? 'localhost' : HOST;
  console.log(`\n  ▸ Portfolio running → http://${shown}:${PORT}`);
  console.log(`  ▸ Serving           → ${ROOT}`);
  console.log(`  ▸ Stop              → Ctrl+C\n`);
});
