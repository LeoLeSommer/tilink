# Repository Guidelines

## Working agreement

- Do not stage, commit, push, tag, amend, rebase, or open pull requests unless
  explicitly asked. Leave changes in the working tree and list the files you
  touched. When asked to commit, stage only the files changed for that task.
- Read-only git is fine: `status`, `diff`, `log`, `show`. Never run destructive
  commands (`reset --hard`, `clean -fd`, `checkout -- .`, `branch -D`) without
  an explicit instruction.
- Never read, print, or edit secrets: `.env*`, CI secrets. Refer to variable
  names only.
- Do not add a dependency, bump a version, or rewrite a lockfile without asking
  first.
- Do not edit generated artifacts (`public/build/`, `bootstrap/ssr/`, lockfiles) unless the task is about them.
- Do not create summary, report, or notes files unless asked; answer in chat.

## Change discipline

- Read the target file, its callers, and the owning module before editing. Never
  infer a route, signature, config key, or script name; confirm it in the
  source.
- Ship the minimum diff. No opportunistic refactors, renames, reordering,
  formatting sweeps, or comment rewrites.
- One logical change per task. If the request contains several, do the asked one
  and list the rest in one line.
- Report adjacent problems in one line; fix them only when they block the task.
- Never weaken or delete a failing test, assertion, lint rule, or type to make a
  check pass. Fix the cause; if the test itself is wrong, say so and ask.
- Do not silence errors (`as any`, `@ts-ignore`, empty `catch`) to make a check
  pass.
- Ask one question when two readings of the request lead to different
  implementations. Otherwise state the assumption in one line and proceed.
- Ask before work that is hard to undo: schema migrations, API contract changes,
  deleting data, auth or security behavior, or changes spanning several
  features.

## Token economy

- Locate with `rg` or glob, then read only the relevant range. Do not read a
  file end to end to find one symbol.
- Never re-read a file you just edited to confirm the edit landed; the edit
  result is authoritative.
- Batch independent reads and searches in one turn.
- Filter large outputs at the source (`rg` instead of `cat`, `--quiet`,
  `| tail -n 50`), and quote the shortest decisive line of an error or log.
  Never paste a full dump or a full test log.
- Run the validations listed below once. Do not repeat a passing check or add a
  redundant suite on top.
- Prefer the single affected flow or test over the full suite; the full suite is
  for cross-cutting changes or an explicit request.
- Stop investigating once the evidence answers the question. Do not add a second
  verification pass to be safe.
- Delegate to a subagent only for a genuinely independent, large search; a
  subagent pays the context cost again.

## Communication

- Answer first: result, then reason. No greeting, no preamble, no restating the
  request.
- No recap of visible changes and no closing summary. End with at most three
  lines: what changed, what was verified, what is blocked.
- Progress at milestones only, one line each; no commentary between individual
  tool calls.
- Normal prose. No decorative tables, emoji, or filler. Flag uncertainty
  explicitly ("assumed", "not verified") instead of hedging.
- Back "works", "tested", or "fixed" with the command or file that proves it. If
  a check was skipped, say why in one line.

## Layout

- Root — Laravel for Rust app (Inertia + React + TypeScript + Tailwind v4). Rust
  in `src/`, frontend in `resources/js/`. See "Laravel for Rust Application"
  below.
- `compose.yaml` — Postgres, RustFS (S3-compatible), bucket initialization. The
  `full` profile runs migrations and the app with SSR.
- `tests/` — Rust tests. Cross-cutting E2E suites (Maestro web, Hurl API), when
  added, live under `tests/e2e/`.

## Test commands

Run these from the repository root:

- `npm run up` — start Postgres and RustFS
- `npm run up:full` — build and start the full stack (migrate + app + SSR)
- `npm run dev` — runtime server, queue worker, and Vite
- `npm run build:ssr` — build client and SSR assets
- `cargo run -- migrate` — run the database migrations
- `cargo test` — Rust tests
- `npm run test` — frontend Vitest tests
- `npm run lint` — Vite Plus lint
- `npm run typecheck` — TypeScript via `tsc --noEmit`
- `npm run format` / `npm run format:check` — Vite Plus formatter

## Validation before finishing

- Backend change: run `cargo test` (Postgres must be up) and
  `cargo clippy --all-targets`.
- Frontend change: run `npm run lint`, `npm run typecheck`,
  `npm run format:check`, `npm run test`, and `npm run build:ssr`.
- Full-stack change: rebuild with `docker compose --profile full up -d --build`
  and check that the SSR HTML contains the page content.
- When the E2E harness exists, run the affected flow before the full suite.

## UI and visual changes

- Any change that alters rendered UI is not done until the affected states have
  been checked in a real browser at mobile 390×844 and desktop 1280×900; see
  `docs/design-quality.md` for the visual contract, checklist, QA loop and
  defect-vs-taste rules.
- UI tickets carry a `Visual contract`; PRs carry a `Visual check` section with
  the viewports, states, findings, fixes and links to the key captures.
- The visual check is part of the Definition of Done for UI changes. Markup
  tests (`renderToStaticMarkup`) are not visual verification.
- Follow the always-on checklist and classify findings as blocker, major or
  minor with a measurable consequence and a concrete fix.

## Workflow

- The backlog lives in GitHub issues; one issue is one logical change, labelled
  `type:feat|fix|chore` and `area:<module>`.
- Work happens on a branch in a git worktree under `.worktrees/`; never commit
  or push directly to `development` (the default branch).
- Open the pull request as a draft: what changed, the validation commands and
  their result, `Closes #<issue>`. Wait for CI to be green, then mark the pull
  request ready for review (`gh pr ready <number>`) and request review. Requested
  changes go on the same branch.
- The Definition of Done is "Validation before finishing" above plus a green
  CI run.
- Only the user merges. Agents never merge a pull request or push to `development` (the default branch).
- Feature intake: once the user and an agent agree on a new feature in chat,
  open a GitHub issue from `.github/ISSUE_TEMPLATE/task.md` with the settled
  design decisions, then create a Hermes kanban task on the `tilink` board
  assigned to the `default` profile. The task body carries the issue link, the
  settled decisions, and the delivery steps: work in the task worktree, run the
  validation commands, commit and push the branch, open the draft pull request,
  wait for CI green, mark it ready for review, comment its URL on the task, then
  call `kanban_request_review`. Workers never call `kanban_complete` directly. A
  worker that needs a human decision comments the question, options and a
  recommendation, then calls `kanban_block`.

## Test placement

- Frontend tests stay colocated in `__tests__/` folders under
  `resources/js/lib`, `resources/js/features`,
  `resources/js/shared`, `resources/js/themes`, and
  `resources/js/i18n`, including
  `resources/js/features/home/widgets/<type>/__tests__/`. Never under
  `resources/js/pages`.
- Rust tests live in `tests/`.
- Test files use `*.test.ts` / `*.test.tsx`; test text is English.
- Maestro web flows (when added) stay French because they assert localized UI
  labels.

## Plan files

When the user asks to save a plan, write it as Markdown under `./plans` and open
the saved file in the editor. `plans/` is gitignored: these are local scratch
files, never committed.

## Language

English only in code, identifiers, comments, documentation, and commit
messages. Localized user-facing strings live in
`resources/js/i18n/locales/`.

# Laravel for Rust Application

This is a full-stack Laravel for Rust application with an Inertia + React + TypeScript + Tailwind frontend.

## Project Layout

- `src/app.rs` — Application configuration (`Application::configure()`), migrations, auth, routing, and middleware.
- `src/routes/` — Route definitions (`web.rs`, `api.rs`, `channels.rs`).
- `src/http/handlers/` — Request handlers organized by resource.
- `src/http/middleware/` — Application middleware (including `HandleInertiaRequests`).
- `src/models/` — Database models and factories.
- `src/config/` — Application configuration structs.
- `src/console/` — Console commands.
- `src/events/` & `src/listeners/` — Application events and listeners.
- `database/migrations/` — SQL migrations.
- `resources/js/pages/` — Inertia React page components.
- `tests/` — Feature and direct component tests (`#[laravel::test]`).

## Commands

- Run tests: `cargo test` (filter by name, e.g. `cargo test posts`)
- Run app commands: `laravel <command>` (e.g. `laravel route:list`, `laravel list`, `laravel migrate`), or `cargo run -- <command>` if the `laravel` CLI is not installed
- Lint Rust: `cargo clippy --all-targets`
- Format Rust: `cargo fmt`
- Typecheck frontend: `npm run types:check`
- Lint/format frontend: `npm run check` / `npm run check:fix`
- Build frontend assets: `npm run build` (or `npm run build:ssr` for SSR)

## Conventions

- Check the installed framework docs first. Never guess Laravel for Rust APIs from Laravel PHP or other Rust frameworks—use the `writing-laravel-rust-apps` skill to locate and read the exact Markdown docs for the installed `laravel-rust` version.
- Check sibling files before adding new code and match the application's existing patterns. Be disciplined about creating new folders—organize cleanly by domain, keep a model's factory and policy in the same file as the model, and group small sets of events or listeners together rather than splitting every type into its own file.
- Keep handlers lean and resource-oriented, using standard CRUD actions (`index`, `show`, `create`, `store`, `edit`, `update`, `destroy`). When an operation doesn't fit those verbs, create a focused sub-resource handler module rather than adding custom verb functions to an existing resource.
- Write expressive, direct, idiomatic Rust. Favor clear domain names, short cohesive functions, and shallow structure over layers of indirection (no speculative repositories or abstract wrappers). Use comments sparingly—only for a non-obvious *why*, never to narrate what the code does.
- Keep tests straightforward and focused on app behavior. Write HTTP feature tests (`app.get`, `app.post`, etc.) with subsystem fakes (`queue::fake`, `mail::fake`, etc.), and test jobs, listeners, and scheduled logic directly in their own test files. Verify changes with real tests rather than throwaway scripts, and do not test framework behavior itself.

## Skills

Load the relevant skill under `.agents/skills/` when working on these areas:

- `writing-laravel-rust-apps` — Locating version-matched framework docs, application structure, resource handlers, action functions, and Rust style.
- `database-and-models` — Models, typed queries, relationships, forward-only migrations, schema builder, and factories.
- `validation-and-input` — Typed request bodies (`Valid<T>`), query structs (`Query<T>`), authorization hooks, and custom rules.
- `auth-and-authorization` — Session/request authentication, auth pages, `#[policy]` structs, and permission checks.
- `queues-and-workflows` — Queued jobs, durable workflows, events, listeners, and scheduled tasks.
- `testing-laravel-rust-apps` — Writing feature tests, database/factory/seeder setup, faking subsystems, and testing jobs and scheduled code directly.
- `inertia-frontend` — Building Inertia v3 + React + TypeScript pages, forms, shared props, and Vite Plus assets.
- `upgrading-laravel-rust` — Upgrading `laravel-rust` to the latest release and applying applicable changes from the bundled `docs/upgrade.md`.

## Frontend conventions

- `resources/js/pages/` — Inertia pages. `Pages/Show.tsx` is the public page and editor; keep page components thin.
- `resources/js/features/home/` — grid, widgets, profile, settings panel. Each widget type keeps its `types.ts`, `model.ts`, `definition.ts`, and component together; register new types in `types.ts`, `models.ts`, and `definitions.ts`, and add both locales.
- `resources/js/shared/` — page document, media, theme, UI primitives, hooks.
- `resources/js/themes/` — tokens, UI modules, CSS, and `registry.json`.
- `resources/js/lib/`, `resources/js/i18n/`, `resources/js/constants/` — utilities, translations, constants.
- Layer graph: `pages → features/shared/themes/lib/i18n/constants`; `features → shared/themes/lib/i18n/constants`; `shared → themes/lib/i18n/constants`. Never import a feature from another feature, and never import `pages` outside `pages`.
- The server owns the page document (`shared/page/types.ts`). Edit through `usePageDocument().update`; never persist page data in localStorage or IndexedDB.
- Media: upload with `saveMedia` (`lib/storage/mediaStore.ts`), store `media:<key>` in widget data, and resolve with `useMediaUrl`. Keep resolution synchronous for SSR.
- Theme: `ThemeProvider` reads the document. Never write theme state to localStorage. The root view sets the first-paint `<html>` attributes.
- i18n: create a per-render instance with `createI18n(locale)` from `@/i18n`; do not switch a global language in effects.
- SSR is enabled for every page: do not read `window`, `document`, `localStorage`, or `navigator` during render; use effects or `useSyncExternalStore` with a server snapshot. Do not preload theme UI before hydration.
- Landing: chrome uses the app tokens and lets the global `AppBackground` show through, matching auth screens; `font-script` is the handwritten accent. Scroll-pinned scenes are driven by per-scene `--p` from a single rAF controller. The single `LandingTraveler` preview is driven by `[data-landing-anchor="hero|place|compose|themes"]` boxes from that same rAF; static boards stay in the scenes as the SSR/reduced-motion rendering, hidden under `data-motion="ready"`. The preview stays in the themes field and never appears in the share scene; SSR markup shows the complete final state and the traveler mounts only after hydration when reduced motion is off. Keep the live `ThemePreview` in the themes look only.
- Commands: `npm run test`, `npm run lint`, `npm run typecheck`, `npm run format:check`, `npm run build:ssr`.
