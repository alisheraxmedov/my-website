# syntax=docker/dockerfile:1
# ---------------------------------------------------------------------------
# Alisher Akhmedov portfolio.
# Static site served by the zero-dependency Node server (server.js), which
# applies the same production security headers as the host configs.
# No build step, no npm dependencies — just Node + the static files.
# ---------------------------------------------------------------------------
FROM node:22-alpine AS runtime

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3002

WORKDIR /app

# Copy only what the server needs, owned by the image's built-in non-root user.
COPY --chown=node:node package.json server.js ./
COPY --chown=node:node public ./public
COPY --chown=node:node lib ./lib

USER node
EXPOSE 3002

# Liveness probe using Node's built-in fetch — no extra tools in the image.
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3002)+'/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
