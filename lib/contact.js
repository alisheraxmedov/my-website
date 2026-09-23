// Shared contact-form handler: validates a submission and forwards it to
// Telegram as a message. Used by the Cloudflare Pages Function
// (functions/api/contact.js) and by the local dev server (server.js).
//
// Needs two secrets (never commit them):
//   TELEGRAM_BOT_TOKEN  — from @BotFather
//   TELEGRAM_CHAT_ID    — your own chat id (see README)

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LIMITS = { name: 100, email: 200, message: 3000 };

function clean(v, max) {
  return String(v ?? '').replace(/\u0000/g, '').trim().slice(0, max);
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * @param {object} data  parsed JSON body: { name, email, message, website }
 * @param {object} env   { TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID }
 * @param {object} meta  optional { page, ip, userAgent }
 * @returns {Promise<{status:number, body:object}>}
 */
export async function handleContact(data, env, meta = {}) {
  if (!data || typeof data !== 'object') {
    return { status: 400, body: { ok: false, error: 'Invalid request.' } };
  }

  // Honeypot: real visitors never see or fill this field; bots often do.
  // Pretend success so bots don't retry.
  if (clean(data.website, 200)) return { status: 200, body: { ok: true } };

  const name = clean(data.name, LIMITS.name);
  const email = clean(data.email, LIMITS.email);
  const message = clean(data.message, LIMITS.message);

  if (!name || !EMAIL_RE.test(email) || message.length < 4) {
    return { status: 422, body: { ok: false, error: 'Please check the form fields.' } };
  }

  const token = env && env.TELEGRAM_BOT_TOKEN;
  const chatId = env && env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    return { status: 503, body: { ok: false, error: 'Contact service is not configured.' } };
  }

  const lines = [
    '📬 <b>New message from your portfolio</b>',
    '',
    `<b>Name:</b> ${escapeHtml(name)}`,
    `<b>Email:</b> ${escapeHtml(email)}`,
    '',
    escapeHtml(message),
  ];
  const extra = [meta.page, meta.ip].filter(Boolean).map((x) => escapeHtml(String(x).slice(0, 200)));
  if (extra.length) lines.push('', `<i>${extra.join(' · ')}</i>`);

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: lines.join('\n'),
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });
    if (!res.ok) {
      return { status: 502, body: { ok: false, error: 'Could not deliver the message.' } };
    }
    return { status: 200, body: { ok: true } };
  } catch {
    return { status: 502, body: { ok: false, error: 'Could not deliver the message.' } };
  }
}
