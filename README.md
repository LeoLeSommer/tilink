# Tilink

Tilink is a self-hosted personal page builder. Each page is a responsive grid of
widgets — text, links, images, videos, music — arranged around a profile card,
dressed with a theme, and stored on the server. Pages live at `/{slug}` and are
editable in place from the settings panel: no account, no dashboard.

It is built with [Laravel for Rust](https://laravel.com/rust/docs) on the back
end and Inertia + React on the front end, with server-side rendering on every
page.

## Features

- **Widget grid** — text, link, image, video, YouTube, Bandcamp and Spotify
  widgets; drag to move, resize, add and delete cards.
- **Two layouts, one document** — separate mobile and desktop placements, plus
  a phone preview inside the desktop editor.
- **Themes** — `basic`, `dots`, `stripes`, `cracks`, `pop-punk`, `hippie`,
  `aquarelle`, `pool`, `cloud` (Nuage), `beach` (Plage), `sakura` (Sakura) and
  `nocturne` (Nocturne), with color tints, light/dark modes, wallpapers and
  per-theme accents.
- **Profile card** — name, description and avatar with cropping.
- **Media uploads** — images and videos go to an S3-compatible bucket and are
  referenced as `media:` URIs.
- **Server-owned content** — the page document is validated server-side and
  saved with optimistic concurrency (`revision`, HTTP 409 on conflicts).
- **Lazy pages** — visiting `/{slug}` creates the page on first request
  (rate-limited), seeded with a starter grid.
- **Rendered HTML** — Inertia SSR, localized in English and French. Unedited
  pages are served with `noindex` and `no-store`.

## Stack

| Layer      | Technology                                       |
| ---------- | ------------------------------------------------ |
| Backend    | Rust, `laravel-rust` 0.3                         |
| Frontend   | Inertia 3, React 19, TypeScript, Tailwind CSS 4  |
| Assets     | Vite Plus (`vp`)                                 |
| Database   | PostgreSQL 17                                    |
| Storage    | S3-compatible object storage (RustFS in Compose) |
| Deployment | Docker Compose, multi-stage `docker/Dockerfile`  |
| Tests      | Rust feature tests, Vitest                       |

## Requirements

- Rust 1.99 or newer
- Node.js `^22.18`, `^24.11`, or `>=26` (Node 24 recommended)
- Docker (for PostgreSQL and RustFS via Compose)

## Development setup

```sh
npm run up              # start PostgreSQL (:5433) and RustFS (:9100)
cp .env.example .env    # then adjust the values below
cargo run -- key:generate
cargo run -- migrate
npm run dev             # application server (:8000), queue worker, Vite
```

For the Compose services, the local `.env` needs at least:

```dotenv
APP_URL=http://localhost:8000
DATABASE_URL=postgres://tilink:tilink@127.0.0.1:5433/tilink

FILESYSTEM_DISK=s3
AWS_ACCESS_KEY_ID=minioadmin
AWS_SECRET_ACCESS_KEY=minioadmin
AWS_DEFAULT_REGION=us-east-1
AWS_BUCKET=tilink-media
AWS_ENDPOINT=http://localhost:9100
AWS_URL=http://localhost:9100/tilink-media
AWS_USE_PATH_STYLE_ENDPOINT=true
```

Open <http://localhost:8000>; `/` redirects to the default page (`home`,
configurable with `DEFAULT_PAGE_SLUG`).

The `laravel <command>` CLI is optional — `cargo run -- <command>` works too.

## Full stack with Docker

```sh
npm run up:full                    # build (Rust release + assets + SSR), migrate, serve
docker compose --profile full down # stop everything, profile included
```

The application is served on <http://localhost:8000> with SSR enabled. The
runtime image contains the release binary, the built assets and the SSR bundle,
runs as a non-root user, and `docker/entrypoint.sh` supervises the SSR process.

## Scripts

| Command                          | What it does                            |
| -------------------------------- | --------------------------------------- |
| `npm run up` / `npm run up:full` | Start infrastructure / the full stack   |
| `npm run dev`                    | Server, queue worker and Vite together  |
| `npm run build:ssr`              | Build client and SSR bundles            |
| `npm run test`                   | Frontend tests (Vitest)                 |
| `npm run lint`                   | Lint (Vite Plus)                        |
| `npm run typecheck`              | TypeScript check                        |
| `npm run format:check`           | Formatting check                        |
| `cargo test`                     | Rust tests (PostgreSQL must be running) |
| `cargo clippy --all-targets`     | Rust lints                              |
| `cargo run -- migrate`           | Run database migrations                 |

## Project layout

```text
src/                      Rust application
  app.rs                  application configuration
  routes/                 web and API routes
  http/handlers/          page, media and embed handlers
  models/                 Page and User models
  pages/                  page document, validation, slugs, persistence
resources/js/
  pages/                  Inertia pages (Pages/Show.tsx)
  features/home/          grid, widgets, profile, settings panel
  shared/                 page document client, media, theme, UI primitives
  themes/                 theme tokens, CSS and UI modules (registry.json)
  i18n/                   English and French catalogs
database/migrations/      SQL migrations
tests/                    Rust feature tests
docker/                   Dockerfile and entrypoint
```

## How a page works

`GET /{slug}` normalizes the slug, finds or creates the page, and renders
`Pages/Show` through Inertia. The editor sends `PATCH /{slug}` with the whole
document and the revision it was based on; the server validates the document
(URL schemes, widget/card consistency, size limits) before saving. Media is
uploaded with `POST /{slug}/media` and stored on the `s3` disk. `GET /api/embed`
fetches allow-listed Spotify and Bandcamp pages so the client can build embeds.

## Tests

```sh
npm run up                       # PostgreSQL for the Rust test suite
cargo test && cargo clippy --all-targets
npm run test                     # Vitest
npm run lint && npm run typecheck && npm run format:check
```

## Deployments

Branch-based deployments run on a single-node Docker Swarm host using private
GHCR images and Traefik routes:

- `development` -> <https://dev.preview.sauve-ton-spot.fr> (default branch; every push deploys after CI)
- `staging` -> <https://staging.preview.sauve-ton-spot.fr> (every push deploys after CI)
- `release` is reserved with no workflow or deployment.

Run the **Promote to staging** workflow in GitHub Actions to merge `development`
into `staging` and deploy it in one click. Per-PR previews stay on local Docker
Compose. See [deploy/README.md](deploy/README.md) for the topology, server
bootstrap, env files, and manual deploy/rollback commands.

## License

MIT — see [LICENSE.md](LICENSE.md).
