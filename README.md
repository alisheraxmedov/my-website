# Alisher Akhmedov — Portfolio

Personal portfolio website of **Alisher Akhmedov**, AI Engineer.

## Run

Local (Node ≥ 18):

```bash
npm run dev        # → http://localhost:3002
```

Docker:

```bash
docker compose up -d --build   # → http://localhost:3002
```

## License

[MIT](LICENSE) © Alisher Akhmedov

## Contact form → Telegram

The contact form posts to `/api/contact`, which sends the message to your Telegram.

- `lib/contact.js` — validation, spam honeypot, Telegram `sendMessage`
- `functions/api/contact.js` — Cloudflare Pages Function (production)
- `server.js` — same route for local dev (`npm run dev`)

Setup:

1. In Telegram, open **@BotFather** → `/newbot` → copy the **bot token**.
2. Send any message to your new bot, then open
   `https://api.telegram.org/bot<TOKEN>/getUpdates` and copy `message.chat.id`.
3. Local: create `.env` with `TELEGRAM_BOT_TOKEN=...` and `TELEGRAM_CHAT_ID=...` (git-ignored).
4. Production: add both as GitHub Actions secrets
   (`gh secret set TELEGRAM_BOT_TOKEN`, `gh secret set TELEGRAM_CHAT_ID`).
   The deploy workflow writes them to the server's `.env`.
   On Cloudflare Pages, set them under Settings → Variables and Secrets instead.

If the API is unreachable, the form falls back to opening the visitor's mail app.

## Deploy (GitHub Actions → server)

`.github/workflows/deploy.yml` runs on every push to `main`: it copies the repo to the
server over SSH, writes `.env` from GitHub secrets and runs `docker compose up -d --build`.

Required repository secrets:

| Secret | Value |
| --- | --- |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | contact form → Telegram |
| `SSH_HOST` | server IP or hostname |
| `SSH_USER` | SSH user (e.g. `ubuntu`, `opc`) |
| `SSH_PRIVATE_KEY` | private key allowed on the server |
| `SSH_PORT` | optional, defaults to 22 |

Until `SSH_HOST` is set, the workflow skips the deploy. The server needs Docker with the compose plugin.
