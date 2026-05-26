# --- Hearth — Homelab Dashboard ---
# Static HTML/JSX served by nginx. The page transpiles JSX in-browser with
# Babel, so there's no build step. nginx also proxies /api/* to the agent
# (set HEARTH_AGENT_URL at runtime) so the dashboard can fetch real data
# without running into CORS.

FROM nginx:1.27-alpine

# Strip the default config; ours sets up gzip, caching, and the /api proxy.
RUN rm /etc/nginx/conf.d/default.conf

# Copy site assets (static HTML/JSX/fonts cached by browsers).
COPY *.html /usr/share/nginx/html/
COPY *.jsx /usr/share/nginx/html/

# Templated nginx config — envsubst at boot lets you point HEARTH_AGENT_URL
# at your homelab agent without rebuilding the image.
COPY docker/nginx.conf.template /etc/nginx/templates/default.conf.template

# Defaults for the template — overridden by `docker run -e HEARTH_AGENT_URL=...`
ENV HEARTH_AGENT_URL=http://host.docker.internal:8787
ENV NGINX_PORT=80

EXPOSE 80

# nginx:alpine's entrypoint already runs envsubst on /etc/nginx/templates/*
# and writes the result to /etc/nginx/conf.d/ — no custom CMD needed.
