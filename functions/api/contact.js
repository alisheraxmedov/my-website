// Cloudflare Pages Function → POST /api/contact
// Secrets TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID are set in the Cloudflare
// dashboard: Pages project → Settings → Variables and Secrets.
import { handleContact } from '../../lib/contact.js';

const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };

export async function onRequestPost({ request, env }) {
  // Only accept same-origin JSON posts.
  const origin = request.headers.get('Origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) {
    return new Response(JSON.stringify({ ok: false, error: 'Forbidden.' }), { status: 403, headers: JSON_HEADERS });
  }
  if (Number(request.headers.get('Content-Length') || 0) > 16 * 1024) {
    return new Response(JSON.stringify({ ok: false, error: 'Too large.' }), { status: 413, headers: JSON_HEADERS });
  }

  let data;
  try { data = await request.json(); } catch { data = null; }

  const { status, body } = await handleContact(data, env, {
    page: request.headers.get('Referer') || '',
    ip: request.headers.get('CF-Connecting-IP') || '',
  });
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

export function onRequest() {
  return new Response(JSON.stringify({ ok: false, error: 'Method Not Allowed' }), {
    status: 405,
    headers: { ...JSON_HEADERS, Allow: 'POST' },
  });
}
