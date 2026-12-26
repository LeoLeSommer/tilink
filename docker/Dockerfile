# syntax=docker/dockerfile:1.7

# Concurrent preview builds share these BuildKit cache mounts. All of them are
# writable, so sharing=locked serializes builds instead of letting one build
# overwrite another's artifacts (a raced /app/target can copy the wrong binary
# into the image and stay cached in the RUN layer).
FROM node:24-bookworm-slim AS assets
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm,sharing=locked npm ci
COPY . .
RUN npm run build:ssr

FROM rust:1.99-bookworm AS rust
WORKDIR /app
COPY Cargo.toml Cargo.lock build.rs ./
COPY src ./src
COPY database ./database
COPY resources/js/themes/registry.json ./resources/js/themes/registry.json
COPY resources/js/i18n/locales ./resources/js/i18n/locales
RUN --mount=type=cache,target=/usr/local/cargo/registry,sharing=locked \
    --mount=type=cache,target=/app/target,sharing=locked \
    cargo build --release --locked && cp target/release/tilink /usr/local/bin/tilink

FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV SERVER_HOST=0.0.0.0 \
    SERVER_PORT=8000
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/*
COPY --from=rust /usr/local/bin/tilink ./tilink
# The SSR bundle imports React and Inertia at runtime instead of bundling them.
COPY --from=assets /app/node_modules ./node_modules
COPY --from=assets /app/public ./public
COPY --from=assets /app/bootstrap/ssr ./bootstrap/ssr
COPY resources/views ./resources/views
COPY docker/entrypoint.sh /usr/local/bin/entrypoint
# Only storage is written at runtime; the rest stays root-owned and world-readable.
RUN chmod +x /usr/local/bin/entrypoint \
    && mkdir -p storage/app/private storage/app/public storage/logs \
    && chown -R node:node storage
USER node
EXPOSE 8000
HEALTHCHECK --interval=15s --timeout=3s --start-period=20s \
    CMD node -e "fetch('http://127.0.0.1:8000/up').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["/usr/local/bin/entrypoint"]
